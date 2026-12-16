# API Contract — OSIS Voting Backend

Base URL development: `http://localhost:8080`
Frontend dev: `http://localhost:3000` (atau port lain yang dipilih Next.js, mis. `3001`)

Semua request dan response menggunakan JSON (`Content-Type: application/json`), kecuali upload foto (multipart) dan unduhan foto. Semua timestamp dikirim dalam **UTC RFC3339**; frontend menampilkannya dalam WIB (`Asia/Jakarta`).

## Autentikasi & cookie

Dua jenis session, keduanya berupa **cookie HttpOnly** (tidak bisa dibaca JavaScript):

| Cookie | Path | Dipakai oleh | Umur default |
|---|---|---|---|
| `admin_session` | `/api/admin` | Admin | 8 jam |
| `ballot_session` | `/api/ballot` | Siswa | 15 menit (`BALLOT_SESSION_TTL`) |

Setelah login/redeem, respons juga mengembalikan `csrf_token`. Untuk semua request yang mengubah data (`POST`, `PUT`, `DELETE`) yang memakai session, frontend **wajib** mengirim header:

```
X-CSRF-Token: <csrf_token>
```

Frontend tidak perlu menyimpan CSRF di localStorage. Setelah refresh halaman, ambil ulang dari:
- Admin: `GET /api/admin/auth/me` → `csrf_token`
- Siswa: `GET /api/ballot/session` → `csrf_token` (saat `status: "active"`)

Contoh fetch dari Next.js (development cross-origin):

```ts
await fetch("http://localhost:8080/api/admin/paslon", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrfToken,
  },
  body: JSON.stringify(payload),
});
```

Backend hanya mengizinkan origin di `CORS_ALLOWED_ORIGINS` (default `http://localhost:3000`) untuk request cross-origin langsung. Frontend Next.js di repo ini menggunakan rewrite same-origin (`/api/*` dan `/uploads/*` → `BACKEND_URL`, default `http://127.0.0.1:8080`) sehingga cookie dan CSRF bekerja tanpa CORS tambahan. Untuk produksi, reverse proxy same-origin tetap disarankan (frontend dan API di domain yang sama) — lihat `docs/SECURITY.md`.

## Format error

Semua error memakai bentuk:

```json
{
  "error": {
    "code": "token_used",
    "message": "Token sudah dipakai. Token hanya berlaku untuk satu suara."
  }
}
```

`message` berbahasa Indonesia dan siap ditampilkan; `code` untuk logika frontend.

Kode umum:

| HTTP | `code` | Kapan |
|---|---|---|
| 400 | `invalid_request` | JSON tidak valid, field asing, `Content-Type` bukan `application/json` |
| 401 | `invalid_credentials` | Login admin gagal |
| 401 | `unauthorized` | Session admin tidak ada/kedaluwarsa |
| 401 | `invalid_token` | Token siswa tidak ditemukan/format salah/dicabut |
| 401 | `ballot_session_required` | Cookie ballot belum ada |
| 401 | `ballot_session_expired` | Session ballot kedaluwarsa/dicabut → arahkan ke halaman input token |
| 403 | `csrf_invalid` | Header `X-CSRF-Token` hilang/salah |
| 403 | `election_not_open` | Pemilihan masih `draft` |
| 403 | `election_closed` | Pemilihan sudah `closed` |
| 403 | `already_voted` | Session siswa sudah vote dan mencoba akses halaman paslon |
| 404 | `not_found` | Resource tidak ada |
| 409 | `token_used` | Token sudah dipakai (login ulang dengan token yang sama) |
| 409 | `already_voted` | Request vote diulang dengan session yang sudah vote |
| 409 | `paslon_locked` | Paslon diubah setelah ada suara masuk atau pemilihan ditutup |
| 409 | `nomor_taken` | Nomor urut paslon sudah dipakai |
| 409 | `kelas_exists` | Nama kelas sudah terdaftar |
| 409 | `kelas_has_votes` | Kelas tidak dapat dihapus karena sudah memiliki suara |
| 409 | `invalid_state` | Buka/tutup pemilihan dari status yang tidak valid |
| 409 | `election_closed` | Generate token setelah pemilihan ditutup |
| 422 | `validation_error` | Input tidak lolos validasi |
| 422 | `invalid_paslon` | `paslon_id` tidak ada saat vote |
| 422 | `invalid_photo` | Foto bukan JPG/PNG valid, >2 MB, atau dimensi >4096px |
| 422 | `no_paslon` | Buka pemilihan sebelum ada paslon |
| 429 | `too_many_requests` | Rate limit tercapai; lihat header `Retry-After` (detik) |
| 500 | `internal_error` | Kesalahan server (detail hanya di log) |

