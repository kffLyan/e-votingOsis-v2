// Package server wires HTTP routes, middleware, and feature handlers.
package server

import (
	"context"
	"database/sql"
	"log/slog"
	"net/http"
	"sync"
	"time"

	"github.com/kffLyan/e-votingOsis-v2/backend/internal/config"
	"github.com/kffLyan/e-votingOsis-v2/backend/internal/security"
)

const (
	adminCookieName  = "admin_session"
	adminCookiePath  = "/api/admin"
	ballotCookieName = "ballot_session"
	ballotCookiePath = "/api/ballot"

	adminSessionTTLDefault = 8 * time.Hour
	maxJSONBodyBytes       = 1 << 20

	// Rate limits. Sized for a school event while still slowing brute force.
	loginAttemptsPerWindow = 10
	loginWindow            = 15 * time.Minute
	tokenRequestsPerWindow = 120
	tokenWindow            = time.Minute
	tokenFailuresPerWindow = 20
	tokenFailureWindow     = 15 * time.Minute
)

// Server holds dependencies shared by HTTP handlers.
type Server struct {
	cfg   config.Config
	db    *sql.DB
	log   *slog.Logger
	mux   *http.ServeMux
	dummy string // dummy Argon2id hash for timing equalization

	loginLimiter     *security.Limiter
	tokenLimiter     *security.Limiter
	tokenFailLimiter *security.Limiter

	allowedOrigins map[string]struct{}

	hub        *sseHub
	dashMu     sync.Mutex
	dashNotify chan struct{}
	now        func() time.Time
}

// New constructs a Server and registers all routes.
func New(cfg config.Config, db *sql.DB, logger *slog.Logger) (*Server, error) {
	if logger == nil {
		logger = slog.Default()
	}
	dummy, err := security.HashPassword("timing-equalization-dummy-password-2026")
	if err != nil {
		return nil, err
	}
	s := &Server{
		cfg:              cfg,
		db:               db,
		log:              logger,
		mux:              http.NewServeMux(),
		dummy:            dummy,
		loginLimiter:     security.NewLimiter(loginAttemptsPerWindow, loginWindow),
		tokenLimiter:     security.NewLimiter(tokenRequestsPerWindow, tokenWindow),
		tokenFailLimiter: security.NewLimiter(tokenFailuresPerWindow, tokenFailureWindow),
		allowedOrigins:   make(map[string]struct{}, len(cfg.AllowedOrigins)),
		hub:              newSSEHub(200),
		dashNotify:       make(chan struct{}, 1),
		now:              time.Now,
	}
	for _, origin := range cfg.AllowedOrigins {
		s.allowedOrigins[origin] = struct{}{}
	}
	s.routes()
	go s.runDashboardBroadcaster()
	return s, nil
}

