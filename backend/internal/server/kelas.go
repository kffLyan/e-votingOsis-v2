package server

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"
)

var (
	kelasXIIRe  = regexp.MustCompile(`^(XII|12)(\b|\s|-|_)`)
	kelasXIRe   = regexp.MustCompile(`^(XI|11)(\b|\s|-|_)`)
	kelasXRe    = regexp.MustCompile(`^(X|10)(\b|\s|-|_)`)
	kelasGuruRe = regexp.MustCompile(`(GURU|STAF|STAFF|TENDIK|TU\b|KEPSEK)`)
)

type kelasInput struct {
	Nama string `json:"nama"`
}

type kelasResponse struct {
	ID         uint64    `json:"id"`
	Nama       string    `json:"nama"`
	Tingkat    string    `json:"tingkat"`
	TotalToken int64     `json:"total_token"`
	Unused     int64     `json:"unused"`
	InUse      int64     `json:"in_use"`
	Used       int64     `json:"used"`
	Revoked    int64     `json:"revoked"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
}

type kelasTokenResponse struct {
	ID        uint64     `json:"id"`
	Nomor     int        `json:"nomor"`
	Pin       string     `json:"pin"`
	Status    string     `json:"status"`
	Used      bool       `json:"used"`
	CreatedAt time.Time  `json:"created_at"`
	UsedAt    *time.Time `json:"used_at"`
}

// inferTingkatFromName mirrors the admin form's automatic grade detection.
func inferTingkatFromName(nama string) string {
	upper := strings.ToUpper(strings.TrimSpace(nama))
	switch {
	case kelasXIIRe.MatchString(upper):
		return "XII"
	case kelasXIRe.MatchString(upper):
		return "XI"
	case kelasXRe.MatchString(upper):
		return "X"
	case kelasGuruRe.MatchString(upper):
		return "Guru"
	default:
		return "Guru"
	}
}

func normalizeKelasNama(raw string) (string, error) {
	nama := strings.Join(strings.Fields(raw), " ")
	if nama == "" {
		return "", errors.New("Nama kelas wajib diisi.")
	}
	if utf8.RuneCountInString(nama) > 128 {
		return "", errors.New("Nama kelas maksimal 128 karakter.")
	}
	return nama, nil
}

const kelasAggregateQuery = `SELECT k.id, k.nama, k.tingkat, k.created_at, k.updated_at,
	COUNT(t.id),
	COALESCE(SUM(CASE WHEN t.status = 'unused' THEN 1 ELSE 0 END), 0),
	COALESCE(SUM(CASE WHEN t.status = 'in_use' THEN 1 ELSE 0 END), 0),
	COALESCE(SUM(CASE WHEN t.status = 'used' THEN 1 ELSE 0 END), 0),
	COALESCE(SUM(CASE WHEN t.status = 'revoked' THEN 1 ELSE 0 END), 0)
	FROM kelas k
	LEFT JOIN token_batches b ON b.kelas_id = k.id
	LEFT JOIN tokens t ON t.batch_id = b.id`

func scanKelas(row rowScanner) (kelasResponse, error) {
	var k kelasResponse
	err := row.Scan(&k.ID, &k.Nama, &k.Tingkat, &k.CreatedAt, &k.UpdatedAt,
		&k.TotalToken, &k.Unused, &k.InUse, &k.Used, &k.Revoked)
	return k, err
}

func (s *Server) listKelas(ctx context.Context) ([]kelasResponse, error) {
	rows, err := s.db.QueryContext(ctx,
		kelasAggregateQuery+` GROUP BY k.id, k.nama, k.tingkat, k.created_at, k.updated_at ORDER BY k.nama ASC, k.id ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	list := make([]kelasResponse, 0)
	for rows.Next() {
		k, err := scanKelas(rows)
		if err != nil {
			return nil, err
		}
		list = append(list, k)
	}
	return list, rows.Err()
}

func (s *Server) getKelas(ctx context.Context, id uint64) (kelasResponse, error) {
	return scanKelas(s.db.QueryRowContext(ctx,
		kelasAggregateQuery+` WHERE k.id = ? GROUP BY k.id, k.nama, k.tingkat, k.created_at, k.updated_at`, id))
}

