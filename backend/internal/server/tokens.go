package server

import (
	"database/sql"
	"errors"
	"net/http"
	"time"

	"github.com/kffLyan/e-votingOsis-v2/backend/internal/security"
)

const (
	maxTokensPerBatch = 500
)

type tokenBatchStat struct {
	ID        uint64    `json:"id"`
	KelasID   *uint64   `json:"kelas_id"`
	KelasNama string    `json:"kelas_nama"`
	Quantity  int       `json:"quantity"`
	CreatedAt time.Time `json:"created_at"`
	Unused    int64     `json:"unused"`
	InUse     int64     `json:"in_use"`
	Used      int64     `json:"used"`
	Revoked   int64     `json:"revoked"`
}

func encryptStoredToken(pepper []byte, token string) ([]byte, error) {
	return security.EncryptTokenForStorage(pepper, token)
}

func decryptStoredToken(pepper []byte, ciphertext []byte) (string, error) {
	return security.DecryptTokenFromStorage(pepper, ciphertext)
}

func (s *Server) handleAdminGenerateTokens(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Count   int     `json:"count"`
		KelasID *uint64 `json:"kelas_id"`
	}
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_request", "Format request tidak valid.")
		return
	}
	if req.Count < 1 || req.Count > maxTokensPerBatch {
		writeError(w, http.StatusUnprocessableEntity, "validation_error", "Jumlah token harus antara 1 dan 500.")
		return
	}
	if req.KelasID != nil && *req.KelasID == 0 {
		writeError(w, http.StatusUnprocessableEntity, "validation_error", "Kelas tidak valid.")
		return
	}

	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin generate tokens", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	var electionStatus string
	if err := tx.QueryRowContext(ctx, `SELECT status FROM election_settings WHERE id = 1 FOR UPDATE`).Scan(&electionStatus); err != nil {
		s.logError("lock election for token generation", err)
		writeInternalError(w)
		return
	}
	if electionStatus == "closed" {
		writeError(w, http.StatusConflict, "election_closed", "Pemilihan sudah ditutup. Token baru tidak dapat dibuat.")
		return
	}

	if req.KelasID != nil {
		var kelasID uint64
		err := tx.QueryRowContext(ctx, `SELECT id FROM kelas WHERE id = ? FOR UPDATE`, *req.KelasID).Scan(&kelasID)
		if errors.Is(err, sql.ErrNoRows) {
			writeError(w, http.StatusNotFound, "not_found", "Kelas tidak ditemukan.")
			return
		}
		if err != nil {
			s.logError("lock kelas for token generation", err)
			writeInternalError(w)
			return
		}
	}

	now := s.now().UTC()
	res, err := tx.ExecContext(ctx,
		`INSERT INTO token_batches (created_by, kelas_id, quantity, created_at) VALUES (?, ?, ?, ?)`,
		adminFrom(r).ID, req.KelasID, req.Count, now,
	)
	if err != nil {
		s.logError("insert token batch", err)
		writeInternalError(w)
		return
	}
	batchID, err := res.LastInsertId()
	if err != nil {
		s.logError("token batch id", err)
		writeInternalError(w)
		return
	}

	plaintextTokens := make([]string, 0, req.Count)
	for i := 0; i < req.Count; i++ {
		inserted := false
		for attempt := 0; attempt < 5; attempt++ {
			token, err := security.GenerateToken()
			if err != nil {
				s.logError("generate token", err)
				writeInternalError(w)
				return
			}
			hash := security.HashToken(s.cfg.TokenPepper, token)
			ciphertext, err := encryptStoredToken(s.cfg.TokenPepper, token)
			if err != nil {
				s.logError("encrypt generated token", err)
				writeInternalError(w)
				return
			}
			_, err = tx.ExecContext(ctx,
				`INSERT INTO tokens (batch_id, token_hash, token_ciphertext, status, created_at) VALUES (?, ?, ?, 'unused', ?)`,
				batchID, hash, ciphertext, now,
			)
			if err == nil {
				plaintextTokens = append(plaintextTokens, token)
				inserted = true
				break
			}
			if isDuplicateKey(err) {
				continue
			}
			s.logError("insert token", err)
			writeInternalError(w)
			return
		}
		if !inserted {
			s.logError("insert token", errors.New("token collision retries exhausted"))
			writeInternalError(w)
			return
		}
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit token batch", err)
		writeInternalError(w)
		return
	}

	admin := adminFrom(r)
	s.auditAdmin(ctx, admin.ID, "tokens_generated", map[string]any{
		"batch_id": batchID, "quantity": req.Count, "kelas_id": req.KelasID,
	}, s.clientIP(r))
	s.publishDashboard()

	writeJSON(w, http.StatusCreated, map[string]any{
		"batch": map[string]any{
			"id":         batchID,
			"quantity":   req.Count,
			"kelas_id":   req.KelasID,
			"created_at": now,
		},
		"tokens": plaintextTokens,
	})
}

