package server

import (
	"bytes"
	"context"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"image"
	_ "image/jpeg"
	_ "image/png"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/go-sql-driver/mysql"

	"github.com/kffLyan/e-votingOsis-v2/backend/internal/security"
)

const (
	maxPhotoBytes   = 2 << 20
	maxPhotoDim     = 4096
	paslonColumns   = `id, nomor_urut, nama_ketua, nama_wakil, ketua_kelas, wakil_kelas, tagline, visi, misi, program_kerja, foto_path, status_publikasi, created_at, updated_at`
	uploadURLPrefix = "/uploads/"
)

var (
	errPaslonLocked  = errors.New("paslon locked")
	uploadFilenameRe = regexp.MustCompile(`^paslon-[0-9]+-[a-f0-9]{16}\.(jpg|png)$`)
)

type programItem struct {
	Title  string   `json:"title"`
	Points []string `json:"points"`
}

type paslonInput struct {
	NomorUrut       int           `json:"nomor_urut"`
	NamaKetua       string        `json:"nama_ketua"`
	NamaWakil       string        `json:"nama_wakil"`
	KetuaKelas      *string       `json:"ketua_kelas"`
	WakilKelas      *string       `json:"wakil_kelas"`
	StatusPublikasi *string       `json:"status_publikasi"`
	Tagline         string        `json:"tagline"`
	Visi            string        `json:"visi"`
	Misi            []string      `json:"misi"`
	ProgramKerja    []programItem `json:"program_kerja"`
}

type paslonResponse struct {
	ID              uint64        `json:"id"`
	NomorUrut       uint8         `json:"nomor_urut"`
	NamaKetua       string        `json:"nama_ketua"`
	NamaWakil       string        `json:"nama_wakil"`
	KetuaKelas      string        `json:"ketua_kelas"`
	WakilKelas      string        `json:"wakil_kelas"`
	Tagline         string        `json:"tagline"`
	Visi            string        `json:"visi"`
	Misi            []string      `json:"misi"`
	ProgramKerja    []programItem `json:"program_kerja"`
	FotoURL         string        `json:"foto_url"`
	StatusPublikasi string        `json:"status_publikasi"`
	Kelengkapan     string        `json:"kelengkapan"`
	CreatedAt       time.Time     `json:"created_at"`
	UpdatedAt       time.Time     `json:"updated_at"`
}

type rowScanner interface {
	Scan(dest ...any) error
}

func paslonKelengkapan(visi string, misi []string, fotoPath, ketuaKelas, wakilKelas string) string {
	if strings.TrimSpace(visi) != "" && len(misi) > 0 && fotoPath != "" && ketuaKelas != "" && wakilKelas != "" {
		return "Lengkap"
	}
	return "Belum Lengkap"
}

func scanPaslon(sc rowScanner) (paslonResponse, error) {
	var (
		p          paslonResponse
		misiRaw    []byte
		programRaw []byte
		fotoPath   string
	)
	if err := sc.Scan(&p.ID, &p.NomorUrut, &p.NamaKetua, &p.NamaWakil, &p.KetuaKelas, &p.WakilKelas,
		&p.Tagline, &p.Visi, &misiRaw, &programRaw, &fotoPath, &p.StatusPublikasi, &p.CreatedAt, &p.UpdatedAt); err != nil {
		return p, err
	}
	if err := json.Unmarshal(misiRaw, &p.Misi); err != nil {
		return p, fmt.Errorf("decode misi: %w", err)
	}
	if err := json.Unmarshal(programRaw, &p.ProgramKerja); err != nil {
		return p, fmt.Errorf("decode program_kerja: %w", err)
	}
	if p.Misi == nil {
		p.Misi = []string{}
	}
	if p.ProgramKerja == nil {
		p.ProgramKerja = []programItem{}
	}
	if fotoPath != "" {
		p.FotoURL = uploadURLPrefix + fotoPath
	}
	p.Kelengkapan = paslonKelengkapan(p.Visi, p.Misi, fotoPath, p.KetuaKelas, p.WakilKelas)
	return p, nil
}

func (s *Server) listPaslon(ctx context.Context) ([]paslonResponse, error) {
	return s.queryPaslonList(ctx, `SELECT `+paslonColumns+` FROM paslon ORDER BY nomor_urut ASC, id ASC`)
}