## Tipe data

### `Paslon`

```json
{
  "id": 1,
  "nomor_urut": 1,
  "nama_ketua": "Keenan Tsu Naami",
  "nama_wakil": "Nazmi Al-Omback",
  "ketua_kelas": "XI RPL 1",
  "wakil_kelas": "XI RPL 2",
  "tagline": "Tidak ada kiri tanpa kanan.",
  "visi": "Mewujudkan OSIS aktif dan inovatif.",
  "misi": ["Meningkatkan partisipasi siswa."],
  "program_kerja": [
    { "title": "Student Voice", "points": ["Wadah aspirasi digital."] }
  ],
  "foto_url": "/uploads/paslon-1-7598348fea72c071.png",
  "status_publikasi": "published",
  "kelengkapan": "Lengkap",
  "created_at": "2026-12-15T11:49:52.035Z",
  "updated_at": "2026-12-15T11:49:52.035Z"
}
```

`foto_url` kosong (`""`) jika belum ada foto. URL relatif terhadap base URL API. `status_publikasi`: `published` | `draft` (hanya paslon `published` yang tampil dan dapat dipilih siswa). `kelengkapan`: `Lengkap` jika `visi`, minimal 1 `misi`, `foto_url`, `ketua_kelas`, dan `wakil_kelas` terisi; selain itu `Belum Lengkap` (dihitung server pada setiap respons).

### `Kelas`

```json
{
  "id": 1,
  "nama": "XI RPL 1",
  "tingkat": "XI",
  "total_token": 32,
  "unused": 10,
  "in_use": 1,
  "used": 21,
  "revoked": 0,
  "created_at": "2026-12-15T11:49:52.035Z",
  "updated_at": "2026-12-15T11:49:52.035Z"
}
```

`tingkat`: `X` | `XI` | `XII` | `Guru`, dideteksi otomatis dari awal nama (fallback `Guru`). Statistik token dihitung dari seluruh batch milik kelas.

### `PaslonInput` (body create/update)

```json
{
  "nomor_urut": 1,
  "nama_ketua": "Keenan Tsu Naami",
  "nama_wakil": "Nazmi Al-Omback",
  "ketua_kelas": "XI RPL 1",
  "wakil_kelas": "XI RPL 2",
  "status_publikasi": "published",
  "tagline": "Tidak ada kiri tanpa kanan.",
  "visi": "Mewujudkan OSIS aktif dan inovatif.",
  "misi": ["Meningkatkan partisipasi siswa."],
  "program_kerja": [
    { "title": "Student Voice", "points": ["Wadah aspirasi digital."] }
  ]
}
```

Aturan validasi:
- `nomor_urut`: 1–99, unik.
- `nama_ketua`, `nama_wakil`: wajib, maks 128 karakter.
- `ketua_kelas`, `wakil_kelas`: opsional, maks 128 karakter. Nama kelas yang diubah lewat update kelas ikut diperbarui di paslon.
- `status_publikasi`: opsional; default `published` bila kosong/tidak dikirim.
- `tagline`: opsional, maks 255 karakter.
- `visi`: wajib, maks 5000 karakter.
- `misi`: 1–20 poin, tiap poin 1–500 karakter.
- `program_kerja`: 0–20 item; `title` wajib maks 200; `points` 0–30, tiap poin maks 500 karakter.

