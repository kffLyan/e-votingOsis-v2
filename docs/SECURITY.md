# Keamanan Aplikasi — OSIS Voting Backend

Dokumen ini merangkum kontrol keamanan yang sudah diimplementasikan, batasannya, dan checklist sebelum hari-H.

## 1. Model ancaman utama

| Ancaman | Mitigasi |
|---|---|
| Brute force login admin | Argon2id, pesan error generik, rate limit per IP + per username, audit log, session cookie HttpOnly |
| Brute force / penebakan token siswa | Token acak `crypto/rand` 6 karakter dari alfabet 32 karakter, disimpan HMAC-SHA256 dengan pepper, rate limit request + blokir kegagalan per IP, status token ketat |
| Token bocor dari database | DB hanya menyimpan hash HMAC-SHA256; tanpa `TOKEN_PEPPER` hash tidak bisa di-brute force offline secara praktis |
| Token dipakai ulang / double vote | Transaksi DB dengan row lock + conditional update, status token `used`, session ditandai `voted_at`, request kedua ditolak |
| Race condition dua request vote bersamaan | `SELECT ... FOR UPDATE` pada `election_settings`, `ballot_sessions`, `tokens` + `UPDATE tokens ... WHERE status='in_use'` dicek `RowsAffected` |
| SQL injection | 100% query memakai prepared statement/placeholder; tidak ada interpolasi input ke SQL; user DB aplikasi tanpa hak DDL |
| XSS | API hanya JSON; tidak ada HTML yang dirender dari input; frontend React meng-escape teks; header CSP `default-src 'none'` pada API |
| CSRF | Cookie `SameSite=Lax`, header `X-CSRF-Token` wajib untuk semua mutasi ber-session, CORS allowlist dengan credentials |
| Session hijacking / pencurian cookie | Cookie `HttpOnly`, `Secure` di produksi (wajib HTTPS), token session 256-bit, DB hanya menyimpan SHA-256 token, session dapat dicabut, logout menutup SSE |
| Malicious file upload | Validasi isi file (magic bytes + decode config), hanya JPEG/PNG, maks 2 MB, dimensi maks 4096px, nama file acak buatan server, disimpan di luar webroot, disajikan dengan `nosniff` |
| Kebocoran data pilihan siswa | Tabel `votes` tidak menyimpan `token_id`/session; audit log tidak mencatat vote; dashboard hanya agregat |
| DoS ringan / flooding | Timeout HTTP server, batas ukuran body JSON 1 MB, batas upload 3 MB, batas header 1 MB, rate limiter, SSE maks 200 koneksi + payload coalescing, panic recovery |

## 2. Token siswa

- **Format:** 6 karakter dari alfabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (32 karakter, tanpa karakter ambigu `I/O/0/1`). Ruang token = 32⁶ ≈ 1,07 miliar.
- **Pembuatan:** `crypto/rand`, masking `b & 31` (unbiased karena 256 habis dibagi 32), collision ditangani unique index + retry.
- **Penyimpanan:** `HMAC-SHA256(TOKEN_PEPPER, token)` dalam kolom `BINARY(32)` dengan unique index. Plaintext hanya ada sekali di respons `POST /api/admin/tokens/generate`; tidak pernah ditulis ke log, audit, atau database.
- **Normalisasi input:** lowercase diterima, spasi dan tanda hubung diabaikan, lalu diubah ke uppercase. Karakter selain `A-Z0-9` ditolak.
- **Status:** `unused` → `in_use` (reservasi saat redeem) → `used` (setelah vote) atau `revoked` (dicabut admin).
- **Lifecycle:**
  1. Redeem saat pemilihan `open`: token di-reserve selama `BALLOT_SESSION_TTL` (default 15 menit), session ballot baru dibuat. Redeem ulang token yang sama membatalkan session lama.
  2. Vote: dalam satu transaksi, token diubah `in_use` → `used`, suara disimpan anonim, session ditandai `voted_at`.
  3. Jika siswa tidak vote sampai TTL habis: job cleanup (tiap 30 detik) menghapus session dan mengembalikan token `in_use` → `unused`. Handler juga memeriksa expiry secara lazy.
  4. Admin dapat mencabut seluruh token `unused`/`in_use` dalam satu batch kapan saja.
- **Rate limit token:**
  - 120 request/menit/IP untuk `POST /api/ballot/session`.
  - Maksimal 20 kegagalan token per 15 menit/IP; setelah itu IP diblokir sampai window habis (`429` + `Retry-After`).

### Residual risk token 6 karakter