func (s *Server) handleAdminListKelas(w http.ResponseWriter, r *http.Request) {
	list, err := s.listKelas(r.Context())
	if err != nil {
		s.logError("list kelas", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"kelas": list})
}

func (s *Server) handleAdminCreateKelas(w http.ResponseWriter, r *http.Request) {
	var in kelasInput
	if err := decodeJSON(w, r, &in); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_request", "Format request tidak valid.")
		return
	}
	nama, err := normalizeKelasNama(in.Nama)
	if err != nil {
		writeError(w, http.StatusUnprocessableEntity, "validation_error", err.Error())
		return
	}
	tingkat := inferTingkatFromName(nama)
	now := s.now().UTC()
	res, err := s.db.ExecContext(r.Context(),
		`INSERT INTO kelas (nama, tingkat, created_at, updated_at) VALUES (?, ?, ?, ?)`,
		nama, tingkat, now, now,
	)
	if isDuplicateKey(err) {
		writeError(w, http.StatusConflict, "kelas_exists", "Nama kelas sudah terdaftar.")
		return
	}
	if err != nil {
		s.logError("create kelas", err)
		writeInternalError(w)
		return
	}
	id, err := res.LastInsertId()
	if err != nil {
		s.logError("kelas last insert id", err)
		writeInternalError(w)
		return
	}
	admin := adminFrom(r)
	s.auditAdmin(r.Context(), admin.ID, "kelas_created", map[string]any{"kelas_id": id, "nama": nama, "tingkat": tingkat}, s.clientIP(r))
	s.publishDashboard()
	writeJSON(w, http.StatusCreated, map[string]any{
		"kelas": kelasResponse{ID: uint64(id), Nama: nama, Tingkat: tingkat, CreatedAt: now, UpdatedAt: now},
	})
}

func (s *Server) handleAdminUpdateKelas(w http.ResponseWriter, r *http.Request) {
	id, ok := parsePathID(r)
	if !ok {
		writeError(w, http.StatusNotFound, "not_found", "Kelas tidak ditemukan.")
		return
	}
	var in kelasInput
	if err := decodeJSON(w, r, &in); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_request", "Format request tidak valid.")
		return
	}
	nama, err := normalizeKelasNama(in.Nama)
	if err != nil {
		writeError(w, http.StatusUnprocessableEntity, "validation_error", err.Error())
		return
	}
	tingkat := inferTingkatFromName(nama)

	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin update kelas", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	var oldNama string
	err = tx.QueryRowContext(ctx, `SELECT nama FROM kelas WHERE id = ? FOR UPDATE`, id).Scan(&oldNama)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "not_found", "Kelas tidak ditemukan.")
		return
	}
	if err != nil {
		s.logError("load kelas for update", err)
		writeInternalError(w)
		return
	}
	now := s.now().UTC()
	_, err = tx.ExecContext(ctx, `UPDATE kelas SET nama = ?, tingkat = ?, updated_at = ? WHERE id = ?`, nama, tingkat, now, id)
	if isDuplicateKey(err) {
		writeError(w, http.StatusConflict, "kelas_exists", "Nama kelas sudah terdaftar.")
		return
	}
	if err != nil {
		s.logError("update kelas", err)
		writeInternalError(w)
		return
	}
	if oldNama != nama {
		var linkedPaslon int
		if err := tx.QueryRowContext(ctx,
			`SELECT COUNT(*) FROM paslon WHERE ketua_kelas = ? OR wakil_kelas = ?`, oldNama, oldNama,
		).Scan(&linkedPaslon); err != nil {
			s.logError("count linked paslon for kelas update", err)
			writeInternalError(w)
			return
		}
		if linkedPaslon > 0 {
			if err := lockMutablePaslonTx(ctx, tx); err != nil {
				if errors.Is(err, errPaslonLocked) {
					writeError(w, http.StatusConflict, "paslon_locked", "Nama kelas yang terhubung dengan paslon tidak dapat diubah setelah ada suara yang masuk atau pemilihan ditutup.")
					return
				}
				s.logError("lock mutable paslon for kelas update", err)
				writeInternalError(w)
				return
			}
		}
		if _, err := tx.ExecContext(ctx,
			`UPDATE paslon SET ketua_kelas = ?, updated_at = ? WHERE ketua_kelas = ?`, nama, now, oldNama); err != nil {
			s.logError("update paslon ketua kelas name", err)
			writeInternalError(w)
			return
		}
		if _, err := tx.ExecContext(ctx,
			`UPDATE paslon SET wakil_kelas = ?, updated_at = ? WHERE wakil_kelas = ?`, nama, now, oldNama); err != nil {
			s.logError("update paslon wakil kelas name", err)
			writeInternalError(w)
			return
		}
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit update kelas", err)
		writeInternalError(w)
		return
	}

	admin := adminFrom(r)
	s.auditAdmin(ctx, admin.ID, "kelas_updated", map[string]any{
		"kelas_id": id, "old_nama": oldNama, "nama": nama, "tingkat": tingkat,
	}, s.clientIP(r))
	s.publishDashboard()

	k, err := s.getKelas(ctx, id)
	if err != nil {
		s.logError("load kelas after update", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"kelas": k})
}