func (s *Server) listPublishedPaslon(ctx context.Context) ([]paslonResponse, error) {
	return s.queryPaslonList(ctx, `SELECT `+paslonColumns+` FROM paslon WHERE status_publikasi = 'published' ORDER BY nomor_urut ASC, id ASC`)
}

func (s *Server) queryPaslonList(ctx context.Context, query string) ([]paslonResponse, error) {
	rows, err := s.db.QueryContext(ctx, query)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	list := make([]paslonResponse, 0)
	for rows.Next() {
		p, err := scanPaslon(rows)
		if err != nil {
			return nil, err
		}
		list = append(list, p)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	return list, nil
}

func (s *Server) getPaslon(ctx context.Context, id uint64) (paslonResponse, error) {
	return scanPaslon(s.db.QueryRowContext(ctx, `SELECT `+paslonColumns+` FROM paslon WHERE id = ?`, id))
}

func (s *Server) getPublishedPaslon(ctx context.Context, id uint64) (paslonResponse, error) {
	return scanPaslon(s.db.QueryRowContext(ctx,
		`SELECT `+paslonColumns+` FROM paslon WHERE id = ? AND status_publikasi = 'published'`, id))
}

func (in *paslonInput) normalizeAndValidate() error {
	in.NamaKetua = strings.TrimSpace(in.NamaKetua)
	in.NamaWakil = strings.TrimSpace(in.NamaWakil)
	in.Tagline = strings.TrimSpace(in.Tagline)
	in.Visi = strings.TrimSpace(in.Visi)

	if in.KetuaKelas != nil {
		v := strings.TrimSpace(*in.KetuaKelas)
		if utf8.RuneCountInString(v) > 128 {
			return errors.New("Kelas ketua maksimal 128 karakter.")
		}
		in.KetuaKelas = &v
	}
	if in.WakilKelas != nil {
		v := strings.TrimSpace(*in.WakilKelas)
		if utf8.RuneCountInString(v) > 128 {
			return errors.New("Kelas wakil maksimal 128 karakter.")
		}
		in.WakilKelas = &v
	}
	if in.StatusPublikasi == nil || strings.TrimSpace(*in.StatusPublikasi) == "" {
		def := "published"
		in.StatusPublikasi = &def
	} else {
		v := strings.ToLower(strings.TrimSpace(*in.StatusPublikasi))
		if v != "published" && v != "draft" {
			return errors.New("Status publikasi harus 'published' atau 'draft'.")
		}
		in.StatusPublikasi = &v
	}

	if in.NomorUrut < 1 || in.NomorUrut > 99 {
		return errors.New("Nomor urut paslon harus antara 1 dan 99.")
	}
	if n := utf8.RuneCountInString(in.NamaKetua); n < 1 || n > 128 {
		return errors.New("Nama ketua wajib diisi (maksimal 128 karakter).")
	}
	if n := utf8.RuneCountInString(in.NamaWakil); n < 1 || n > 128 {
		return errors.New("Nama wakil wajib diisi (maksimal 128 karakter).")
	}
	if utf8.RuneCountInString(in.Tagline) > 255 {
		return errors.New("Tagline maksimal 255 karakter.")
	}
	if n := utf8.RuneCountInString(in.Visi); n < 1 || n > 5000 {
		return errors.New("Visi wajib diisi (maksimal 5000 karakter).")
	}
	if len(in.Misi) < 1 || len(in.Misi) > 20 {
		return errors.New("Misi wajib berisi 1 sampai 20 poin.")
	}
	for i, item := range in.Misi {
		item = strings.TrimSpace(item)
		if n := utf8.RuneCountInString(item); n < 1 || n > 500 {
			return fmt.Errorf("Poin misi ke-%d tidak valid (1 sampai 500 karakter).", i+1)
		}
		in.Misi[i] = item
	}
	if len(in.ProgramKerja) > 20 {
		return errors.New("Program kerja maksimal 20 item.")
	}
	for i := range in.ProgramKerja {
		item := &in.ProgramKerja[i]
		item.Title = strings.TrimSpace(item.Title)
		if n := utf8.RuneCountInString(item.Title); n < 1 || n > 200 {
			return fmt.Errorf("Judul program kerja ke-%d tidak valid (1 sampai 200 karakter).", i+1)
		}
		if len(item.Points) > 30 {
			return fmt.Errorf("Program kerja ke-%d maksimal 30 poin.", i+1)
		}
		if item.Points == nil {
			item.Points = []string{}
		}
		for j, point := range item.Points {
			point = strings.TrimSpace(point)
			if n := utf8.RuneCountInString(point); n < 1 || n > 500 {
				return fmt.Errorf("Poin program kerja ke-%d.%d tidak valid (1 sampai 500 karakter).", i+1, j+1)
			}
			item.Points[j] = point
		}
	}
	if in.ProgramKerja == nil {
		in.ProgramKerja = []programItem{}
	}
	return nil
}

func (in paslonInput) misiJSON() ([]byte, error) {
	return json.Marshal(in.Misi)
}

func (in paslonInput) programJSON() ([]byte, error) {
	return json.Marshal(in.ProgramKerja)
}

func (in paslonInput) ketuaKelas() string {
	if in.KetuaKelas == nil {
		return ""
	}
	return *in.KetuaKelas
}

func (in paslonInput) wakilKelas() string {
	if in.WakilKelas == nil {
		return ""
	}
	return *in.WakilKelas
}

func (in paslonInput) statusPublikasi() string {
	if in.StatusPublikasi == nil || *in.StatusPublikasi == "" {
		return "published"
	}
	return *in.StatusPublikasi
}

func paslonFromInput(id uint64, in paslonInput, fotoPath string, created, updated time.Time) paslonResponse {
	resp := paslonResponse{
		ID:              id,
		NomorUrut:       uint8(in.NomorUrut),
		NamaKetua:       in.NamaKetua,
		NamaWakil:       in.NamaWakil,
		KetuaKelas:      in.ketuaKelas(),
		WakilKelas:      in.wakilKelas(),
		Tagline:         in.Tagline,
		Visi:            in.Visi,
		Misi:            in.Misi,
		ProgramKerja:    in.ProgramKerja,
		StatusPublikasi: in.statusPublikasi(),
		CreatedAt:       created,
		UpdatedAt:       updated,
	}
	if fotoPath != "" {
		resp.FotoURL = uploadURLPrefix + fotoPath
	}
	if resp.Misi == nil {
		resp.Misi = []string{}
	}
	if resp.ProgramKerja == nil {
		resp.ProgramKerja = []programItem{}
	}
	resp.Kelengkapan = paslonKelengkapan(resp.Visi, resp.Misi, fotoPath, resp.KetuaKelas, resp.WakilKelas)
	return resp
}

// lockMutablePaslonTx locks the singleton election row and rejects changes
// once voting is closed or any vote exists. Vote transactions lock the same
// row first, so a paslon edit cannot race with the first incoming vote.
func lockMutablePaslonTx(ctx context.Context, tx *sql.Tx) error {
	var status string
	if err := tx.QueryRowContext(ctx, `SELECT status FROM election_settings WHERE id = 1 FOR UPDATE`).Scan(&status); err != nil {
		return err
	}
	if status == "closed" {
		return errPaslonLocked
	}
	var votes int
	if err := tx.QueryRowContext(ctx, `SELECT COUNT(*) FROM votes`).Scan(&votes); err != nil {
		return err
	}
	if votes > 0 {
		return errPaslonLocked
	}
	return nil
}

func isDuplicateKey(err error) bool {
	var mysqlErr *mysql.MySQLError
	return errors.As(err, &mysqlErr) && mysqlErr.Number == 1062
}

func (s *Server) handleAdminListPaslon(w http.ResponseWriter, r *http.Request) {
	list, err := s.listPaslon(r.Context())
	if err != nil {
		s.logError("list paslon", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"paslon": list})
}

func (s *Server) handleAdminCreatePaslon(w http.ResponseWriter, r *http.Request) {
	var in paslonInput
	if err := decodeJSON(w, r, &in); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_request", "Format request tidak valid.")
		return
	}
	if err := in.normalizeAndValidate(); err != nil {
		writeError(w, http.StatusUnprocessableEntity, "validation_error", err.Error())
		return
	}
	misiJSON, err := in.misiJSON()
	if err != nil {
		writeInternalError(w)
		return
	}
	programJSON, err := in.programJSON()
	if err != nil {
		writeInternalError(w)
		return
	}

	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin create paslon", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	if err := lockMutablePaslonTx(ctx, tx); err != nil {
		if errors.Is(err, errPaslonLocked) {
			writeError(w, http.StatusConflict, "paslon_locked", "Data paslon tidak dapat diubah setelah ada suara yang masuk atau pemilihan ditutup.")
			return
		}
		s.logError("lock mutable paslon", err)
		writeInternalError(w)
		return
	}

	now := s.now().UTC()
	res, err := tx.ExecContext(ctx,
		`INSERT INTO paslon (nomor_urut, nama_ketua, nama_wakil, ketua_kelas, wakil_kelas, tagline, visi, misi, program_kerja, foto_path, status_publikasi, created_at, updated_at)
		 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '', ?, ?, ?)`,
		in.NomorUrut, in.NamaKetua, in.NamaWakil, in.ketuaKelas(), in.wakilKelas(), in.Tagline, in.Visi,
		string(misiJSON), string(programJSON), in.statusPublikasi(), now, now,
	)
	if isDuplicateKey(err) {
		writeError(w, http.StatusConflict, "nomor_taken", "Nomor urut paslon sudah digunakan.")
		return
	}
	if err != nil {
		s.logError("insert paslon", err)
		writeInternalError(w)
		return
	}
	id, err := res.LastInsertId()
	if err != nil {
		s.logError("paslon last insert id", err)
		writeInternalError(w)
		return
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit create paslon", err)
		writeInternalError(w)
		return
	}

	admin := adminFrom(r)
	s.auditAdmin(ctx, admin.ID, "paslon_created", map[string]any{"paslon_id": id, "nomor_urut": in.NomorUrut}, s.clientIP(r))
	s.publishDashboard()

	writeJSON(w, http.StatusCreated, map[string]any{
		"paslon": paslonFromInput(uint64(id), in, "", now, now),
	})
}