Dengan 30 bit entropi, penebakan online dari satu IP dibatasi ketat, tetapi **botnet terdistribusi dengan banyak IP** secara teoritis masih bisa melakukan enumerasi. Untuk sekolah, risiko ini dimitigasi dengan isolasi jaringan (LAN sekolah / jaringan internal), HTTPS, monitoring audit/log, dan pembatasan akses hanya saat jam voting. Jika kebijakan sekolah mengizinkan token lebih panjang (mis. 8 karakter), ubah `TokenLength` di `internal/security/security.go` dan layout cetak — ruang 8 karakter menjadi 32⁸ ≈ 1,1 triliun.

### Penting tentang `TOKEN_PEPPER`

- Minimal 32 karakter acak (disarankan `openssl rand -base64 48`).
- Simpan hanya di environment/secret manager, jangan di repo.
- **Jangan diubah setelah token dicetak/dibagikan** — semua hash token lama akan tidak cocok. Rotasi pepper hanya boleh bersamaan dengan pencabutan semua batch dan pembuatan token baru sebelum pemilihan dibuka.

## 3. Autentikasi admin

- **Password policy:** minimal 12 karakter (maks 256 byte), minimal 3 dari 4 kelas karakter (huruf besar, huruf kecil, angka, simbol), tidak boleh sama dengan username.
- **Hashing:** Argon2id (`m=64MiB, t=3, p=2`, salt 16 byte acak, key 32 byte), format ter-encode dengan parameter; verifikasi memakai perbandingan constant-time dan batas parameter untuk mencegah hash jahat.
- **Timing equalization:** username tidak dikenal tetap menjalankan verifikasi Argon2id terhadap dummy hash.
- **Username:** dinormalisasi lowercase, 3–32 karakter `[a-z0-9._-]`, dibuat lewat CLI (tidak ada registrasi publik).
- **Session admin:**
  - Token acak 256-bit; DB menyimpan SHA-256-nya.
  - Cookie `admin_session`: `HttpOnly`, `Secure` (production), `SameSite=Lax`, `Path=/api/admin`, masa berlaku default 8 jam.
  - Dihapus saat logout; reset password CLI mencabut semua session admin.
  - SSE memvalidasi ulang session setiap heartbeat dan langsung diputus saat logout.
- **Rate limit login:** 10 percobaan per 15 menit per IP dan per username. Respons gagal selalu `Username atau password salah.` tanpa membedakan username tidak ada vs password salah.
- **CSRF:** semua `POST`/`PUT`/`DELETE` ber-session wajib header `X-CSRF-Token` yang dibandingkan constant-time dengan token session.
- **Audit log:** login sukses/gagal, logout, perubahan paslon, generate/revoke token, buka/tutup pemilihan, pembuatan admin, reset password. Metadata tidak memuat password/token/cookie.

## 4. Voting & anonimitas

- Vote hanya menerima `POST /api/ballot/vote` dengan JSON `{"paslon_id": <id>}` dan header CSRF.
- Transaksi vote mengunci baris dalam urutan konsisten: `election_settings` → `ballot_sessions` → `tokens`.
- Status pemilihan dicek di dalam transaksi (`open`), sehingga vote yang masuk bersamaan dengan penutupan tetap ditolak.
- Update token bersyarat (`WHERE status = 'in_use'`) dan dicek jumlah baris terdampak; tidak mungkin ada dua vote untuk satu token.
- `votes` hanya berisi `id`, `paslon_id`, `created_at`. Tidak ada relasi ke token/session, sehingga panitia tidak bisa mengetahui pilihan seorang siswa dari database aplikasi.
- Audit log tidak mencatat event vote.
- Setelah vote, server menolak akses halaman paslon (`403 already_voted`), menolak vote ulang (`409 already_voted`), dan menolak redeem token yang sama (`409 token_used`).

## 5. Hardening HTTP & input

- **Security headers:** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy`, `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, `Cross-Origin-Resource-Policy: same-site`, HSTS saat `APP_ENV=production`.
- `Cache-Control: no-store` untuk semua `/api/*` (mencegah halaman/response sensitif tersimpan di cache browser). SSE memakai `no-cache, no-transform`.
- **CORS:** allowlist origin dari `CORS_ALLOWED_ORIGINS`, credentials hanya untuk origin yang diizinkan, preflight menolak origin asing.
- **JSON:** wajib `Content-Type: application/json`, body maks 1 MB, `DisallowUnknownFields`, menolak trailing data.
- **Error:** pesan internal tidak pernah dikirim ke client; error 5xx hanya `{"error":{"code":"internal_error","message":"Terjadi kesalahan pada server."}}` dan detail dicatat di log terstruktur.
- **Request ID:** setiap respons diberi `X-Request-ID` untuk korelasi log.
- **Server timeouts:** `ReadHeaderTimeout 5s`, `ReadTimeout 15s`, `WriteTimeout 30s` (dibersihkan untuk SSE), `IdleTimeout 60s`, `MaxHeaderBytes 1 MB`; graceful shutdown 10 detik dan menutup koneksi SSE.