### `Election`

```json
{
  "title": "Pemilihan Ketua OSIS",
  "status": "draft",
  "opened_at": null,
  "closed_at": null
}
```

`status`: `draft` | `open` | `closed`.

### `Dashboard`

```json
{
  "election": { "title": "Pemilihan Ketua OSIS", "status": "open", "opened_at": "...", "closed_at": null },
  "results": [
    {
      "paslon_id": 1,
      "nomor_urut": 1,
      "nama_ketua": "Keenan Tsu Naami",
      "nama_wakil": "Nazmi Al-Omback",
      "foto_url": "/uploads/paslon-1-7598348fea72c071.png",
      "votes": 10,
      "percentage": 62.5
    }
  ],
  "total_votes": 16,
  "tokens": { "unused": 20, "in_use": 1, "used": 16, "revoked": 0, "total": 37 },
  "total_voters": 37,
  "voted_voters": 16,
  "not_voted_voters": 21,
  "participation_percentage": 43.24,
  "total_paslon": 3,
  "class_participation": [
    {
      "kelas_id": 1,
      "nama": "XI RPL 1",
      "tingkat": "XI",
      "total_tokens": 32,
      "voted": 21,
      "percentage": 65.63
    }
  ],
  "generated_at": "2026-12-15T11:50:09.086Z"
}
```

- `percentage` (hasil paslon) dibulatkan 2 desimal (0 jika total suara 0).
- `tokens.total` mencakup seluruh token yang pernah dibuat, termasuk `revoked`.
- `total_voters` = token `unused + in_use + used` (token dicabut tidak dihitung sebagai DPT); `voted_voters` = token `used`; `not_voted_voters = total_voters - voted_voters`.
- `participation_percentage` = `voted_voters / total_voters * 100` (2 desimal).
- `class_participation` memuat seluruh kelas; `percentage` = token `used` kelas dibagi `total_tokens` kelas (2 desimal).
- `results` memuat seluruh paslon terdaftar beserta jumlah suara; `total_paslon = len(results)`.

---

## Endpoint publik

### `GET /healthz`

- `200 {"status":"ok"}` jika API dan database sehat.
- `503 {"status":"unavailable"}` jika database tidak dapat dihubungi.

### `GET /api/election`

```json
{ "election": { "title": "Pemilihan Ketua OSIS", "status": "open", "opened_at": "...", "closed_at": null } }
```

Dipakai untuk menentukan tampilan awal: belum dibuka (`draft`), berlangsung (`open`), atau ditutup (`closed`).

### `GET /uploads/{filename}`

Menyajikan foto paslon (JPEG/PNG). Hanya filename yang dibuat server yang dilayani.

---

## Endpoint siswa (ballot)

### `POST /api/ballot/session` — redeem token

Body:

```json
{ "token": "7K29AI" }
```

- Token terdiri dari 6 karakter alfanumerik. Input lowercase, spasi, dan tanda hubung (`7k2-9ai`) dinormalisasi otomatis.
- Rate limit: 120 request/menit/IP dan maksimal 20 kegagalan token per 15 menit/IP.
- Token direservasi selama `BALLOT_SESSION_TTL` (default 15 menit). Jika siswa belum vote sampai waktu habis, token otomatis kembali `unused` (bisa dipakai lagi). Jika siswa redeem ulang token yang sama, session lama dibatalkan dan session baru dibuat.

Sukses `200` + `Set-Cookie: ballot_session=...; Path=/api/ballot; HttpOnly; SameSite=Lax`:

```json
{
  "status": "active",
  "csrf_token": "....",
  "expires_at": "2026-12-15T12:05:07.620Z"
}
```

