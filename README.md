# OSIS Voting — Backend API

Backend untuk sistem pemilihan Ketua OSIS digital (SMK Budi Bakti Ciwidey).
Dibangun dengan **Golang native** (`net/http`, `database/sql`, `html/template` tidak dipakai karena frontend berupa SPA Next.js) dan **MySQL 8**.

Branch ini adalah branch `backend` (orphan branch, terpisah dari branch `frontend` yang berisi aplikasi Next.js). Kontrak API untuk tim frontend ada di [`docs/API.md`](docs/API.md), sedangkan keputusan keamanan dan checklist produksi ada di [`docs/SECURITY.md`](docs/SECURITY.md).

## Fitur

- **Admin/Panitia**
  - Login panel admin dengan session cookie, CSRF protection, Argon2id, rate limit, lockout, audit log.
  - Master data paslon (CRUD + upload foto JPG/PNG).
  - Generate batch token sekali pakai (plaintext hanya dikembalikan sekali untuk dicetak), daftar batch beserta statistik, dan revoke batch.
  - Buka/tutup pemilihan (`draft` → `open` → `closed`).
  - Dashboard analitik live: total suara, perolehan per paslon, persentase, statistik token.
  - **SSE** (`GET /api/admin/events`) untuk update realtime tanpa refresh, dengan fallback polling ke `GET /api/admin/dashboard`.
  - Audit log aktivitas admin.
- **Siswa**
  - Redeem token 6 karakter sekali pakai menjadi ballot session (cookie HttpOnly).
  - Melihat daftar dan detail paslon (foto, visi, misi, program kerja, tagline).
  - Voting satu suara secara atomik; token langsung hangus dan tidak bisa dipakai lagi.
  - Setelah voting, akses ke halaman paslon/vote ditolak di server (`already_voted`).

## Stack & dependensi

- Go 1.26+ (memanfaatkan routing pattern `net/http` Go 1.22+ dan `http.ResponseController`)
- MySQL 8.4 (Docker Compose disediakan untuk development)
- Dependensi Go hanya dua:
  - `github.com/go-sql-driver/mysql`
  - `golang.org/x/crypto` (Argon2id)
- Semua fitur lain memakai standard library: session, CSRF, rate limiter, SSE, HMAC token, upload validation, migration runner.

## Struktur proyek

```
.
├── cmd/api/main.go                 # Entrypoint: serve, admin create, admin reset-password
├── internal/
│   ├── config/config.go            # Load & validasi environment
│   ├── database/                   # Koneksi MySQL + migration runner (embed SQL)
│   │   └── migrations/0001_init.sql
│   ├── security/                   # Argon2id, token generator/HMAC, rate limiter + unit test
│   └── server/                     # Router, middleware, handler per fitur + unit test
├── docs/
│   ├── API.md                      # Kontrak API untuk tim frontend
│   └── SECURITY.md                 # Kontrol keamanan, residual risk, checklist produksi
├── docker-compose.yml              # MySQL 8.4 untuk development
├── Makefile
└── .env.example
```

## Quick start (development)

Prasyarat: Go 1.26+, Docker (untuk MySQL lokal).

```bash
# 1. Siapkan environment
cp .env.example .env
# Isi DB_PASSWORD, DB_ROOT_PASSWORD, dan TOKEN_PEPPER.
# Buat secret acak:
#   openssl rand -hex 24        -> password DB
#   openssl rand -base64 48     -> TOKEN_PEPPER (minimal 32 karakter)

# 2. Jalankan MySQL
make db-up

# 3. Buat akun admin (password dibaca dari ADMIN_PASSWORD, tidak masuk shell history file)
ADMIN_PASSWORD='Panitia-OSIS-2026!' make admin-create USERNAME=panitia

# 4. Jalankan API (otomatis menjalankan migration)
make run
```

Cek kesehatan API:

```bash
curl http://localhost:8080/healthz
# {"status":"ok"}
```

Perintah lain:

```bash
make test                  # go test ./...
make build                 # build ke bin/api
make db-down               # hentikan MySQL
ADMIN_PASSWORD='...' make admin-reset-password USERNAME=panitia
```

Detail aturan password admin: minimal 12 karakter, minimal 3 dari 4 kelas karakter (huruf besar, huruf kecil, angka, simbol), tidak sama dengan username. Reset password otomatis mencabut semua session admin yang aktif.

## Konfigurasi environment

Lihat `.env.example` untuk daftar lengkap. Ringkasan:

| Variabel | Default | Keterangan |
|---|---|---|
| `APP_ENV` | `development` | `development` atau `production` |
| `APP_ADDR` | `:8080` | Alamat listen API |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | — | Koneksi MySQL |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:3000` | Origin frontend yang diizinkan membawa cookie (pisahkan dengan koma) |
| `COOKIE_SECURE` | `false` (dev), `true` (production) | Wajib `true` di belakang HTTPS |
| `TRUST_PROXY` | `false` | Set `true` hanya jika berada di belakang reverse proxy tepercaya yang men-set `X-Real-IP`/`X-Forwarded-For` |
| `TOKEN_PEPPER` | wajib | Secret HMAC-SHA256 untuk hash token, minimal 32 karakter |
| `ADMIN_SESSION_TTL` | `8h` | Umur session admin (5m–24h) |
| `BALLOT_SESSION_TTL` | `15m` | Reservasi token/session voting siswa (2m–2h) |
| `UPLOAD_DIR` | `./storage/uploads` | Direktori foto paslon |

> **Penting:** `TOKEN_PEPPER` tidak boleh diubah setelah token dibagikan karena akan membuat semua token lama tidak valid. Jangan commit `.env`.

## Alur singkat

1. Admin membuat paslon lewat API (`POST /api/admin/paslon` + upload foto).
2. Admin generate token (`POST /api/admin/tokens/generate`), lalu frontend mencetak daftar `tokens` yang dikembalikan (plaintext hanya muncul sekali di respons ini).
3. Admin membuka pemilihan (`POST /api/admin/election/open`).
4. Siswa redeem token (`POST /api/ballot/session`) → mendapat cookie `ballot_session` + `csrf_token`.
5. Siswa melihat paslon (`GET /api/ballot/paslon`), lalu vote (`POST /api/ballot/vote` dengan header `X-CSRF-Token`).
6. Vote tersimpan anonim, token berubah menjadi `used`, dan dashboard admin menerima update lewat SSE.
7. Admin menutup pemilihan (`POST /api/admin/election/close`).

Lihat [`docs/API.md`](docs/API.md) untuk detail request/response dan pemetaan error ke UI.
