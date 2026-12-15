# OSIS Voting — Frontend

Next.js frontend untuk alur voting siswa (input token, panduan, daftar/detail paslon, voting, dan layar status). Semua data diambil dari backend Go melalui proxy same-origin Next.js.

## Menjalankan

1. Jalankan backend di `http://127.0.0.1:8080` (lihat [`../backend/README.md`](../backend/README.md)).
2. Install dependency dan jalankan dev server:

```bash
npm ci
npm run dev
```

Buka `http://localhost:3000` (atau port lain yang dipilih Next.js jika 3000 terpakai).

## Konfigurasi API

`next.config.ts` me-rewrite request same-origin berikut ke backend:

- `/api/:path*` → `${BACKEND_URL}/api/:path*`
- `/uploads/:path*` → `${BACKEND_URL}/uploads/:path*`

`BACKEND_URL` default `http://127.0.0.1:8080`. Karena browser hanya bicara dengan origin frontend, cookie `HttpOnly` (`ballot_session`, Path `/api/ballot`) dan CSRF (`X-CSRF-Token`) bekerja tanpa perlu CORS tambahan. Untuk mengarah ke backend lain, set environment variable `BACKEND_URL` sebelum `npm run dev`/`npm run build`.

## Alur yang terintegrasi

- `POST /api/ballot/session` — redeem token 6 karakter (case-insensitive); `token_used` diarahkan ke `/status/already-voted`.
- `GET /api/ballot/paslon` — daftar paslon untuk `/home`, `/detail/[id]`, dan `/voting`; `already_voted` diarahkan ke `/status/already-voted`, sesi kosong/kedaluwarsa dikembalikan ke `/`.
- `GET /api/ballot/session` — mengambil CSRF token sebelum vote dan timestamp `voted_at` untuk layar sukses.
- `POST /api/ballot/vote` — mengirim suara dengan header `X-CSRF-Token`; sukses/`already_voted` menuju `/status/success`, kegagalan server menuju `/status/failed`.
