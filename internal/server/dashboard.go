package server

import (
	"context"
	"encoding/json"
	"math"
	"net/http"
	"time"
)

type electionResult struct {
	PaslonID   uint64  `json:"paslon_id"`
	NomorUrut  uint8   `json:"nomor_urut"`
	NamaKetua  string  `json:"nama_ketua"`
	NamaWakil  string  `json:"nama_wakil"`
	Votes      int64   `json:"votes"`
	Percentage float64 `json:"percentage"`
}

type tokenStats struct {
	Unused  int64 `json:"unused"`
	InUse   int64 `json:"in_use"`
	Used    int64 `json:"used"`
	Revoked int64 `json:"revoked"`
	Total   int64 `json:"total"`
}

type dashboardPayload struct {
	Election    electionInfo     `json:"election"`
	Results     []electionResult `json:"results"`
	TotalVotes  int64            `json:"total_votes"`
	Tokens      tokenStats       `json:"tokens"`
	GeneratedAt time.Time        `json:"generated_at"`
}

func (s *Server) buildDashboard(ctx context.Context) (dashboardPayload, error) {
	election, err := s.getElection(ctx)
	if err != nil {
		return dashboardPayload{}, err
	}

	rows, err := s.db.QueryContext(ctx,
		`SELECT p.id, p.nomor_urut, p.nama_ketua, p.nama_wakil, COUNT(v.id)
		 FROM paslon p
		 LEFT JOIN votes v ON v.paslon_id = p.id
		 GROUP BY p.id, p.nomor_urut, p.nama_ketua, p.nama_wakil
		 ORDER BY p.nomor_urut ASC, p.id ASC`)
	if err != nil {
		return dashboardPayload{}, err
	}
	defer rows.Close()

	results := make([]electionResult, 0)
	var totalVotes int64
	for rows.Next() {
		var r electionResult
		if err := rows.Scan(&r.PaslonID, &r.NomorUrut, &r.NamaKetua, &r.NamaWakil, &r.Votes); err != nil {
			return dashboardPayload{}, err
		}
		totalVotes += r.Votes
		results = append(results, r)
	}
	if err := rows.Err(); err != nil {
		return dashboardPayload{}, err
	}
	if totalVotes > 0 {
		for i := range results {
			results[i].Percentage = math.Round(float64(results[i].Votes)*10000/float64(totalVotes)) / 100
		}
	}

	tokenRows, err := s.db.QueryContext(ctx, `SELECT status, COUNT(*) FROM tokens GROUP BY status`)
	if err != nil {
		return dashboardPayload{}, err
	}
	defer tokenRows.Close()
	var stats tokenStats
	for tokenRows.Next() {
		var status string
		var count int64
		if err := tokenRows.Scan(&status, &count); err != nil {
			return dashboardPayload{}, err
		}
		switch status {
		case "unused":
			stats.Unused = count
		case "in_use":
			stats.InUse = count
		case "used":
			stats.Used = count
		case "revoked":
			stats.Revoked = count
		}
		stats.Total += count
	}
	if err := tokenRows.Err(); err != nil {
		return dashboardPayload{}, err
	}

	return dashboardPayload{
		Election:    election,
		Results:     results,
		TotalVotes:  totalVotes,
		Tokens:      stats,
		GeneratedAt: s.now().UTC(),
	}, nil
}

func (s *Server) handleAdminDashboard(w http.ResponseWriter, r *http.Request) {
	payload, err := s.buildDashboard(r.Context())
	if err != nil {
		s.logError("build dashboard", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, payload)
}

// publishDashboard queries the latest state and pushes it to all SSE clients.
// dashMu keeps broadcast order consistent with committed database state.
func (s *Server) publishDashboard() {
	s.dashMu.Lock()
	defer s.dashMu.Unlock()

	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()
	payload, err := s.buildDashboard(ctx)
	if err != nil {
		s.logError("build dashboard for broadcast", err)
		return
	}
	data, err := json.Marshal(payload)
	if err != nil {
		s.log.Error("marshal dashboard broadcast", "error", err)
		return
	}
	s.hub.publish(data)
}