## 6. Batasan yang perlu diketahui

1. **Rate limiter in-memory per proses.** Cukup untuk satu instance API (sesuai skenario sekolah). Jika API dijalankan multi-instance, pindahkan limiter ke Redis/shared store.
2. **Rate limit per IP.** Jika siswa berada di belakang NAT/proxy bersama dan `TRUST_PROXY=false`, mereka berbagi kuota limit. Di belakang reverse proxy tepercaya, set `TRUST_PROXY=true` agar memakai `X-Real-IP`/`X-Forwarded-For`. Jangan set `TRUST_PROXY=true` jika API bisa diakses langsung tanpa proxy karena header bisa dipalsukan.
3. **Belum ada 2FA/TOTP admin.** Password kuat + rate limit + session aman + audit sudah diterapkan; TOTP dapat ditambahkan jika waktu memungkinkan.
4. **Belum ada auto-schedule buka/tutup.** Buka/tutup dilakukan manual oleh admin lewat API.
5. **Belum ada export hasil CSV/PDF.** Dashboard menyediakan data agregat; export dapat ditambahkan kemudian.
6. **Pencegahan tombol back browser** tidak bisa 100% dilakukan backend; backend menjamin penolakan akses/vote ulang di server. Frontend tetap perlu `Cache-Control: no-store` (sudah dari backend) dan router guard.
7. **File upload disimpan di disk lokal** (`UPLOAD_DIR`). Pastikan direktori tidak dapat diakses langsung web server statis dan ikut di-backup bila diperlukan.
8. **Argon2id 64 MiB per login** membatasi throughput login; untuk event sekolah (beberapa admin) sangat cukup. Ini justru memperlambat brute force.

## 7. Checklist produksi

- [ ] Gunakan `APP_ENV=production`, `COOKIE_SECURE=true`, `TRUST_PROXY=true` (hanya di belakang reverse proxy tepercaya), `CORS_ALLOWED_ORIGINS=https://<domain-sekolah>`.
- [ ] Wajib HTTPS dengan sertifikat valid (Let's Encrypt atau CA internal sekolah bila offline). Jangan pakai HTTP polos untuk voting.
- [ ] Isi `TOKEN_PEPPER`, `DB_PASSWORD`, `DB_ROOT_PASSWORD` dengan secret acak; file `.env` permission `600`, bukan milik user web, dan tidak di-commit.
- [ ] Jalankan API sebagai user non-root (systemd/service), bind MySQL hanya ke `127.0.0.1`.
- [ ] Ganti password admin default; buat akun admin dengan password kuat; jangan bagikan cookie/session.
- [ ] Batasi akses jaringan: idealnya hanya perangkat sekolah/LAN atau hotspot internal; jika internet, pertimbangkan firewall/WAF dan pembatasan akses admin dari IP panitia.
- [ ] Konfigurasi reverse proxy: `proxy_buffering off` untuk SSE, `client_max_body_size 4m`, timeout cukup untuk stream.
- [ ] Backup database sebelum hari-H (`mysqldump`), setelah pemilihan ditutup, dan uji restore.
- [ ] Gladi bersih: generate token, print, redeem, vote, cek dashboard SSE, cek double-submit, cek token bekas.
- [ ] Setelah pemilihan selesai: tutup pemilihan, simpan audit log & hasil, cabut token yang belum terpakai bila perlu.

### Contoh blok reverse proxy Nginx

```nginx
server {
    listen 443 ssl http2;
    server_name voting.sekolah.sch.id;

    ssl_certificate     /etc/letsencrypt/live/voting.sekolah.sch.id/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/voting.sekolah.sch.id/privkey.pem;

    client_max_body_size 4m;

    # Frontend Next.js
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto https;
    }

    # Backend Go API (termasuk SSE)
    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        proxy_buffering off;
        proxy_read_timeout 1h;
    }

    # Foto paslon
    location /uploads/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
    }
}
```

Dengan konfigurasi same-origin seperti di atas, cookie session dan SSE bekerja tanpa masalah CORS; tetap set `CORS_ALLOWED_ORIGINS=https://voting.sekolah.sch.id` dan `TRUST_PROXY=true`.

### Contoh systemd unit

```ini
[Unit]
Description=OSIS Voting API
After=network.target mysql.service

[Service]
User=osisvoting
Group=osisvoting
WorkingDirectory=/opt/osis-voting
EnvironmentFile=/opt/osis-voting/.env
ExecStart=/opt/osis-voting/bin/api serve
Restart=on-failure
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/opt/osis-voting/storage

[Install]
WantedBy=multi-user.target
```
