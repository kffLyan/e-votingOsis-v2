package server

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"time"

	"github.com/kffLyan/e-votingOsis-v2/backend/internal/security"
)

type ballotContextKey struct{}

type ballotCtx struct {
	SessionHash []byte
	TokenID     uint64
	CSRFToken   string
	ExpiresAt   time.Time
	VotedAt     *time.Time
}

func ballotFrom(r *http.Request) ballotCtx {
	c, _ := r.Context().Value(ballotContextKey{}).(ballotCtx)
	return c
}

func (s *Server) ballotAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		cookie, err := r.Cookie(ballotCookieName)
		if err != nil || cookie.Value == "" {
			writeError(w, http.StatusUnauthorized, "ballot_session_required", "Sesi voting tidak ditemukan. Masukkan token terlebih dahulu.")
			return
		}
		now := s.now().UTC()
		sessionHash := security.HashSessionToken(cookie.Value)

		var (
			bc            ballotCtx
			votedAt       sql.NullTime
			tokenStatus   string
			reservedUntil sql.NullTime
		)
		err = s.db.QueryRowContext(r.Context(),
			`SELECT bs.token_id, bs.csrf_token, bs.expires_at, bs.voted_at, t.status, t.reserved_until
			 FROM ballot_sessions bs
			 JOIN tokens t ON t.id = bs.token_id
			 WHERE bs.token_hash = ?`,
			sessionHash,
		).Scan(&bc.TokenID, &bc.CSRFToken, &bc.ExpiresAt, &votedAt, &tokenStatus, &reservedUntil)
		if errors.Is(err, sql.ErrNoRows) {
			s.clearSessionCookie(w, ballotCookieName, ballotCookiePath)
			writeError(w, http.StatusUnauthorized, "ballot_session_expired", "Sesi voting telah berakhir. Masukkan token kembali.")
			return
		}
		if err != nil {
			s.logError("load ballot session", err)
			writeInternalError(w)
			return
		}

		expired := !now.Before(bc.ExpiresAt) || tokenStatus == "revoked"
		if votedAt.Valid {
			if tokenStatus != "used" {
				expired = true
			}
		} else {
			if tokenStatus != "in_use" || !reservedUntil.Valid || !now.Before(reservedUntil.Time) {
				expired = true
			}
		}
		if expired {
			s.clearSessionCookie(w, ballotCookieName, ballotCookiePath)
			writeError(w, http.StatusUnauthorized, "ballot_session_expired", "Sesi voting telah berakhir. Masukkan token kembali.")
			return
		}
		bc.SessionHash = sessionHash
		if votedAt.Valid {
			t := votedAt.Time
			bc.VotedAt = &t
		}

		switch r.Method {
		case http.MethodGet, http.MethodHead, http.MethodOptions:
		default:
			if !security.ConstantTimeEqual(r.Header.Get("X-CSRF-Token"), bc.CSRFToken) {
				writeError(w, http.StatusForbidden, "csrf_invalid", "Permintaan tidak valid.")
				return
			}
		}

		ctx := context.WithValue(r.Context(), ballotContextKey{}, bc)
		next(w, r.WithContext(ctx))
	}
}

type ballotSessionRequest struct {
	Token string `json:"token"`
}