func (s *Server) handleAdminListTokenBatches(w http.ResponseWriter, r *http.Request) {
	rows, err := s.db.QueryContext(r.Context(),
		`SELECT b.id, b.kelas_id, COALESCE(k.nama, ''), b.quantity, b.created_at,
		        COALESCE(SUM(CASE WHEN t.status = 'unused' THEN 1 ELSE 0 END), 0),
		        COALESCE(SUM(CASE WHEN t.status = 'in_use' THEN 1 ELSE 0 END), 0),
		        COALESCE(SUM(CASE WHEN t.status = 'used' THEN 1 ELSE 0 END), 0),
		        COALESCE(SUM(CASE WHEN t.status = 'revoked' THEN 1 ELSE 0 END), 0)
		 FROM token_batches b
		 LEFT JOIN kelas k ON k.id = b.kelas_id
		 LEFT JOIN tokens t ON t.batch_id = b.id
		 GROUP BY b.id, b.kelas_id, k.nama, b.quantity, b.created_at
		 ORDER BY b.id DESC
		 LIMIT 100`)
	if err != nil {
		s.logError("list token batches", err)
		writeInternalError(w)
		return
	}
	defer rows.Close()

	batches := make([]tokenBatchStat, 0)
	for rows.Next() {
		var (
			b       tokenBatchStat
			kelasID sql.NullInt64
		)
		if err := rows.Scan(&b.ID, &kelasID, &b.KelasNama, &b.Quantity, &b.CreatedAt, &b.Unused, &b.InUse, &b.Used, &b.Revoked); err != nil {
			s.logError("scan token batch", err)
			writeInternalError(w)
			return
		}
		if kelasID.Valid {
			v := uint64(kelasID.Int64)
			b.KelasID = &v
		}
		batches = append(batches, b)
	}
	if err := rows.Err(); err != nil {
		s.logError("iterate token batches", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"batches": batches})
}

func (s *Server) handleAdminRevokeTokenBatch(w http.ResponseWriter, r *http.Request) {
	batchID, ok := parsePathID(r)
	if !ok {
		writeError(w, http.StatusNotFound, "not_found", "Batch token tidak ditemukan.")
		return
	}
	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin revoke token batch", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	// Lock order matches ballot/vote flows: election_settings -> ballot_sessions -> tokens.
	var electionStatus string
	if err := tx.QueryRowContext(ctx, `SELECT status FROM election_settings WHERE id = 1 FOR UPDATE`).Scan(&electionStatus); err != nil {
		s.logError("lock election for revoke batch", err)
		writeInternalError(w)
		return
	}

	var found uint64
	err = tx.QueryRowContext(ctx, `SELECT id FROM token_batches WHERE id = ? FOR UPDATE`, batchID).Scan(&found)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "not_found", "Batch token tidak ditemukan.")
		return
	}
	if err != nil {
		s.logError("lock token batch", err)
		writeInternalError(w)
		return
	}
	if _, err := tx.ExecContext(ctx,
		`DELETE bs FROM ballot_sessions bs
		 JOIN tokens t ON t.id = bs.token_id
		 WHERE t.batch_id = ? AND t.status IN ('unused', 'in_use')`, batchID); err != nil {
		s.logError("delete sessions for revoked tokens", err)
		writeInternalError(w)
		return
	}
	res, err := tx.ExecContext(ctx,
		`UPDATE tokens SET status = 'revoked', reserved_until = NULL
		 WHERE batch_id = ? AND status IN ('unused', 'in_use')`, batchID)
	if err != nil {
		s.logError("revoke batch tokens", err)
		writeInternalError(w)
		return
	}
	revoked, _ := res.RowsAffected()
	if err := tx.Commit(); err != nil {
		s.logError("commit revoke token batch", err)
		writeInternalError(w)
		return
	}

	admin := adminFrom(r)
	s.auditAdmin(ctx, admin.ID, "token_batch_revoked", map[string]any{"batch_id": batchID, "revoked": revoked}, s.clientIP(r))
	s.publishDashboard()
	writeJSON(w, http.StatusOK, map[string]any{"batch_id": batchID, "revoked": revoked})
}