func (s *Server) handleAdminUpdatePaslon(w http.ResponseWriter, r *http.Request) {
	id, ok := parsePathID(r)
	if !ok {
		writeError(w, http.StatusNotFound, "not_found", "Paslon tidak ditemukan.")
		return
	}
	var in paslonInput
	if err := decodeJSON(w, r, &in); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_request", "Format request tidak valid.")
		return
	}
	if err := in.normalizeAndValidate(); err != nil {
		writeError(w, http.StatusUnprocessableEntity, "validation_error", err.Error())
		return
	}
	misiJSON, err := in.misiJSON()
	if err != nil {
		writeInternalError(w)
		return
	}
	programJSON, err := in.programJSON()
	if err != nil {
		writeInternalError(w)
		return
	}

	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin update paslon", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	if err := lockMutablePaslonTx(ctx, tx); err != nil {
		if errors.Is(err, errPaslonLocked) {
			writeError(w, http.StatusConflict, "paslon_locked", "Data paslon tidak dapat diubah setelah ada suara yang masuk atau pemilihan ditutup.")
			return
		}
		s.logError("lock mutable paslon", err)
		writeInternalError(w)
		return
	}

	var (
		createdAt time.Time
		fotoPath  string
	)
	err = tx.QueryRowContext(ctx, `SELECT created_at, foto_path FROM paslon WHERE id = ? FOR UPDATE`, id).Scan(&createdAt, &fotoPath)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "not_found", "Paslon tidak ditemukan.")
		return
	}
	if err != nil {
		s.logError("load paslon for update", err)
		writeInternalError(w)
		return
	}
	now := s.now().UTC()
	_, err = tx.ExecContext(ctx,
		`UPDATE paslon
		 SET nomor_urut = ?, nama_ketua = ?, nama_wakil = ?, ketua_kelas = ?, wakil_kelas = ?, tagline = ?, visi = ?, misi = ?, program_kerja = ?, status_publikasi = ?, updated_at = ?
		 WHERE id = ?`,
		in.NomorUrut, in.NamaKetua, in.NamaWakil, in.ketuaKelas(), in.wakilKelas(), in.Tagline, in.Visi,
		string(misiJSON), string(programJSON), in.statusPublikasi(), now, id,
	)
	if isDuplicateKey(err) {
		writeError(w, http.StatusConflict, "nomor_taken", "Nomor urut paslon sudah digunakan.")
		return
	}
	if err != nil {
		s.logError("update paslon", err)
		writeInternalError(w)
		return
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit update paslon", err)
		writeInternalError(w)
		return
	}

	admin := adminFrom(r)
	s.auditAdmin(ctx, admin.ID, "paslon_updated", map[string]any{"paslon_id": id, "nomor_urut": in.NomorUrut}, s.clientIP(r))
	s.publishDashboard()

	writeJSON(w, http.StatusOK, map[string]any{
		"paslon": paslonFromInput(id, in, fotoPath, createdAt, now),
	})
}