func (s *Server) handleBallotCreateSession(w http.ResponseWriter, r *http.Request) {
	ip := s.clientIP(r)
	if ok, retry := s.tokenLimiter.Allow("token:ip:" + ip); !ok {
		writeTooMany(w, retry, "Terlalu banyak percobaan. Coba lagi nanti.")
		return
	}
	failKey := "token:fail:" + ip
	if blocked, retry := s.tokenFailLimiter.Blocked(failKey); blocked {
		writeTooMany(w, retry, "Terlalu banyak percobaan token yang gagal. Coba lagi nanti.")
		return
	}

	var req ballotSessionRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_request", "Format request tidak valid.")
		return
	}
	normalized, validFormat := security.NormalizeToken(req.Token)
	if !validFormat {
		s.tokenFailLimiter.Record(failKey)
		writeError(w, http.StatusUnauthorized, "invalid_token", "Token tidak valid.")
		return
	}

	now := s.now().UTC()
	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin ballot session", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	var electionStatus string
	if err := tx.QueryRowContext(ctx, `SELECT status FROM election_settings WHERE id = 1 FOR UPDATE`).Scan(&electionStatus); err != nil {
		s.logError("lock election for token redeem", err)
		writeInternalError(w)
		return
	}
	switch electionStatus {
	case "draft":
		writeError(w, http.StatusForbidden, "election_not_open", "Pemilihan belum dibuka.")
		return
	case "closed":
		writeError(w, http.StatusForbidden, "election_closed", "Waktu memilih sudah selesai.")
		return
	}

	tokenHash := security.HashToken(s.cfg.TokenPepper, normalized)
	var (
		tokenID     uint64
		tokenStatus string
	)
	err = tx.QueryRowContext(ctx, `SELECT id, status FROM tokens WHERE token_hash = ? FOR UPDATE`, tokenHash).Scan(&tokenID, &tokenStatus)
	if errors.Is(err, sql.ErrNoRows) {
		s.tokenFailLimiter.Record(failKey)
		writeError(w, http.StatusUnauthorized, "invalid_token", "Token tidak valid.")
		return
	}
	if err != nil {
		s.logError("lookup token", err)
		writeInternalError(w)
		return
	}
	switch tokenStatus {
	case "used":
		writeError(w, http.StatusConflict, "token_used", "Token sudah dipakai. Token hanya berlaku untuk satu suara.")
		return
	case "unused", "in_use":
	case "revoked":
		s.tokenFailLimiter.Record(failKey)
		writeError(w, http.StatusUnauthorized, "invalid_token", "Token tidak valid.")
		return
	default:
		s.log.Error("unexpected token status", "status", tokenStatus)
		writeInternalError(w)
		return
	}

	sessionRaw, err := security.RandomToken(32)
	if err != nil {
		s.logError("generate ballot session", err)
		writeInternalError(w)
		return
	}
	csrfToken, err := security.RandomToken(32)
	if err != nil {
		s.logError("generate ballot csrf", err)
		writeInternalError(w)
		return
	}

	expiresAt := now.Add(s.cfg.BallotSessionTTL)
	if _, err := tx.ExecContext(ctx, `DELETE FROM ballot_sessions WHERE token_id = ?`, tokenID); err != nil {
		s.logError("invalidate old ballot sessions", err)
		writeInternalError(w)
		return
	}
	if _, err := tx.ExecContext(ctx, `UPDATE tokens SET status = 'in_use', reserved_until = ? WHERE id = ?`, expiresAt, tokenID); err != nil {
		s.logError("reserve token", err)
		writeInternalError(w)
		return
	}
	if _, err := tx.ExecContext(ctx,
		`INSERT INTO ballot_sessions (token_hash, token_id, csrf_token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)`,
		security.HashSessionToken(sessionRaw), tokenID, csrfToken, expiresAt, now,
	); err != nil {
		s.logError("insert ballot session", err)
		writeInternalError(w)
		return
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit ballot session", err)
		writeInternalError(w)
		return
	}

	s.setSessionCookie(w, ballotCookieName, ballotCookiePath, sessionRaw, expiresAt, s.cfg.BallotSessionTTL)
	s.publishDashboard()
	writeJSON(w, http.StatusOK, map[string]any{
		"status":     "active",
		"csrf_token": csrfToken,
		"expires_at": expiresAt,
	})
}

func (s *Server) handleBallotGetSession(w http.ResponseWriter, r *http.Request) {
	bc := ballotFrom(r)
	if bc.VotedAt != nil {
		writeJSON(w, http.StatusOK, map[string]any{
			"status":     "voted",
			"voted_at":   *bc.VotedAt,
			"expires_at": bc.ExpiresAt,
		})
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"status":     "active",
		"csrf_token": bc.CSRFToken,
		"expires_at": bc.ExpiresAt,
	})
}

func (s *Server) handleBallotListPaslon(w http.ResponseWriter, r *http.Request) {
	if ballotFrom(r).VotedAt != nil {
		writeError(w, http.StatusForbidden, "already_voted", "Anda sudah melakukan vote sebelumnya. Token tidak bisa dipakai lagi.")
		return
	}
	list, err := s.listPublishedPaslon(r.Context())
	if err != nil {
		s.logError("list paslon for ballot", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"paslon": list})
}

func (s *Server) handleBallotGetPaslon(w http.ResponseWriter, r *http.Request) {
	if ballotFrom(r).VotedAt != nil {
		writeError(w, http.StatusForbidden, "already_voted", "Anda sudah melakukan vote sebelumnya. Token tidak bisa dipakai lagi.")
		return
	}
	id, ok := parsePathID(r)
	if !ok {
		writeError(w, http.StatusNotFound, "not_found", "Paslon tidak ditemukan.")
		return
	}
	p, err := s.getPublishedPaslon(r.Context(), id)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "not_found", "Paslon tidak ditemukan.")
		return
	}
	if err != nil {
		s.logError("get paslon for ballot", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"paslon": p})
}

type voteRequest struct {
	PaslonID uint64 `json:"paslon_id"`
}

