package server

import (
	"encoding/json"
	"io"
	"net/http"
	"sync"
	"time"
)

type sseClient struct {
	ch      chan []byte
	closed  chan struct{}
	session string
}

type sseHub struct {
	mu         sync.Mutex
	clients    map[*sseClient]struct{}
	maxClients int
	done       chan struct{}
	closed     bool
}

func newSSEHub(maxClients int) *sseHub {
	return &sseHub{
		clients:    make(map[*sseClient]struct{}),
		maxClients: maxClients,
		done:       make(chan struct{}),
	}
}

func (h *sseHub) subscribe(sessionHash []byte) (*sseClient, func(), bool) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.closed || len(h.clients) >= h.maxClients {
		return nil, nil, false
	}
	client := &sseClient{
		ch:      make(chan []byte, 1),
		closed:  make(chan struct{}),
		session: string(sessionHash),
	}
	h.clients[client] = struct{}{}
	unsubscribe := func() {
		h.mu.Lock()
		defer h.mu.Unlock()
		delete(h.clients, client)
	}
	return client, unsubscribe, true
}

// disconnectSession closes SSE connections opened by a logged-out admin session.
func (h *sseHub) disconnectSession(sessionHash []byte) {
	key := string(sessionHash)
	h.mu.Lock()
	defer h.mu.Unlock()
	for client := range h.clients {
		if client.session == key {
			close(client.closed)
			delete(h.clients, client)
		}
	}
}

// publish keeps only the newest pending payload per client (coalescing).
func (h *sseHub) publish(data []byte) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.closed {
		return
	}
	for client := range h.clients {
		select {
		case <-client.ch:
		default:
		}
		select {
		case client.ch <- data:
		default:
		}
	}
}

func (h *sseHub) count() int {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.closed {
		return 0
	}
	return len(h.clients)
}

func (h *sseHub) close() {
	h.mu.Lock()
	defer h.mu.Unlock()
	if h.closed {
		return
	}
	h.closed = true
	close(h.done)
}

func writeSSEEvent(w io.Writer, event string, data []byte) error {
	if _, err := io.WriteString(w, "event: "+event+"\ndata: "); err != nil {
		return err
	}
	if _, err := w.Write(data); err != nil {
		return err
	}
	_, err := io.WriteString(w, "\n\n")
	return err
}

func (s *Server) handleAdminEvents(w http.ResponseWriter, r *http.Request) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		writeError(w, http.StatusInternalServerError, "sse_unsupported", "Streaming tidak didukung.")
		return
	}
	rc := http.NewResponseController(w)
	_ = rc.SetWriteDeadline(time.Time{})

	ac := adminFrom(r)
	client, unsubscribe, ok := s.hub.subscribe(ac.SessionHash)
	if !ok {
		writeError(w, http.StatusServiceUnavailable, "sse_unavailable", "Terlalu banyak koneksi dashboard. Coba lagi.")
		return
	}
	defer unsubscribe()

	// Build the initial snapshot after subscribing so no update is missed.
	payload, err := s.buildDashboard(r.Context())
	if err != nil {
		s.logError("build initial dashboard snapshot", err)
		writeInternalError(w)
		return
	}
	initial, err := json.Marshal(payload)
	if err != nil {
		s.log.Error("marshal initial dashboard snapshot", "error", err)
		writeInternalError(w)
		return
	}

	h := w.Header()
	h.Set("Content-Type", "text/event-stream")
	h.Set("Cache-Control", "no-cache, no-transform")
	h.Set("Connection", "keep-alive")
	h.Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)

	if err := writeSSEEvent(w, "dashboard", initial); err != nil {
		return
	}
	flusher.Flush()

	heartbeat := time.NewTicker(15 * time.Second)
	defer heartbeat.Stop()
	for {
		select {
		case <-r.Context().Done():
			return
		case <-s.hub.done:
			return
		case <-client.closed:
			return
		case data := <-client.ch:
			if err := writeSSEEvent(w, "dashboard", data); err != nil {
				return
			}
			flusher.Flush()
		case <-heartbeat.C:
			// Revalidate the admin session so expired/revoked sessions stop streaming.
			var one int
			err := s.db.QueryRowContext(r.Context(),
				`SELECT 1 FROM admin_sessions WHERE token_hash = ? AND expires_at > ?`,
				ac.SessionHash, s.now().UTC(),
			).Scan(&one)
			if err != nil {
				return
			}
			if _, err := io.WriteString(w, ": ping\n\n"); err != nil {
				return
			}
			flusher.Flush()
		}
	}
}