func (s *Server) handleAdminSetPaslonStatus(w http.ResponseWriter, r *http.Request) {
	id, ok := parsePathID(r)
	if !ok {
		writeError(w, http.StatusNotFound, "not_found", "Paslon tidak ditemukan.")
		return
	}
	var req struct {
		StatusPublikasi string `json:"status_publikasi"`
	}
	if err := decodeJSON(w, r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_request", "Format request tidak valid.")
		return
	}
	status := strings.ToLower(strings.TrimSpace(req.StatusPublikasi))
	if status != "published" && status != "draft" {
		writeError(w, http.StatusUnprocessableEntity, "validation_error", "Status publikasi harus 'published' atau 'draft'.")
		return
	}
	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin set paslon status", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	if err := lockMutablePaslonTx(ctx, tx); err != nil {
		if errors.Is(err, errPaslonLocked) {
			writeError(w, http.StatusConflict, "paslon_locked", "Data paslon tidak dapat diubah setelah ada suara yang masuk atau pemilihan ditutup.")
			return
		}
		s.logError("lock mutable paslon for status", err)
		writeInternalError(w)
		return
	}

	var electionStatus string
	if err := tx.QueryRowContext(ctx, `SELECT status FROM election_settings WHERE id = 1`).Scan(&electionStatus); err != nil {
		s.logError("read election status for paslon status", err)
		writeInternalError(w)
		return
	}
	var currentStatus string
	err = tx.QueryRowContext(ctx, `SELECT status_publikasi FROM paslon WHERE id = ? FOR UPDATE`, id).Scan(&currentStatus)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "not_found", "Paslon tidak ditemukan.")
		return
	}
	if err != nil {
		s.logError("check paslon exists for status", err)
		writeInternalError(w)
		return
	}
	if electionStatus == "open" && status == "draft" {
		var otherPublished int
		if err := tx.QueryRowContext(ctx,
			`SELECT COUNT(*) FROM paslon WHERE status_publikasi = 'published' AND id <> ?`, id,
		).Scan(&otherPublished); err != nil {
			s.logError("count remaining published paslon", err)
			writeInternalError(w)
			return
		}
		if otherPublished == 0 {
			writeError(w, http.StatusUnprocessableEntity, "no_published_paslon", "Minimal satu paslon berstatus published harus tetap ada selama pemilihan berlangsung.")
			return
		}
	}

	now := s.now().UTC()
	if _, err := tx.ExecContext(ctx,
		`UPDATE paslon SET status_publikasi = ?, updated_at = ? WHERE id = ?`, status, now, id); err != nil {
		s.logError("update paslon status", err)
		writeInternalError(w)
		return
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit paslon status", err)
		writeInternalError(w)
		return
	}
	p, err := s.getPaslon(ctx, id)
	if err != nil {
		s.logError("load paslon after status update", err)
		writeInternalError(w)
		return
	}
	admin := adminFrom(r)
	s.auditAdmin(ctx, admin.ID, "paslon_status_updated", map[string]any{"paslon_id": id, "status_publikasi": status}, s.clientIP(r))
	s.publishDashboard()
	writeJSON(w, http.StatusOK, map[string]any{"paslon": p})
}