Error penting:
- `401 invalid_token` — token salah/tidak ada/dicabut.
- `409 token_used` — token sudah dipakai vote → tampilkan layar "sudah vote" + tombol "Masuk Kembali" ke input token.
- `403 election_not_open` / `403 election_closed` — sesuai status pemilihan.
- `429 too_many_requests` — tampilkan pesan dan tunggu sesuai `Retry-After`.

### `GET /api/ballot/session`

Butuh cookie `ballot_session`.

Saat aktif:

```json
{ "status": "active", "csrf_token": "....", "expires_at": "..." }
```

Saat sudah vote:

```json
{ "status": "voted", "voted_at": "2026-12-15T11:50:08.416Z", "expires_at": "..." }
```

Error `401 ballot_session_required` / `401 ballot_session_expired` → arahkan ke halaman input token.

### `GET /api/ballot/paslon`

Butuh session ballot aktif.

```json
{ "paslon": [ /* Paslon[] diurutkan nomor_urut */ ] }
```

Jika session sudah vote → `403 already_voted` (frontend tampilkan layar "Anda sudah melakukan vote sebelumnya" + tombol "Masuk Kembali").

### `GET /api/ballot/paslon/{id}`

Butuh session ballot aktif.

```json
{ "paslon": { /* Paslon */ } }
```

- `404 not_found` jika tidak ada.
- `403 already_voted` jika session sudah vote.

### `POST /api/ballot/vote`

Butuh cookie `ballot_session` + header `X-CSRF-Token`.

Body:

```json
{ "paslon_id": 1 }
```

Sukses `201`:

```json
{ "status": "voted", "voted_at": "2026-12-15T11:50:08.416Z" }
```

Perilaku setelah sukses:
- Token langsung berstatus `used`; vote tersimpan anonim (tidak terhubung ke token/session).
- `GET /api/ballot/session` → `status: "voted"`.
- `GET /api/ballot/paslon` dan `GET /api/ballot/paslon/{id}` → `403 already_voted`.
- `POST /api/ballot/vote` berikutnya (termasuk request bersamaan) → `409 already_voted`; suara tidak bertambah.
- Redeem ulang token yang sama → `409 token_used`.

Error penting:
- `403 csrf_invalid`, `403 election_closed`, `403 election_not_open`, `401 ballot_session_expired`, `409 already_voted`, `422 invalid_paslon`, `422 validation_error`, `400 invalid_request`.

---

## Endpoint admin

Semua endpoint `/api/admin/*` (kecuali login) membutuhkan cookie `admin_session`. Method `POST`, `PUT`, `DELETE` juga membutuhkan header `X-CSRF-Token`.

### `POST /api/admin/auth/login`

Body:

```json
{ "username": "panitia", "password": "..." }
```

Rate limit: 10 percobaan per 15 menit per IP dan per username. Pesan gagal selalu generik.

Sukses `200` + `Set-Cookie: admin_session=...; Path=/api/admin; HttpOnly; SameSite=Lax`:

```json
{
  "admin": { "id": 1, "username": "panitia" },
  "csrf_token": "....",
  "expires_at": "2026-12-15T19:49:51.857Z"
}
```

### `GET /api/admin/auth/me`

Butuh cookie admin. Response sama dengan body login sukses.

### `POST /api/admin/auth/logout`

Butuh cookie admin + CSRF. Menghapus session, menutup koneksi SSE milik session tersebut, dan menghapus cookie.

```json
{ "status": "logged_out" }
```

### `GET /api/admin/dashboard`