func (s *Server) routes() {
	s.mux.HandleFunc("GET /healthz", s.handleHealth)
	s.mux.HandleFunc("GET /api/election", s.handlePublicElection)
	s.mux.HandleFunc("GET /uploads/{filename}", s.handleUpload)

	// Student ballot flow.
	s.mux.HandleFunc("POST /api/ballot/session", s.handleBallotCreateSession)
	s.mux.HandleFunc("GET /api/ballot/session", s.ballotAuth(s.handleBallotGetSession))
	s.mux.HandleFunc("GET /api/ballot/paslon", s.ballotAuth(s.handleBallotListPaslon))
	s.mux.HandleFunc("GET /api/ballot/paslon/{id}", s.ballotAuth(s.handleBallotGetPaslon))
	s.mux.HandleFunc("POST /api/ballot/vote", s.ballotAuth(s.handleBallotVote))

	// Admin panel.
	s.mux.HandleFunc("POST /api/admin/auth/login", s.handleAdminLogin)
	s.mux.HandleFunc("POST /api/admin/auth/logout", s.adminAuth(s.handleAdminLogout))
	s.mux.HandleFunc("GET /api/admin/auth/me", s.adminAuth(s.handleAdminMe))
	s.mux.HandleFunc("GET /api/admin/dashboard", s.adminAuth(s.handleAdminDashboard))
	s.mux.HandleFunc("GET /api/admin/events", s.adminAuth(s.handleAdminEvents))
	s.mux.HandleFunc("POST /api/admin/election/open", s.adminAuth(s.handleAdminOpenElection))
	s.mux.HandleFunc("POST /api/admin/election/close", s.adminAuth(s.handleAdminCloseElection))
	s.mux.HandleFunc("POST /api/admin/election/reset-votes", s.adminAuth(s.handleAdminResetVotes))
	s.mux.HandleFunc("GET /api/admin/paslon", s.adminAuth(s.handleAdminListPaslon))
	s.mux.HandleFunc("POST /api/admin/paslon", s.adminAuth(s.handleAdminCreatePaslon))
	s.mux.HandleFunc("PUT /api/admin/paslon/{id}", s.adminAuth(s.handleAdminUpdatePaslon))
	s.mux.HandleFunc("DELETE /api/admin/paslon/{id}", s.adminAuth(s.handleAdminDeletePaslon))
	s.mux.HandleFunc("POST /api/admin/paslon/{id}/photo", s.adminAuth(s.handleAdminUploadPaslonPhoto))
	s.mux.HandleFunc("POST /api/admin/paslon/{id}/status", s.adminAuth(s.handleAdminSetPaslonStatus))
	s.mux.HandleFunc("GET /api/admin/kelas", s.adminAuth(s.handleAdminListKelas))
	s.mux.HandleFunc("POST /api/admin/kelas", s.adminAuth(s.handleAdminCreateKelas))
	s.mux.HandleFunc("PUT /api/admin/kelas/{id}", s.adminAuth(s.handleAdminUpdateKelas))
	s.mux.HandleFunc("DELETE /api/admin/kelas/{id}", s.adminAuth(s.handleAdminDeleteKelas))
	s.mux.HandleFunc("GET /api/admin/kelas/{id}/tokens", s.adminAuth(s.handleAdminKelasTokens))
	s.mux.HandleFunc("POST /api/admin/tokens/generate", s.adminAuth(s.handleAdminGenerateTokens))
	s.mux.HandleFunc("GET /api/admin/token-batches", s.adminAuth(s.handleAdminListTokenBatches))
	s.mux.HandleFunc("POST /api/admin/token-batches/{id}/revoke", s.adminAuth(s.handleAdminRevokeTokenBatch))
	s.mux.HandleFunc("GET /api/admin/audit-logs", s.adminAuth(s.handleAdminAuditLogs))
}

// Handler returns the root HTTP handler with global middleware applied.
func (s *Server) Handler() http.Handler {
	var h http.Handler = s.mux
	h = s.cors(h)
	h = s.securityHeaders(h)
	h = s.recoverer(h)
	h = s.logging(h)
	return h
}

// CloseStreams terminates active SSE connections so graceful shutdown can finish.
func (s *Server) CloseStreams() {
	s.hub.close()
}

// RunCleanup periodically removes expired sessions and releases reservations.
func (s *Server) RunCleanup(ctx context.Context) {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()
	s.cleanupOnce(ctx)
	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			s.cleanupOnce(ctx)
		}
	}
}

func (s *Server) cleanupOnce(ctx context.Context) {
	now := s.now().UTC()
	if _, err := s.db.ExecContext(ctx, "DELETE FROM admin_sessions WHERE expires_at <= ?", now); err != nil && ctx.Err() == nil {
		s.log.Error("cleanup admin sessions", "error", err)
	}
	if _, err := s.db.ExecContext(ctx, "DELETE FROM ballot_sessions WHERE expires_at <= ?", now); err != nil && ctx.Err() == nil {
		s.log.Error("cleanup ballot sessions", "error", err)
	}
	if _, err := s.db.ExecContext(ctx, "UPDATE tokens SET status = 'unused', reserved_until = NULL WHERE status = 'in_use' AND reserved_until <= ?", now); err != nil && ctx.Err() == nil {
		s.log.Error("cleanup token reservations", "error", err)
	}
}