func (s *Server) handleAdminDeletePaslon(w http.ResponseWriter, r *http.Request) {
	id, ok := parsePathID(r)
	if !ok {
		writeError(w, http.StatusNotFound, "not_found", "Paslon tidak ditemukan.")
		return
	}
	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin delete paslon", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	if err := lockMutablePaslonTx(ctx, tx); err != nil {
		if errors.Is(err, errPaslonLocked) {
			writeError(w, http.StatusConflict, "paslon_locked", "Data paslon tidak dapat diubah setelah ada suara yang masuk atau pemilihan ditutup.")
			return
		}
		s.logError("lock mutable paslon", err)
		writeInternalError(w)
		return
	}
	var electionStatus string
	if err := tx.QueryRowContext(ctx, `SELECT status FROM election_settings WHERE id = 1`).Scan(&electionStatus); err != nil {
		s.logError("read election status for delete paslon", err)
		writeInternalError(w)
		return
	}
	var fotoPath, statusPublikasi string
	err = tx.QueryRowContext(ctx, `SELECT foto_path, status_publikasi FROM paslon WHERE id = ? FOR UPDATE`, id).Scan(&fotoPath, &statusPublikasi)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "not_found", "Paslon tidak ditemukan.")
		return
	}
	if err != nil {
		s.logError("load paslon for delete", err)
		writeInternalError(w)
		return
	}
	if electionStatus == "open" && statusPublikasi == "published" {
		var otherPublished int
		if err := tx.QueryRowContext(ctx,
			`SELECT COUNT(*) FROM paslon WHERE status_publikasi = 'published' AND id <> ?`, id,
		).Scan(&otherPublished); err != nil {
			s.logError("count remaining published paslon on delete", err)
			writeInternalError(w)
			return
		}
		if otherPublished == 0 {
			writeError(w, http.StatusUnprocessableEntity, "no_published_paslon", "Minimal satu paslon berstatus published harus tetap ada selama pemilihan berlangsung.")
			return
		}
	}
	if _, err := tx.ExecContext(ctx, `DELETE FROM paslon WHERE id = ?`, id); err != nil {
		s.logError("delete paslon", err)
		writeInternalError(w)
		return
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit delete paslon", err)
		writeInternalError(w)
		return
	}

	if fotoPath != "" {
		s.removeUpload(fotoPath)
	}
	admin := adminFrom(r)
	s.auditAdmin(ctx, admin.ID, "paslon_deleted", map[string]any{"paslon_id": id}, s.clientIP(r))
	s.publishDashboard()
	writeJSON(w, http.StatusOK, map[string]any{"deleted": true})
}