Butuh cookie admin. Mengembalikan objek [`Dashboard`](#dashboard). Cocok untuk polling fallback (mis. tiap 3–5 detik).

### `GET /api/admin/events` — SSE realtime

Butuh cookie admin. Merespons `text/event-stream` dengan event bernama `dashboard`:

```
event: dashboard
data: {"election":{...},"results":[...],"total_votes":16,...}

```

- Snapshot awal dikirim segera setelah koneksi terbuka, lalu setiap ada perubahan (vote, generate/revoke token, buka/tutup pemilihan, perubahan paslon admin).
- Heartbeat komentar `: ping` setiap 15 detik.
- Session admin divalidasi ulang setiap heartbeat; logout/expired menghentikan stream.
- Maksimal 200 koneksi SSE bersamaan (lebih dari itu `503 sse_unavailable`).

Contoh frontend:

```ts
// If frontend and API are on different origins in development, use a fetch-based
// SSE reader with credentials, or proxy /api through Next.js rewrites. Native
// EventSource supports withCredentials for cross-origin cookies.
const source = new EventSource("http://localhost:8080/api/admin/events", { withCredentials: true });
source.addEventListener("dashboard", (event) => {
  const dashboard = JSON.parse(event.data);
  // update state
});
```

Saat SSE terputus, browser `EventSource` mencoba reconnect otomatis; sebagai cadangan lakukan polling `GET /api/admin/dashboard`.

### Pemilihan

#### `POST /api/admin/election/open`

Membuka pemilihan dari status `draft` atau membuka kembali dari status `closed`; minimal harus ada 1 paslon.

```json
{ "election": { "title": "...", "status": "open", "opened_at": "...", "closed_at": null } }
```

Error: `409 invalid_state`, `422 no_paslon`.

#### `POST /api/admin/election/close`

Menutup pemilihan dari status `open` (dapat dibuka kembali lewat `POST /api/admin/election/open`).

```json
{ "election": { "title": "...", "status": "closed", "opened_at": "...", "closed_at": "..." } }
```

Error: `409 invalid_state`.

#### `POST /api/admin/election/reset-votes`

Menghapus **semua** suara dan mengembalikan pemilihan ke status `draft` agar bisa dibuka ulang. Tersedia dari status `draft`, `open`, maupun `closed`.

Body wajib berisi frasa konfirmasi persis `RESET SUARA` (case-sensitive, spasi di awal/akhir diabaikan):

```json
{ "confirmation": "RESET SUARA" }
```

Efek dalam satu transaksi:

- Semua baris `votes` dihapus.
- Semua `ballot_sessions` dihapus (sesi voting siswa yang masih aktif menjadi tidak berlaku; cookie siswa akan menghasilkan `401 ballot_session_expired`).
- Token berstatus `used` atau `in_use` dikembalikan ke `unused` (`used_at` dan `reserved_until` dikosongkan). Token `revoked` tetap `revoked`.
- `election_settings` menjadi `status = 'draft'`, `opened_at = NULL`, `closed_at = NULL`.
- Paslon, kelas, batch token, dan token (hash/PIN terenkripsi) tidak diubah.
- Dicatat di audit log sebagai `votes_reset` dengan metadata `votes_deleted`, `tokens_reset`, dan `previous_election_status`, lalu dashboard SSE di-broadcast ulang.

Response `200`:

```json
{
  "votes_deleted": 12,
  "tokens_reset": 10,
  "election": { "title": "...", "status": "draft", "opened_at": null, "closed_at": null }
}
```

Error: `422 confirmation_mismatch`, `403 csrf_invalid`.

### Master data paslon

Perubahan paslon (create/update/delete/upload foto) hanya diizinkan selama **belum ada suara yang masuk** dan pemilihan belum ditutup. Setelah vote pertama tercatat atau status `closed`, backend mengembalikan `409 paslon_locked`. Pengecualian: `POST /api/admin/paslon/{id}/status` tetap diizinkan kapan saja untuk mengatur publikasi.

`GET /api/admin/paslon` mengembalikan seluruh paslon (baik `published` maupun `draft`).

#### `GET /api/admin/paslon`

```json
{ "paslon": [ /* Paslon[] */ ] }
```

#### `POST /api/admin/paslon`

Body: [`PaslonInput`](#pasloninput-body-createupdate). Sukses `201`:

```json
{ "paslon": { /* Paslon */ } }
```

Error: `409 nomor_taken`, `409 paslon_locked`, `422 validation_error`.

#### `PUT /api/admin/paslon/{id}`

Body: [`PaslonInput`](#pasloninput-body-createupdate) (mengganti seluruh field; foto tidak berubah). Sukses `200 { "paslon": { ... } }`. Error: `404 not_found`, `409 nomor_taken`, `409 paslon_locked`, `422 validation_error`.

#### `DELETE /api/admin/paslon/{id}`

Sukses `200 { "deleted": true }`; file foto ikut dihapus. Error: `404 not_found`, `409 paslon_locked`.

#### `POST /api/admin/paslon/{id}/photo`

`multipart/form-data` dengan field `photo`:

- Format: JPEG atau PNG (divalidasi dari isi file, bukan ekstensi).
- Ukuran maksimal 2 MB.
- Dimensi maksimal 4096×4096 piksel.
- Sukses `200 { "paslon": { ... } }` dengan `foto_url` baru; foto lama dihapus.

Error: `422 invalid_photo`, `409 paslon_locked`, `404 not_found`.

#### `POST /api/admin/paslon/{id}/status`

Mengganti status publikasi paslon tanpa mengubah field lain. Bisa dipanggil kapan saja (tidak terkena `paslon_locked`), misalnya untuk menyembunyikan paslon dari halaman pemilih.

Body:

```json
{ "status_publikasi": "draft" }
```

`status_publikasi`: `published` | `draft`. Sukses `200 { "paslon": { ... } }`. Error: `404 not_found`, `422 validation_error`.

### Master data kelas

#### `GET /api/admin/kelas`

```json
{ "kelas": [ /* Kelas[] */ ] }
```

#### `POST /api/admin/kelas`

Body: `{ "nama": "XII RPL 1" }` (wajib, maks 128 karakter; spasi berlebih dinormalisasi). `tingkat` dideteksi otomatis. Sukses `201`:

```json
{ "kelas": { /* Kelas */ } }
```

Error: `409 kelas_exists` (nama sudah terdaftar), `422 validation_error`.

#### `PUT /api/admin/kelas/{id}`

Body: `{ "nama": "XII RPL 2" }`. Mengubah nama dan `tingkat`; jika nama berubah, `ketua_kelas`/`wakil_kelas` pada paslon yang mereferensikan nama lama ikut diperbarui dalam transaksi yang sama. Sukses `200 { "kelas": { ... } }`. Error: `404 not_found`, `409 kelas_exists`, `422 validation_error`.

#### `DELETE /api/admin/kelas/{id}`

Menghapus kelas beserta seluruh batch dan tokennya, lalu mengosongkan referensi kelas di paslon. Ditolak jika kelas memiliki token berstatus `used` (artinya sudah ada suara pada kelas tersebut).

Sukses `200 { "deleted": true }`. Error: `404 not_found`, `409 kelas_has_votes`.

#### `GET /api/admin/kelas/{id}/tokens`

Daftar token milik kelas (semua batch, urut `id` naik) dengan nomor urut tampilan dan PIN terdekripsi:

```json
{
  "kelas_id": 1,
  "kelas_nama": "XI RPL 1",
  "tokens": [
    {
      "id": 12,
      "nomor": 1,
      "pin": "LVD4UY",
      "status": "unused",
      "used": false,
      "created_at": "2026-12-15T11:50:06.548Z",
      "used_at": null
    }
  ]
}
```

`pin` bisa kosong (`""`) untuk token lama yang dibuat sebelum migrasi `token_ciphertext` ada. `nomor` adalah urutan tampilan (1-based), bukan nomor PIN. Error: `404 not_found`.

### Master data token

#### `POST /api/admin/tokens/generate`

Body:

```json
{ "count": 30, "kelas_id": 1 }
```

- `count`: 1–500.
- `kelas_id`: opsional; jika diisi harus kelas yang ada. Batch tanpa `kelas_id` (`null`/tidak dikirim) tetap didukung untuk kompatibilitas, tetapi UI admin selalu mengirim kelas.
- Hanya bisa saat status pemilihan `draft` atau `open` (setelah `closed` → `409 election_closed`).

Sukses `201`:

```json
{
  "batch": { "id": 1, "quantity": 30, "kelas_id": 1, "created_at": "2026-12-15T11:50:06.548Z" },
  "tokens": ["PJTNHC", "7FE4RD", "6XQL9V"]
}
```

`tokens` berisi plaintext PIN untuk tampilan cepat saat respons. PIN juga disimpan terenkripsi (AES-256-GCM) di `tokens.token_ciphertext`, sehingga admin dapat melihat/mencetak ulang kredensial lewat `GET /api/admin/kelas/{id}/tokens`. Pencarian/validasi token saat redeem tetap memakai HMAC hash.

Error: `404 not_found` (kelas), `409 election_closed`, `422 validation_error`.

#### `GET /api/admin/token-batches`

```json
{
  "batches": [
    {
      "id": 1,
      "kelas_id": 1,
      "kelas_nama": "XI RPL 1",
      "quantity": 30,
      "created_at": "2026-12-15T11:50:06.548Z",
      "unused": 28,
      "in_use": 1,
      "used": 1,
      "revoked": 0
    }
  ]
}
```

`kelas_id` bisa `null` untuk batch lama tanpa kelas; `kelas_nama` kosong (`""`) untuk kasus tersebut. Maksimal 100 batch terbaru.

#### `POST /api/admin/token-batches/{id}/revoke`

Mencabut semua token berstatus `unused` dan `in_use` pada batch tersebut, serta menghapus session ballot terkait. Token yang sudah `used` tidak berubah.

```json
{ "batch_id": 1, "revoked": 29 }
```

Error: `404 not_found`.

### Audit log

#### `GET /api/admin/audit-logs?limit=50`

`limit` 1–200 (default 50). Maksimal 200 log terbaru.

```json
{
  "logs": [
    {
      "id": 8,
      "actor_type": "admin",
      "actor_id": 1,
      "action": "election_closed",
      "metadata": null,
      "ip": "127.0.0.1",
      "created_at": "2026-12-15T11:51:30.596Z"
    }
  ]
}
```

Action yang dicatat: `admin_login_success`, `admin_login_failed`, `admin_logout`, `paslon_created`, `paslon_updated`, `paslon_photo_updated`, `paslon_status_updated`, `paslon_deleted`, `kelas_created`, `kelas_updated`, `kelas_deleted`, `tokens_generated`, `token_batch_revoked`, `election_opened`, `election_closed`, `votes_reset`, `admin_created`, `admin_password_reset`.

Log tidak pernah memuat password, token plaintext, cookie, atau pilihan suara siswa.

---

## Pemetaan status untuk UI siswa

| Kondisi backend | Tampilan frontend |
|---|---|
| `401 invalid_token` saat redeem | Gagal: token tidak valid / hubungi panitia |
| `409 token_used` saat redeem | Sudah vote: "Anda sudah melakukan vote sebelumnya" / "Token sudah dipakai" + tombol **Masuk Kembali** ke input token |
| `401 ballot_session_required` / `ballot_session_expired` | Redirect ke halaman input token |
| `403 election_not_open` | Layar pemilihan belum dibuka |
| `403 election_closed` | Layar "Waktu memilih sudah selesai" / ditutup |
| `403 already_voted` pada GET paslon | Layar "Anda sudah melakukan vote sebelumnya" + tombol **Masuk Kembali** |
| `409 already_voted` pada POST vote | Tampilkan layar sukses/voted (suara sudah tercatat sebelumnya) + tombol **Masuk Kembali** |
| `429 too_many_requests` | Pesan tunggu sesuai `Retry-After` |
| `201` vote | Layar terima kasih + tombol **Masuk Kembali** ke input token untuk siswa berikutnya |

Catatan: cookie `ballot_session` tetap ada setelah vote sampai kedaluwarsa; saat siswa berikutnya memasukkan token baru, `POST /api/ballot/session` akan mengganti cookie tersebut dengan session baru.
