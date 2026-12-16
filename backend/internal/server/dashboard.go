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
	FotoURL    string  `json:"foto_url"`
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

type classParticipationItem struct {
	KelasID     uint64  `json:"kelas_id"`
	Nama        string  `json:"nama"`
	Tingkat     string  `json:"tingkat"`
	TotalTokens int64   `json:"total_tokens"`
	Voted       int64   `json:"voted"`
	Percentage  float64 `json:"percentage"`
}

type dashboardPayload struct {
	Election                electionInfo             `json:"election"`
	Results                 []electionResult         `json:"results"`
	TotalVotes              int64                    `json:"total_votes"`
	Tokens                  tokenStats               `json:"tokens"`
	TotalVoters             int64                    `json:"total_voters"`
	VotedVoters             int64                    `json:"voted_voters"`
	NotVotedVoters          int64                    `json:"not_voted_voters"`
	ParticipationPercentage float64                  `json:"participation_percentage"`
	TotalPaslon             int                      `json:"total_paslon"`
	ClassParticipation      []classParticipationItem `json:"class_participation"`
	GeneratedAt             time.Time                `json:"generated_at"`
}

func (s *Server) buildDashboard(ctx context.Context) (dashboardPayload, error) {
	election, err := s.getElection(ctx)
	if err != nil {
		return dashboardPayload{}, err
	}

	rows, err := s.db.QueryContext(ctx,
		`SELECT p.id, p.nomor_urut, p.nama_ketua, p.nama_wakil, COALESCE(p.foto_path, ''), COUNT(v.id)
		 FROM paslon p
		 LEFT JOIN votes v ON v.paslon_id = p.id
		 GROUP BY p.id, p.nomor_urut, p.nama_ketua, p.nama_wakil, p.foto_path
		 ORDER BY p.nomor_urut ASC, p.id ASC`)
	if err != nil {
		return dashboardPayload{}, err
	}
	defer rows.Close()

	results := make([]electionResult, 0)
	var totalVotes int64
	for rows.Next() {
		var r electionResult
		var fotoPath string
		if err := rows.Scan(&r.PaslonID, &r.NomorUrut, &r.NamaKetua, &r.NamaWakil, &fotoPath, &r.Votes); err != nil {
			return dashboardPayload{}, err
		}
		if fotoPath != "" {
			r.FotoURL = uploadURLPrefix + fotoPath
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

	classRows, err := s.db.QueryContext(ctx, `SELECT k.id, k.nama, k.tingkat,
	        COALESCE(SUM(CASE WHEN t.status IN ('unused', 'in_use', 'used') THEN 1 ELSE 0 END), 0),
	        COALESCE(SUM(CASE WHEN t.status = 'used' THEN 1 ELSE 0 END), 0)
	 FROM kelas k
	 LEFT JOIN token_batches b ON b.kelas_id = k.id
	 LEFT JOIN tokens t ON t.batch_id = b.id
	 GROUP BY k.id, k.nama, k.tingkat
	 ORDER BY k.nama ASC, k.id ASC`)
	if err != nil {
		return dashboardPayload{}, err
	}
	defer classRows.Close()
	classParticipation := make([]classParticipationItem, 0)
	for classRows.Next() {
		var item classParticipationItem
		if err := classRows.Scan(&item.KelasID, &item.Nama, &item.Tingkat, &item.TotalTokens, &item.Voted); err != nil {
			return dashboardPayload{}, err
		}
		if item.TotalTokens > 0 {
			item.Percentage = math.Round(float64(item.Voted)*10000/float64(item.TotalTokens)) / 100
		}
		classParticipation = append(classParticipation, item)
	}
	if err := classRows.Err(); err != nil {
		return dashboardPayload{}, err
	}

	participatingTokens := stats.Unused + stats.InUse + stats.Used
	notVoted := participatingTokens - stats.Used
	if notVoted < 0 {
		notVoted = 0
	}
	var participationPct float64
	if participatingTokens > 0 {
		participationPct = math.Round(float64(stats.Used)*10000/float64(participatingTokens)) / 100
	}

	return dashboardPayload{
		Election:                election,
		Results:                 results,
		TotalVotes:              totalVotes,
		Tokens:                  stats,
		TotalVoters:             participatingTokens,
		VotedVoters:             stats.Used,
		NotVotedVoters:          notVoted,
		ParticipationPercentage: participationPct,
		TotalPaslon:             len(results),
		ClassParticipation:      classParticipation,
		GeneratedAt:             s.now().UTC(),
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

// publishDashboard schedules an asynchronous, coalesced SSE dashboard broadcast.
// No database queries run when no SSE clients are connected.
func (s *Server) publishDashboard() {
	if s.db == nil || s.hub.count() == 0 {
		return
	}
	select {
	case s.dashNotify <- struct{}{}:
	default:
	}
}

func (s *Server) runDashboardBroadcaster() {
	for {
		select {
		case <-s.hub.done:
			return
		case <-s.dashNotify:
			if s.hub.count() == 0 {
				continue
			}
			s.broadcastDashboardOnce()
		}
	}
}

func (s *Server) broadcastDashboardOnce() {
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
