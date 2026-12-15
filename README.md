# OSIS E-Voting

Aplikasi e-voting Ketua OSIS SMK Budi Bakti Ciwidey.

## Struktur repositori

- `backend/` — REST API + SSE (Go standard library + MySQL).
- `frontend/` — Aplikasi web siswa Next.js (App Router).

Semua pengembangan berada di branch `main`.

## Menjalankan (development)

1. **Backend** (butuh Docker untuk MySQL):

   ```bash
   cd backend
   cp .env.example .env # isi secret; lihat backend/README.md
   make db-up
   make run
   ```

   Lihat [`backend/README.md`](backend/README.md) untuk membuat admin, paslon, dan token.

2. **Frontend**:

   ```bash
   cd frontend
   npm ci
   npm run dev
   ```

   Buka `http://localhost:3000` (atau port lain yang dipilih Next.js, mis. `3001`). Next.js me-rewrite `/api/*` dan `/uploads/*` ke `BACKEND_URL` (default `http://127.0.0.1:8080`).

## Dokumentasi

- [`backend/README.md`](backend/README.md) — setup backend dan perintah admin.
- [`backend/docs/API.md`](backend/docs/API.md) — kontrak API dan error code.
- [`backend/docs/SECURITY.md`](backend/docs/SECURITY.md) — model keamanan.
- [`frontend/README.md`](frontend/README.md) — integrasi frontend dengan API.