func (s *Server) handleAdminUploadPaslonPhoto(w http.ResponseWriter, r *http.Request) {
	id, ok := parsePathID(r)
	if !ok {
		writeError(w, http.StatusNotFound, "not_found", "Paslon tidak ditemukan.")
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, maxPhotoBytes+(1<<20))
	if err := r.ParseMultipartForm(maxPhotoBytes); err != nil {
		writeError(w, http.StatusBadRequest, "invalid_photo", "Ukuran foto maksimal 2 MB atau format request tidak valid.")
		return
	}
	defer r.MultipartForm.RemoveAll()

	file, _, err := r.FormFile("photo")
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid_photo", "Field foto (photo) wajib diisi.")
		return
	}
	defer file.Close()
	data, err := io.ReadAll(io.LimitReader(file, maxPhotoBytes+1))
	if err != nil {
		writeError(w, http.StatusBadRequest, "invalid_photo", "Foto tidak dapat dibaca.")
		return
	}
	if len(data) == 0 || len(data) > maxPhotoBytes {
		writeError(w, http.StatusBadRequest, "invalid_photo", "Ukuran foto maksimal 2 MB.")
		return
	}

	imgCfg, format, err := image.DecodeConfig(bytes.NewReader(data))
	if err != nil {
		writeError(w, http.StatusUnprocessableEntity, "invalid_photo", "File harus berupa gambar JPG atau PNG yang valid.")
		return
	}
	var ext, contentType string
	switch format {
	case "jpeg":
		ext, contentType = ".jpg", "image/jpeg"
	case "png":
		ext, contentType = ".png", "image/png"
	default:
		writeError(w, http.StatusUnprocessableEntity, "invalid_photo", "Format foto harus JPG atau PNG.")
		return
	}
	if imgCfg.Width < 1 || imgCfg.Height < 1 || imgCfg.Width > maxPhotoDim || imgCfg.Height > maxPhotoDim {
		writeError(w, http.StatusUnprocessableEntity, "invalid_photo", "Dimensi foto maksimal 4096x4096 piksel.")
		return
	}
	if detected := http.DetectContentType(data); detected != contentType {
		writeError(w, http.StatusUnprocessableEntity, "invalid_photo", "Isi file tidak sesuai dengan format gambar.")
		return
	}

	randomHex, err := security.RandomHex(8)
	if err != nil {
		s.logError("generate upload filename", err)
		writeInternalError(w)
		return
	}
	filename := fmt.Sprintf("paslon-%d-%s%s", id, randomHex, ext)

	ctx := r.Context()
	tx, err := s.db.BeginTx(ctx, nil)
	if err != nil {
		s.logError("begin upload photo", err)
		writeInternalError(w)
		return
	}
	defer tx.Rollback()

	if err := lockMutablePaslonTx(ctx, tx); err != nil {
		if errors.Is(err, errPaslonLocked) {
			writeError(w, http.StatusConflict, "paslon_locked", "Data paslon tidak dapat diubah setelah ada suara yang masuk atau pemilihan ditutup.")
			return
		}
		s.logError("lock mutable paslon", err)
		writeInternalError(w)
		return
	}
	var oldPath string
	err = tx.QueryRowContext(ctx, `SELECT foto_path FROM paslon WHERE id = ? FOR UPDATE`, id).Scan(&oldPath)
	if errors.Is(err, sql.ErrNoRows) {
		writeError(w, http.StatusNotFound, "not_found", "Paslon tidak ditemukan.")
		return
	}
	if err != nil {
		s.logError("load paslon for photo", err)
		writeInternalError(w)
		return
	}

	if err := s.writeUpload(filename, data); err != nil {
		s.logError("write upload file", err)
		writeInternalError(w)
		return
	}
	cleanupNew := true
	defer func() {
		if cleanupNew {
			s.removeUpload(filename)
		}
	}()

	if _, err := tx.ExecContext(ctx, `UPDATE paslon SET foto_path = ?, updated_at = ? WHERE id = ?`, filename, s.now().UTC(), id); err != nil {
		s.logError("update paslon photo", err)
		writeInternalError(w)
		return
	}
	if err := tx.Commit(); err != nil {
		s.logError("commit paslon photo", err)
		writeInternalError(w)
		return
	}
	cleanupNew = false
	if oldPath != "" && oldPath != filename {
		s.removeUpload(oldPath)
	}

	admin := adminFrom(r)
	s.auditAdmin(ctx, admin.ID, "paslon_photo_updated", map[string]any{"paslon_id": id}, s.clientIP(r))
	s.publishDashboard()
	p, err := s.getPaslon(ctx, id)
	if err != nil {
		s.logError("load paslon after photo update", err)
		writeInternalError(w)
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"paslon": p})
}

