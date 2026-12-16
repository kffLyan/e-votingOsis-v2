package server

import (
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"unicode/utf8"

	"github.com/kffLyan/e-votingOsis-v2/backend/internal/config"
)

func newTestServer(t *testing.T) *Server {
	t.Helper()
	cfg := config.Config{
		Env:            "development",
		AllowedOrigins: []string{"http://localhost:3000"},
		TokenPepper:    []byte("01234567890123456789012345678901"),
	}
	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	s, err := New(cfg, nil, logger)
	if err != nil {
		t.Fatal(err)
	}
	return s
}

func TestCORSAndSecurityHeaders(t *testing.T) {
	s := newTestServer(t)
	handler := s.Handler()

	req := httptest.NewRequest(http.MethodOptions, "/api/admin/auth/login", nil)
	req.Header.Set("Origin", "http://localhost:3000")
	req.Header.Set("Access-Control-Request-Method", "POST")
	rec := httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusNoContent {
		t.Fatalf("allowed preflight status = %d", rec.Code)
	}
	if got := rec.Header().Get("Access-Control-Allow-Origin"); got != "http://localhost:3000" {
		t.Fatalf("allow origin = %q", got)
	}
	if got := rec.Header().Get("Access-Control-Allow-Credentials"); got != "true" {
		t.Fatalf("allow credentials = %q", got)
	}

	req = httptest.NewRequest(http.MethodOptions, "/api/admin/auth/login", nil)
	req.Header.Set("Origin", "http://evil.example")
	req.Header.Set("Access-Control-Request-Method", "POST")
	rec = httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Code != http.StatusForbidden {
		t.Fatalf("denied preflight status = %d", rec.Code)
	}

	req = httptest.NewRequest(http.MethodGet, "/api/does-not-exist", nil)
	rec = httptest.NewRecorder()
	handler.ServeHTTP(rec, req)
	if rec.Header().Get("X-Content-Type-Options") != "nosniff" {
		t.Fatal("missing nosniff header")
	}
	if rec.Header().Get("X-Frame-Options") != "DENY" {
		t.Fatal("missing frame deny header")
	}
	if rec.Header().Get("Cache-Control") != "no-store" {
		t.Fatalf("API cache-control = %q", rec.Header().Get("Cache-Control"))
	}
	if rec.Header().Get("X-Request-ID") == "" {
		t.Fatal("missing request id header")
	}
}

func TestTruncateKeepsValidUTF8(t *testing.T) {
	s := "Panitia-Ünïcode-测试"
	for max := 0; max <= len(s); max++ {
		got := truncate(s, max)
		if len(got) > max {
			t.Fatalf("truncate(%d) returned %d bytes", max, len(got))
		}
		if !utf8.ValidString(got) {
			t.Fatalf("truncate(%d) returned invalid UTF-8: %q", max, got)
		}
	}
}

func TestClientIPRightmostXForwardedFor(t *testing.T) {
	s := newTestServer(t)
	s.cfg.TrustProxy = true

	req := httptest.NewRequest(http.MethodGet, "/healthz", nil)
	req.RemoteAddr = "127.0.0.1:41234"
	req.Header.Set("X-Forwarded-For", "198.51.100.99, 203.0.113.42")
	if got := s.clientIP(req); got != "203.0.113.42" {
		t.Fatalf("clientIP = %q, want 203.0.113.42", got)
	}

	s.cfg.TrustProxy = false
	if got := s.clientIP(req); got != "127.0.0.1" {
		t.Fatalf("untrusted proxy clientIP = %q, want 127.0.0.1", got)
	}
}
