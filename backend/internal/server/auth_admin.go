package server

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/kffLyan/e-votingOsis-v2/backend/internal/security"
)

type adminContextKey struct{}

type adminCtx struct {
	ID          uint64
	Username    string
	SessionHash []byte
	CSRFToken   string
	ExpiresAt   time.Time
}

func adminFrom(r *http.Request) adminCtx {
	c, _ := r.Context().Value(adminContextKey{}).(adminCtx)
	return c
}

func (s *Server) adminAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		cookie, err := r.Cookie(adminCookieName)
		if err != nil || cookie.Value == "" {
			writeError(w, http.StatusUnauthorized, "unauthorized", "Sesi admin tidak ditemukan. Silakan masuk kembali.")
			return
		}
		now := s.now().UTC()
		sessionHash := security.HashSessionToken(cookie.Value)
		var ac adminCtx
		err = s.db.QueryRowContext(r.Context(),
			`SELECT a.id, a.username, s.csrf_token, s.expires_at
			 FROM admin_sessions s
			 JOIN admins a ON a.id = s.admin_id
			 WHERE s.token_hash = ? AND s.expires_at > ?`,
			sessionHash, now,
		).Scan(&ac.ID, &ac.Username, &ac.CSRFToken, &ac.ExpiresAt)
		if errors.Is(err, sql.ErrNoRows) {
			s.clearSessionCookie(w, adminCookieName, adminCookiePath)
			writeError(w, http.StatusUnauthorized, "unauthorized", "Sesi admin telah berakhir. Silakan masuk kembali.")
			return
		}
		if err != nil {
			s.logError("load admin session", err)
			writeInternalError(w)
			return
		}
		ac.SessionHash = sessionHash

		switch r.Method {
		case http.MethodGet, http.MethodHead, http.MethodOptions:
		default:
			if !security.ConstantTimeEqual(r.Header.Get("X-CSRF-Token"), ac.CSRFToken) {
				writeError(w, http.StatusForbidden, "csrf_invalid", "Permintaan tidak valid.")
				return
			}
		}

		ctx := context.WithValue(r.Context(), adminContextKey{}, ac)
		next(w, r.WithContext(ctx))
	}
}

type adminLoginRequest struct {
	Username string `json:"username"`
	Password string `json:"password"`
}

func (s *Server) handleAdminLogin(w http.ResponseWriter, r *http.Request) {
	ip := s.clientIP(r)
	if ok, retry := s.loginLimiter.Allow("login:ip:" + ip); !ok {
		writeTooMany(w, retry, "Terlalu banyak percobaan login. Coba lagi nanti.")
		return
	}

	var req adminLoginRequest
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_request", "Format request tidak valid.")
		return
	}
	username := strings.ToLower(strings.TrimSpace(req.Username))
	if username == "" || req.Password == "" || len(username) > 64 || len(req.Password) > 256 {
		writeError(w, http.StatusUnauthorized, "invalid_credentials", "Username atau password salah.")
		return
	}
	if ok, retry := s.loginLimiter.Allow("login:ipuser:" + ip + ":" + username); !ok {
		writeTooMany(w, retry, "Terlalu banyak percobaan login. Coba lagi nanti.")
		return
	}

	ctx := r.Context()
	var (
		adminID uint64
		hash    string
	)
	err := s.db.QueryRowContext(ctx, `SELECT id, password_hash FROM admins WHERE username = ?`, username).Scan(&adminID, &hash)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		s.logError("load admin for login", err)
		writeInternalError(w)
		return
	}

	valid := false
	if errors.Is(err, sql.ErrNoRows) {
		// Equalize timing between unknown usernames and wrong passwords.
		_, _ = security.VerifyPassword(s.dummy, req.Password)
	} else {
		ok, verifyErr := security.VerifyPassword(hash, req.Password)
		if verifyErr != nil {
			s.log.Error("invalid stored admin password hash", "admin_id", adminID, "error", verifyErr)
		} else {
			valid = ok
		}
	}
	if !valid {
		s.auditSystem(ctx, "admin_login_failed", map[string]any{"username": truncate(username, 64)}, ip)
		writeError(w, http.StatusUnauthorized, "invalid_credentials", "Username atau password salah.")
		return
	}

	now := s.now().UTC()
	expiresAt := now.Add(s.cfg.AdminSessionTTL)
	sessionRaw, err := security.RandomToken(32)
	if err != nil {
		s.logError("generate admin session", err)
		writeInternalError(w)
		return
	}
	csrfToken, err := security.RandomToken(32)
	if err != nil {
		s.logError("generate admin csrf", err)
		writeInternalError(w)
		return
	}
	if _, err := s.db.ExecContext(ctx,
		`INSERT INTO admin_sessions (token_hash, admin_id, csrf_token, expires_at, created_at, ip, user_agent)
		 VALUES (?, ?, ?, ?, ?, ?, ?)`,
		security.HashSessionToken(sessionRaw), adminID, csrfToken, expiresAt, now, truncate(ip, 45), truncate(r.UserAgent(), 255),
	); err != nil {
		s.logError("create admin session", err)
		writeInternalError(w)
		return
	}

	s.setSessionCookie(w, adminCookieName, adminCookiePath, sessionRaw, expiresAt, s.cfg.AdminSessionTTL)
	s.auditAdmin(ctx, adminID, "admin_login_success", nil, ip)
	writeJSON(w, http.StatusOK, map[string]any{
		"admin": map[string]any{
			"id":       adminID,
			"username": username,
		},
		"csrf_token": csrfToken,
		"expires_at": expiresAt,
	})
}

func (s *Server) handleAdminLogout(w http.ResponseWriter, r *http.Request) {
	ac := adminFrom(r)
	if _, err := s.db.ExecContext(r.Context(), `DELETE FROM admin_sessions WHERE token_hash = ?`, ac.SessionHash); err != nil {
		s.logError("delete admin session", err)
		writeInternalError(w)
		return
	}
	s.hub.disconnectSession(ac.SessionHash)
	s.clearSessionCookie(w, adminCookieName, adminCookiePath)
	s.auditAdmin(r.Context(), ac.ID, "admin_logout", nil, s.clientIP(r))
	writeJSON(w, http.StatusOK, map[string]any{"status": "logged_out"})
}

func (s *Server) handleAdminMe(w http.ResponseWriter, r *http.Request) {
	ac := adminFrom(r)
	writeJSON(w, http.StatusOK, map[string]any{
		"admin": map[string]any{
			"id":       ac.ID,
			"username": ac.Username,
		},
		"csrf_token": ac.CSRFToken,
		"expires_at": ac.ExpiresAt,
	})
}