func (s *Server) handleBallotVote(w http.ResponseWriter, r *http.Request) {
	bc := ballotFrom(r)
	if bc.VotedAt != nil {
		writeError(w, http.StatusConflict, "already_voted", "Anda sudah melakukan vote sebelumnya.")
		return
	}
	var req voteRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_request", "Format request tidak valid.")
		return
	}
	if req.PaslonID == 0 {
		writeError(w, http.StatusUnprocessableEntity, "validation_error", "Pilih satu paslon terlebih dahulu.")
		return
	}

	now := s.now().UTC()
	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin vote", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	// Lock order: election_settings -> ballot_sessions -> tokens -> votes.
	var electionStatus string
	if err := tx.QueryRowContext(ctx, `SELECT status FROM election_settings WHERE id = 1 FOR UPDATE`).Scan(&electionStatus); err != nil {
		s.logError("lock election for vote", err)
		writeInternalError(w)
		return
	}
	if electionStatus == "closed" {
		writeError(w, http.StatusForbidden, "election_closed", "Waktu memilih sudah selesai.")
		return
	}
	if electionStatus != "open" {
		writeError(w, http.StatusForbidden, "election_not_open", "Pemilihan belum dibuka.")
		return
	}

	var (
		tokenID        uint64
		sessionExpires time.Time
		sessionVoted   sql.NullTime
	)
	err = tx.QueryRowContext(ctx,
		`SELECT token_id, expires_at, voted_at FROM ballot_sessions WHERE token_hash = ? FOR UPDATE`,
		bc.SessionHash,
	).Scan(&tokenID, &sessionExpires, &sessionVoted)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusUnauthorized, "ballot_session_expired", "Sesi voting telah berakhir. Masukkan token kembali.")
		return
	}
	if err != nil {
		s.logError("lock ballot session", err)
		writeInternalError(w)
		return
	}
	if sessionVoted.Valid {
		writeError(w, http.StatusConflict, "already_voted", "Anda sudah melakukan vote sebelumnya.")
		return
	}
	if !now.Before(sessionExpires) {
		writeError(w, http.StatusUnauthorized, "ballot_session_expired", "Sesi voting telah berakhir. Masukkan token kembali.")
		return
	}

	var (
		tokenStatus   string
		reservedUntil sql.NullTime
	)
	err = tx.QueryRowContext(ctx, `SELECT status, reserved_until FROM tokens WHERE id = ? FOR UPDATE`, tokenID).Scan(&tokenStatus, &reservedUntil)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusUnauthorized, "ballot_session_expired", "Sesi voting telah berakhir. Masukkan token kembali.")
		return
	}
	if err != nil {
		s.logError("lock token for vote", err)
		writeInternalError(w)
		return
	}
	if tokenStatus == "used" {
		writeError(w, http.StatusConflict, "already_voted", "Anda sudah melakukan vote sebelumnya.")
		return
	}
	if tokenStatus != "in_use" || !reservedUntil.Valid || !now.Before(reservedUntil.Time) {
		writeError(w, http.StatusUnauthorized, "ballot_session_expired", "Sesi voting telah berakhir. Masukkan token kembali.")
		return
	}

	var paslonID uint64
	err = tx.QueryRowContext(ctx, `SELECT id FROM paslon WHERE id = ? AND status_publikasi = 'published'`, req.PaslonID).Scan(&paslonID)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusUnprocessableEntity, "invalid_paslon", "Paslon tidak ditemukan.")
		return
	}
	if err != nil {
		s.logError("check paslon for vote", err)
		writeInternalError(w)
		return
	}

	res, err := tx.ExecContext(ctx,
		`UPDATE tokens SET status = 'used', used_at = ?, reserved_until = NULL WHERE id = ? AND status = 'in_use'`,
		now, tokenID,
	)
	if err != nil {
		s.logError("mark token used", err)
		writeInternalError(w)
		return
	}
	if n, _ := res.RowsAffected(); n != 1 {
		writeError(w, http.StatusConflict, "already_voted", "Anda sudah melakukan vote sebelumnya.")
		return
	}
	if _, err := tx.ExecContext(ctx, `INSERT INTO votes (paslon_id, created_at) VALUES (?, ?)`, paslonID, now); err != nil {
		s.logError("insert vote", err)
		writeInternalError(w)
		return
	}
	res, err = tx.ExecContext(ctx,
		`UPDATE ballot_sessions SET voted_at = ? WHERE token_hash = ? AND voted_at IS NULL`,
		now, bc.SessionHash,
	)
	if err != nil {
		s.logError("mark ballot session voted", err)
		writeInternalError(w)
		return
	}
	if n, _ := res.RowsAffected(); n != 1 {
		writeError(w, http.StatusConflict, "already_voted", "Anda sudah melakukan vote sebelumnya.")
		return
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit vote", err)
		writeInternalError(w)
		return
	}

	s.publishDashboard()
	writeJSON(w, http.StatusCreated, map[string]any{
		"status":   "voted",
		"voted_at": now,
	})
}