func (s *Server) handleAdminDeleteKelas(w http.ResponseWriter, r *http.Request) {
	id, ok := parsePathID(r)
	if !ok {
		writeError(w, http.StatusNotFound, "not_found", "Kelas tidak ditemukan.")
		return
	}
	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin delete kelas", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	// Lock order matches ballot/vote flows: election_settings -> ballot_sessions -> tokens.
	var electionStatus string
	if err := tx.QueryRowContext(ctx, `SELECT status FROM election_settings WHERE id = 1 FOR UPDATE`).Scan(&electionStatus); err != nil {
		s.logError("lock election for delete kelas", err)
		writeInternalError(w)
		return
	}

	var nama string
	err = tx.QueryRowContext(ctx, `SELECT nama FROM kelas WHERE id = ? FOR UPDATE`, id).Scan(&nama)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "not_found", "Kelas tidak ditemukan.")
		return
	}
	if err != nil {
		s.logError("load kelas for delete", err)
		writeInternalError(w)
		return
	}

	var linkedPaslon int
	if err := tx.QueryRowContext(ctx,
		`SELECT COUNT(*) FROM paslon WHERE ketua_kelas = ? OR wakil_kelas = ?`, nama, nama,
	).Scan(&linkedPaslon); err != nil {
		s.logError("count linked paslon for kelas delete", err)
		writeInternalError(w)
		return
	}
	if linkedPaslon > 0 {
		if err := lockMutablePaslonTx(ctx, tx); err != nil {
			if errors.Is(err, errPaslonLocked) {
				writeError(w, http.StatusConflict, "paslon_locked", "Kelas yang terhubung dengan paslon tidak dapat dihapus setelah ada suara yang masuk atau pemilihan ditutup.")
				return
			}
			s.logError("lock mutable paslon for kelas delete", err)
			writeInternalError(w)
			return
		}
	}

	var usedTokens, inUseTokens int64
	err = tx.QueryRowContext(ctx,
		`SELECT COALESCE(SUM(CASE WHEN t.status = 'used' THEN 1 ELSE 0 END), 0),
		        COALESCE(SUM(CASE WHEN t.status = 'in_use' THEN 1 ELSE 0 END), 0)
		 FROM token_batches b
		 JOIN tokens t ON t.batch_id = b.id
		 WHERE b.kelas_id = ?
		 FOR UPDATE`, id).Scan(&usedTokens, &inUseTokens)
	if err != nil {
		s.logError("count used tokens for kelas delete", err)
		writeInternalError(w)
		return
	}
	if usedTokens > 0 || inUseTokens > 0 {
		writeError(w, http.StatusConflict, "kelas_has_votes", "Kelas tidak dapat dihapus karena sudah memiliki suara atau sesi voting aktif.")
		return
	}
	if _, err := tx.ExecContext(ctx,
		`DELETE bs FROM ballot_sessions bs
		 JOIN tokens t ON t.id = bs.token_id
		 JOIN token_batches b ON b.id = t.batch_id
		 WHERE b.kelas_id = ?`, id); err != nil {
		s.logError("delete ballot sessions for kelas", err)
		writeInternalError(w)
		return
	}
	res, err := tx.ExecContext(ctx,
		`DELETE t FROM tokens t JOIN token_batches b ON b.id = t.batch_id WHERE b.kelas_id = ?`, id)
	if err != nil {
		s.logError("delete tokens for kelas", err)
		writeInternalError(w)
		return
	}
	deletedTokens, _ := res.RowsAffected()
	if _, err := tx.ExecContext(ctx, `DELETE FROM token_batches WHERE kelas_id = ?`, id); err != nil {
		s.logError("delete token batches for kelas", err)
		writeInternalError(w)
		return
	}
	now := s.now().UTC()
	if _, err := tx.ExecContext(ctx, `UPDATE paslon SET ketua_kelas = '', updated_at = ? WHERE ketua_kelas = ?`, now, nama); err != nil {
		s.logError("clear paslon ketua kelas on kelas delete", err)
		writeInternalError(w)
		return
	}
	if _, err := tx.ExecContext(ctx, `UPDATE paslon SET wakil_kelas = '', updated_at = ? WHERE wakil_kelas = ?`, now, nama); err != nil {
		s.logError("clear paslon wakil kelas on kelas delete", err)
		writeInternalError(w)
		return
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM kelas WHERE id = ?`, id); err != nil {
		s.logError("delete kelas", err)
		writeInternalError(w)
		return
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit delete kelas", err)
		writeInternalError(w)
		return
	}

	admin := adminFrom(r)
	s.auditAdmin(ctx, admin.ID, "kelas_deleted", map[string]any{
		"kelas_id": id, "nama": nama, "deleted_tokens": deletedTokens,
	}, s.clientIP(r))
	s.publishDashboard()
	writeJSON(w, http.StatusOK, map[string]any{"deleted": true})
}

func (s *Server) handleAdminKelasTokens(w http.ResponseWriter, r *http.Request) {
	id, ok := parsePathID(r)
	if !ok {
		writeError(w, http.StatusNotFound, "not_found", "Kelas tidak ditemukan.")
		return
	}
	ctx := r.Context()
	var nama string
	err := s.db.QueryRowContext(ctx, `SELECT nama FROM kelas WHERE id = ?`, id).Scan(&nama)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "not_found", "Kelas tidak ditemukan.")
		return
	}
	if err != nil {
		s.logError("load kelas for tokens", err)
		writeInternalError(w)
		return
	}
	rows, err := s.db.QueryContext(ctx,
		`SELECT t.id, t.status, t.created_at, t.used_at, t.token_ciphertext
		 FROM tokens t
		 JOIN token_batches b ON b.id = t.batch_id
		 WHERE b.kelas_id = ?
		 ORDER BY t.id ASC`, id)
	if err != nil {
		s.logError("list kelas tokens", err)
		writeInternalError(w)
		return
	}
	defer rows.Close()

	tokens := make([]kelasTokenResponse, 0)
	seen := 0
	for rows.Next() {
		var (
			item       kelasTokenResponse
			usedAt     sql.NullTime
			ciphertext []byte
		)
		if err := rows.Scan(&item.ID, &item.Status, &item.CreatedAt, &usedAt, &ciphertext); err != nil {
			s.logError("scan kelas token", err)
			writeInternalError(w)
			return
		}
		seen++
		item.Nomor = seen
		item.Used = item.Status == "used"
		if usedAt.Valid {
			t := usedAt.Time
			item.UsedAt = &t
		}
		if len(ciphertext) > 0 {
			pin, err := decryptStoredToken(s.cfg.TokenPepper, ciphertext)
			if err != nil {
				s.log.Warn("decrypt stored token failed", "token_id", item.ID, "error", err)
			} else {
				item.Pin = pin
			}
		}
		tokens = append(tokens, item)
	}
	if err := rows.Err(); err != nil {
		s.logError("iterate kelas tokens", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"kelas_id":   id,
		"kelas_nama": nama,
		"tokens":     tokens,
	})
}
