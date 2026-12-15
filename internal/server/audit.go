package server

import (
	"context"
	"database/sql"
	"encoding/json"
	"net/http"
	"strconv"
	"time"
)

func (s *Server) writeAudit(ctx context.Context, actorType string, actorID any, action string, metadata map[string]any, ip string) {
	var meta any
	if metadata != nil {
		b, err := json.Marshal(metadata)
		if err == nil {
			meta = string(b)
		}
	}
	if _, err := s.db.ExecContext(ctx,
		`INSERT INTO audit_logs (actor_type, actor_id, action, metadata, ip, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
		actorType, actorID, action, meta, truncate(ip, 45), s.now().UTC(),
	); err != nil {
		s.log.Error("audit log insert failed", "action", action, "error", err)
	}
}

func (s *Server) auditAdmin(ctx context.Context, adminID uint64, action string, metadata map[string]any, ip string) {
	s.writeAudit(ctx, "admin", adminID, action, metadata, ip)
}

func (s *Server) auditSystem(ctx context.Context, action string, metadata map[string]any, ip string) {
	s.writeAudit(ctx, "system", nil, action, metadata, ip)
}

type auditLogEntry struct {
	ID        uint64    `json:"id"`
	ActorType string    `json:"actor_type"`
	ActorID   *uint64   `json:"actor_id"`
	Action    string    `json:"action"`
	Metadata  any       `json:"metadata"`
	IP        string    `json:"ip"`
	CreatedAt time.Time `json:"created_at"`
}

func (s *Server) handleAdminAuditLogs(w http.ResponseWriter, r *http.Request) {
	limit := 50
	if raw := r.URL.Query().Get("limit"); raw != "" {
		if n, err := strconv.Atoi(raw); err == nil && n > 0 {
			limit = min(n, 200)
		}
	}
	rows, err := s.db.QueryContext(r.Context(),
		`SELECT id, actor_type, actor_id, action, metadata, ip, created_at
		 FROM audit_logs ORDER BY id DESC LIMIT ?`, limit)
	if err != nil {
		s.logError("list audit logs", err)
		writeInternalError(w)
		return
	}
	defer rows.Close()

	logs := make([]auditLogEntry, 0)
	for rows.Next() {
		var e auditLogEntry
		var actorID sql.NullInt64
		var meta []byte
		if err := rows.Scan(&e.ID, &e.ActorType, &actorID, &e.Action, &meta, &e.IP, &e.CreatedAt); err != nil {
			s.logError("scan audit log", err)
			writeInternalError(w)
			return
		}
		if actorID.Valid {
			v := uint64(actorID.Int64)
			e.ActorID = &v
		}
		if len(meta) > 0 {
			var parsed any
			if err := json.Unmarshal(meta, &parsed); err == nil {
				e.Metadata = parsed
			} else {
				e.Metadata = string(meta)
			}
		}
		logs = append(logs, e)
	}
	if err := rows.Err(); err != nil {
		s.logError("iterate audit logs", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"logs": logs})
}