func (s *Server) writeUpload(filename string, data []byte) error {
	if !uploadFilenameRe.MatchString(filename) {
		return errors.New("invalid upload filename")
	}
	if err := os.MkdirAll(s.cfg.UploadDir, 0o750); err != nil {
		return err
	}
	path := filepath.Join(s.cfg.UploadDir, filename)
	f, err := os.OpenFile(path, os.O_WRONLY|os.O_CREATE|os.O_EXCL, 0o640)
	if err != nil {
		return err
	}
	if _, err := f.Write(data); err != nil {
		f.Close()
		os.Remove(path)
		return err
	}
	if err := f.Close(); err != nil {
		os.Remove(path)
		return err
	}
	return nil
}

func (s *Server) removeUpload(filename string) {
	if !uploadFilenameRe.MatchString(filename) {
		return
	}
	if err := os.Remove(filepath.Join(s.cfg.UploadDir, filename)); err != nil && !errors.Is(err, os.ErrNotExist) {
		s.log.Warn("remove upload file", "filename", filename, "error", err)
	}
}

func (s *Server) handleUpload(w http.ResponseWriter, r *http.Request) {
	filename := r.PathValue("filename")
	if !uploadFilenameRe.MatchString(filename) {
		writeError(w, http.StatusNotFound, "not_found", "File tidak ditemukan.")
		return
	}
	path := filepath.Join(s.cfg.UploadDir, filename)
	f, err := os.Open(path)
	if err != nil {
		writeError(w, http.StatusNotFound, "not_found", "File tidak ditemukan.")
		return
	}
	defer f.Close()
	st, err := f.Stat()
	if err != nil || !st.Mode().IsRegular() {
		writeError(w, http.StatusNotFound, "not_found", "File tidak ditemukan.")
		return
	}
	if strings.HasSuffix(filename, ".png") {
		w.Header().Set("Content-Type", "image/png")
	} else {
		w.Header().Set("Content-Type", "image/jpeg")
	}
	w.Header().Set("Cache-Control", "public, max-age=3600")
	http.ServeContent(w, r, filename, st.ModTime(), f)
}
