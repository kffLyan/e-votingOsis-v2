package server

import (
	"context"
	"database/sql"
	"net/http"
	"time"
)

type electionInfo struct {
	Title    string     `json:"title"`
	Status   string     `json:"status"`
	OpenedAt *time.Time `json:"opened_at"`
	ClosedAt *time.Time `json:"closed_at"`
}

func (s *Server) getElection(ctx context.Context) (electionInfo, error) {
	var (
		e             electionInfo
		opened, close sql.NullTime
	)
	err := s.db.QueryRowContext(ctx,
		`SELECT title, status, opened_at, closed_at FROM election_settings WHERE id = 1`,
	).Scan(&e.Title, &e.Status, &opened, &close)
	if err != nil {
		return e, err
	}
	if opened.Valid {
		t := opened.Time
		e.OpenedAt = &t
	}
	if close.Valid {
		t := close.Time
		e.ClosedAt = &t
	}
	return e, nil
}

func (s *Server) handleHealth(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 2*time.Second)
	defer cancel()
	if err := s.db.PingContext(ctx); err != nil {
		writeJSON(w, http.StatusServiceUnavailable, map[string]any{"status": "unavailable"})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"status": "ok"})
}

func (s *Server) handlePublicElection(w http.ResponseWriter, r *http.Request) {
	e, err := s.getElection(r.Context())
	if err != nil {
		s.logError("load public election", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"election": e})
}

func (s *Server) handleAdminOpenElection(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin open election", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	var status string
	if err := tx.QueryRowContext(ctx, `SELECT status FROM election_settings WHERE id = 1 FOR UPDATE`).Scan(&status); err != nil {
		s.logError("lock election for open", err)
		writeInternalError(w)
		return
	}
	if status == "open" {
		writeError(w, http.StatusConflict, "invalid_state", "Pemilihan sudah dibuka.")
		return
	}
	var paslonCount int
	if err := tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM paslon WHERE status_publikasi = 'published'`).Scan(&paslonCount); err != nil {
		s.logError("count paslon", err)
		writeInternalError(w)
		return
	}
	if paslonCount < 1 {
		writeError(w, http.StatusUnprocessableEntity, "no_paslon", "Tambahkan atau publikasikan minimal satu paslon sebelum membuka pemilihan.")
		return
	}
	now := s.now().UTC()
	if _, err := tx.ExecContext(ctx,
		`UPDATE election_settings SET status = 'open', opened_at = ?, closed_at = NULL, updated_at = ? WHERE id = 1`,
		now, now,
	); err != nil {
		s.logError("open election", err)
		writeInternalError(w)
		return
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit open election", err)
		writeInternalError(w)
		return
	}

	admin := adminFrom(r)
	s.auditAdmin(ctx, admin.ID, "election_opened", nil, s.clientIP(r))
	s.publishDashboard()

	e, err := s.getElection(ctx)
	if err != nil {
		s.logError("load election after open", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"election": e})
}

func (s *Server) handleAdminCloseElection(w http.ResponseWriter, r *http.Request) {
	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin close election", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	var status string
	if err := tx.QueryRowContext(ctx, `SELECT status FROM election_settings WHERE id = 1 FOR UPDATE`).Scan(&status); err != nil {
		s.logError("lock election for close", err)
		writeInternalError(w)
		return
	}
	if status != "open" {
		writeError(w, http.StatusConflict, "invalid_state", "Pemilihan belum dibuka atau sudah ditutup.")
		return
	}
	now := s.now().UTC()
	if _, err := tx.ExecContext(ctx,
		`UPDATE election_settings SET status = 'closed', closed_at = ?, updated_at = ? WHERE id = 1`,
		now, now,
	); err != nil {
		s.logError("close election", err)
		writeInternalError(w)
		return
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit close election", err)
		writeInternalError(w)
		return
	}

	admin := adminFrom(r)
	s.auditAdmin(ctx, admin.ID, "election_closed", nil, s.clientIP(r))
	s.publishDashboard()

	e, err := s.getElection(ctx)
	if err != nil {
		s.logError("load election after close", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"election": e})
}
