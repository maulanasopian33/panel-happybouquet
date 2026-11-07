# PRD — Google Business: Foto Toko (CR-0002)

| Field | Isi |
|---|---|
| Proyek | PanelHappyBouquet — halaman `/google-business/photos` |
| Versi | 1.0 |
| Tanggal | 2026-11-07 |
| Status | Terimplementasi di dev (2026-11-07); uji ke lokasi Google nyata belum dilakukan |
| Sumber | Permintaan user 2026-11-07 + audit `panel` & `api` + dokumentasi Google My Business API v4 |
| Repo terdampak | `panel` (utama), `api` (kontrak + upload bytes) |

## 1. Latar belakang & tujuan

Halaman Foto Toko saat ini hanya menerima URL publik, memuat semua media tiap lokasi tanpa batas, dan menampilkan galeri tanpa filter/paging. Admin juga harus mengunggah file ke hosting lain dulu agar punya URL.

| ID | Tujuan | Ukuran keberhasilan |
|---|---|---|
| G-GBP-01 | Unggah foto dari aset yang sudah ada | Foto dari Media Library terkirim tanpa menyalin URL |
| G-GBP-02 | Manfaatkan seluruh kemampuan upload API resmi | Upload bytes, URL, kategori lengkap, deskripsi, detail, edit kategori, hapus |
| G-GBP-03 | Kelola galeri nyaman untuk lokasi besar | Paging + filter + pencarian + sort akurat lintas halaman |
| G-GBP-04 | Patuh aturan Google & aman | Atribusi foto pelanggan tampil, guard cover/profil, validasi foto, admin-only |

## 2. Kapabilitas API resmi (v4, scope `business.manage` yang sudah dipakai)

| Kapabilitas | Dukungan | Keputusan |
|---|---|---|
| `media.create` dengan `sourceUrl` | Ya | Dipertahankan sebagai mode "URL publik" |
| `media.startUpload` + upload bytes + `create` (`dataRef`) | Ya | **Ditambahkan**; dipakai untuk file perangkat & Media Library |
| `media.list` (`pageSize` maks 2500, `pageToken`, `totalMediaItemCount`) | Ya | Diambil semua halaman (maks 25×100) lalu difilter di server |
| `media.get` (detail) | Ya | Modal detail |
| `media.patch` (`locationAssociation.category` saja) | Ya | Edit kategori; **tidak** untuk COVER/PROFILE |
| `media.delete` | Ya | Tombol hapus (tetap tangani error Google) |
| Kategori lengkap | Ya | COVER, PROFILE, EXTERIOR, INTERIOR, PRODUCT, AT_WORK, FOOD_AND_DRINK, MENU, COMMON_AREA, ROOMS, TEAMS, ADDITIONAL |
| `description` saat create (kecuali COVER) | Ya | Field opsional |
| `insights.viewCount`, `dimensions`, `createTime` | Ya | Ditampilkan; PROFILE tidak punya createTime/dimensi valid |
| `attribution` foto pelanggan | Ya | Wajib ditampilkan + link `takedownUrl` |
| Video | Tidak (v4 photo-only) | Di luar scope |
| Jadikan cover/profil dari foto lama, urutkan ulang, edit deskripsi | Tidak | Di luar scope; ganti cover/profil = unggah baru |
| Operasi massal / moderasi foto pelanggan | Tidak | Di luar scope |

Catatan resmi:
- Foto non-COVER/PROFILE: sisi terpendek ≥ 250 px dan ukuran ≥ 10.240 byte.
- Foto COVER/PROFILE: `LOGO` deprecated (dipetakan ke PROFILE); resource PROFILE bernama tetap `.../media/profile`; `createTime` epoch 1970 dan `dimensions` kosong.
- `sourceUrl` harus dapat diakses publik oleh Google → mode bytes lebih andal.

## 3. Ruang lingkup

**Termasuk**
1. Unggah satu foto dari 3 sumber: Media Library, file perangkat, URL publik.
2. Kategori resmi lengkap + deskripsi opsional; peringatan + konfirmasi saat mengganti COVER/PROFILE.
3. Validasi sebelum kirim: JPG/PNG/WebP, ≤ 2 MB (batas middleware yang ada), sisi terpendek ≥ 250 px & ≥ 10 KB untuk non-cover/profil; peringatan rasio 4:3 (tidak memblokir).
4. Galeri per lokasi terpilih: pencarian, filter kategori, filter sumber (pemilik/pelanggan), sort, ukuran halaman, paging bernomor.
5. Ringkasan: total foto, pemilik, pelanggan, total tayangan, jumlah per kategori.
6. Detail foto: pratinjau besar, dimensi, tayangan, tanggal, tautan Google, atribusi + takedown.
7. Edit kategori (PATCH) untuk non-COVER/PROFILE, hapus dengan konfirmasi, buka di Google.
8. Muat ulang paksa (bypass cache 10 menit).
9. Keadaan loading (skeleton), kosong, error + coba lagi; responsif & dark mode.

**Di luar scope (v1)**
- Video, unggah banyak file sekaligus, paging gabungan semua lokasi, filter rentang tanggal, edit deskripsi setelah dibuat, ubah cover/profil dari foto lama, moderasi/approve foto pelanggan.

## 4. FR & AC

| ID | Fungsional |
|---|---|
| FR-GBP-01 | Unggah dari Media Library / file / URL; satu request per foto |
| FR-GBP-02 | Pilih kategori & isi deskripsi; guard cover/profil |
| FR-GBP-03 | Validasi klien sebelum request + pesan spesifik |
| FR-GBP-04 | Paging server: 12/24/48 per halaman, nomor halaman + rentang data |
| FR-GBP-05 | Filter kategori, sumber, pencarian, sort; tombol reset; filter berlaku lintas halaman |
| FR-GBP-06 | Detail foto + insight + atribusi |
| FR-GBP-07 | Edit kategori (kecuali cover/profil) |
| FR-GBP-08 | Hapus + konfirmasi; tautan Google |
| FR-GBP-09 | Ringkasan filter + refresh cache |

**AC-GBP-01.1 — Media Library**
Diberikan admin membuka Foto Toko dan memilih lokasi, ketika memilih foto dari Media Library lalu klik Unggah, maka server mengunggah bytes foto tersebut (startUpload → upload → create) dan foto muncul di galeri tanpa admin mengetik URL.

**AC-GBP-01.2 — File perangkat**
Diberikan admin memilih file JPG/PNG/WebP ≤ 2 MB, ketika klik Unggah, maka file dikirim multipart dan dibuat sebagai media Google; file > 2 MB atau format lain ditolak sebelum request dengan pesan jelas.

**AC-GBP-01.3 — URL publik**
Diberikan admin memilih mode URL dan mengisi URL https, ketika klik Unggah, maka API memakai `sourceUrl` seperti perilaku lama.

**AC-GBP-02.1 — Kategori & cover/profil**
Diberikan kategori COVER/PROFILE dipilih, ketika admin mengirim, maka muncul konfirmasi bahwa foto lama akan diganti; daftar kategori tidak menampilkan `LOGO`.

**AC-GBP-02.2 — Deskripsi**
Diberikan kategori bukan COVER, ketika deskripsi diisi ≤ 1000 karakter, maka deskripsi ikut terkirim dan tampil di detail; field deskripsi nonaktif untuk COVER.

**AC-GBP-03.1 — Validasi foto**
Diberikan foto non-cover berukuran sisi terpendek < 250 px atau < 10 KB, ketika admin mencoba mengunggah, maka tombol diblokir dan alasan ditampilkan; rasio bukan 4:3 hanya memberi peringatan.

**AC-GBP-04.1 — Paging**
Diberikan lokasi memiliki 60 foto, ketika halaman dibuka dengan ukuran 24, maka tampil 24 foto pertama, "Menampilkan 1–24 dari 60", dan navigasi 3 halaman; mengubah ukuran kembali ke halaman 1.

**AC-GBP-05.1 — Filter**
Diberikan 60 foto campuran kategori/sumber, ketika admin memilih kategori PRODUCT + sumber pelanggan + pencarian, maka hasil, ringkasan, dan jumlah halaman mengikuti filter; reset mengembalikan semua.

**AC-GBP-05.2 — Sort**
Diberikan beberapa foto memiliki viewCount berbeda, ketika sort "Paling banyak dilihat", maka urutan menurun berdasarkan `insights.viewCount` lintas halaman.

**AC-GBP-06.1 — Detail & atribusi**
Diberikan foto pelanggan memiliki attribution, ketika detail dibuka, maka nama pelanggan, link profil, dan link takedown tampil.

**AC-GBP-07.1 — Edit kategori**
Diberikan foto kategori PRODUCT, ketika admin mengubah ke INTERIOR, maka PATCH terkirim dan badge kategori berubah; opsi edit tidak tersedia untuk COVER/PROFILE.

**AC-GBP-08.1 — Hapus**
Diberikan admin menghapus foto, ketika dikonfirmasi, maka DELETE terkirim, cache diinvalidasi, dan galeri dimuat ulang; error Google ditampilkan apa adanya.

**AC-GBP-09.1 — Ringkasan & refresh**
Diberikan galeri termuat, ketika refresh ditekan, maka cache 10 menit dilewati dan data/ringkasan terbaru tampil.

**AC-GBP-10.1 — Error**
Diberikan Google mengembalikan 429/401/403, ketika request gagal, maka pesan ramah tampil, halaman tidak blank, dan tombol coba lagi tersedia.

## 5. Desain layar (`SCR-GBP-PHOTOS`)

Urutan blok:
1. `PageHeader` + 4 kartu ringkas: Total Foto, Foto Pemilik, Foto Pelanggan, Total Tayangan.
2. Kartu **Unggah Foto**: pilih lokasi; tab sumber (Media Library | Unggah File | URL); pratinjau + nama file; kategori; deskripsi; petunjuk validasi; tombol Unggah.
3. Toolbar galeri: `SearchInput`, kategori, sumber, sort, ukuran halaman, tombol Muat Ulang.
4. Grid kartu (1/2/3/4 kolom): thumbnail aspect-square, badge kategori, badge COVER/PROFILE, badge Pelanggan, tayangan, dimensi, tanggal; aksi Lihat, Ubah Kategori, Hapus, Buka di Google.
5. Footer paging: rentang + tombol nomor + prev/next.
6. Modal detail (gambar asli, metadata, atribusi/takedown) dan modal edit kategori.

Lokasi galeri = lokasi terpilih di kartu unggah (satu sumber kebenaran). Pindah lokasi mereset filter & halaman.

## 6. Kontrak API (`api`, prefix `/api/google-business`)

| ID | Endpoint | Keterangan |
|---|---|---|
| API-GBP-01 | `GET /locations/:loc/media?page&pageSize&category&source&q&sort&refresh` | List terfilter + paging + ringkasan |
| API-GBP-02 | `GET /media/:mediaName` | Detail media (insight, dimensi, atribusi) |
| API-GBP-03 | `POST /locations/:loc/media` (multipart/JSON) | `file` \| `mediaId` \| `photoUrl` + `category` + `description` |
| API-GBP-04 | `PATCH /media/:mediaName` `{ category }` | Edit kategori |
| API-GBP-05 | `DELETE /media/:mediaName` | Sudah ada; invalidasi cache |

Respons API-GBP-01:
```json
{
  "mediaItems": [],
  "pagination": { "page": 1, "pageSize": 24, "total": 60, "totalPages": 3 },
  "summary": { "total": 60, "owner": 52, "customer": 8, "totalViews": 1234, "byCategory": { "PRODUCT": 20 } },
  "truncated": false,
  "fetchedAt": "2026-11-07T10:00:00.000Z"
}
```

Aturan server:
- Ambil halaman Google dengan `pageSize=100` hingga `nextPageToken` habis; batas 25 halaman (2.500 item) → `truncated=true`.
- Cache mentah per lokasi 10 menit, key berawalan `gbp_media` agar invalidasi lama tetap bekerja; `refresh=1` melewati cache.
- Filter/pencarian/sort/paging dilakukan di server atas data lengkap (bukan per halaman Google).
- `source=customer` ⇔ `attribution` ada.
- Sort: `newest`/`oldest` (createTime), `views` (viewCount), `category`.
- Upload bytes: `media:startUpload` → `POST https://mybusiness.googleapis.com/upload/v1/media/{resourceName}?uploadType=media` → `media.create` dengan `dataRef`.
- `mediaId` dibaca dari tabel `Media`; path file divalidasi tetap di dalam `public/uploads/` (mencakup `media/` dan `media-creator/`).
- `PATCH` menolak kategori COVER/PROFILE dan selalu mengirim `updateMask=locationAssociation.category`.
- Semua route tetap `authenticateToken` + `adminOnly`; upload diberi rate limit (10/menit).

## 7. Data & cache

- Tidak ada perubahan skema DB di `api` maupun `panel`.
- Sumber kebenaran = Google; Media Library hanya sumber bytes.
- Cache in-memory (pola existing), tanpa Redis; hilang saat restart.
- Tidak ada penyimpanan file baru untuk upload ke Google (file perangkat diproses dari memori).

## 8. Validasi & keamanan

| Area | Aturan |
|---|---|
| Input | Kategori allowlist; deskripsi ≤ 1000 karakter `[ASUMSI]`; `photoUrl` hanya http/https |
| File | JPG/PNG/WebP, ≤ 2 MB (middleware existing); MIME + ekstensi dicek |
| Path | `mediaId` harus ada di DB; resolved path wajib di bawah `public/uploads/` |
| Otorisasi | Admin/super admin; tidak ada endpoint publik baru |
| Kuota | Rate limit upload; hormati 429 Google + backoff client existing |
| Atribusi | Wajib tampil untuk foto pelanggan beserta takedown URL (ketentuan Google) |
| SSRF | Server tidak mengunduh URL pengguna; mode URL diserahkan ke Google |

## 9. Rencana uji

| Tingkat | Cakupan |
|---|---|
| L1 | `npm run build` panel/API (typecheck) |
| L2 | Panel: unit test helper query/validasi/kategori (`tests/googleBusinessPhoto.spec.ts`). API: unit test service dengan `GoogleBusinessClient` di-mock (paging token, filter, startUpload→upload→create, patch guard) |
| Manual | Unggah 3 sumber ke 1 lokasi nyata; verifikasi di Google Maps; filter+paging+sort; edit kategori; hapus; cek atribusi; cek 429/401 |

## 10. TASK implementasi (urutan)

| ID | Tugas | Berkas utama | Verifikasi |
|---|---|---|---|
| TASK-16 | Client API dukung body biner (Buffer/Uint8Array) | `api/src/services/google-business/googleBusinessClient.js` | unit test service |
| TASK-17 | Service media: fetch-all+cache, filter/sort/paging/ringkasan, detail, upload bytes/URL, patch | `api/src/services/googleBusiness.service.js` | unit test |
| TASK-18 | Controller + validasi + multer memory + route + rate limit | `api/src/controllers/googleBusiness.controller.js`, `routes/googleBusiness.routes.js` | `npm run build` api |
| TASK-19 | Test unit API (mock client, guard path/kategori/paging) | `api/tests/googleBusinessMedia.test.js` | `npx jest tests/googleBusinessMedia.test.js --runInBand` |
| TASK-20 | Service panel + tipe + query builder | `panel/src/services/googleBusinessService.ts`, `src/lib/googleBusinessPhoto.ts` | build |
| TASK-21 | Unit test helper panel | `panel/tests/googleBusinessPhoto.spec.ts` | `npm test` |
| TASK-22 | Tulis ulang view: ringkasan, upload 3 mode, MediaPicker, validasi | `panel/src/views/google-business/GoogleBusinessPhotosView.vue` | build + cek manual AC-01/02/03 |
| TASK-23 | Galeri: filter, sort, paging, kartu, state kosong/error | view yang sama | cek manual AC-04/05/09/10 |
| TASK-24 | Modal detail + edit kategori + hapus + tautan | view yang sama | cek manual AC-06/07/08 |
| TASK-25 | Responsif, dark mode, a11y (`aria-label`, fokus modal) | view yang sama | cek manual |
| TASK-26 | Verifikasi + changelog + STATE + register | `panel/changelog.txt`, `docs/*` | — |

## 11. Risiko & keputusan

| ID | Risiko / keputusan | Mitigasi |
|---|---|---|
| RISK-GBP-01 | Lokasi dengan ribuan foto pelanggan memperlambat list | Batas 25 halaman×100, cache 10 menit, `truncated` ditampilkan |
| RISK-GBP-02 | Upload bytes = 3 panggilan; create bisa gagal setelah upload | Pesan error jelas + tombol coba lagi; data ref orphan tidak dibersihkan |
| RISK-GBP-03 | Foto pelanggan: atribusi wajib; hapus bisa ditolak Google | Tampilkan atribusi + takedown; error Google diteruskan |
| RISK-GBP-04 | Perilaku khusus PROFILE (tanggal epoch, dimensi kosong) | Sembunyikan tanggal/dimensi untuk PROFILE |
| RISK-GBP-05 | v4 legacy, ada Media API v1 | Tetap v4 (scope & kode existing); migrasi dicatat sebagai utang terpisah |
| RISK-GBP-06 | Mode URL bergantung akses publik | Mode bytes jadi default; URL ditandai "lanjutan" |
| RISK-GBP-07 | Kuota Google habis saat fetch-all | Cache + refresh manual + rate limit upload |
| Keputusan | Galeri per lokasi, bukan gabungan semua lokasi | Paging/filter akurat & satu sumber kebenaran |
| Keputusan | Filter/sort/paging di server | Hasil konsisten lintas halaman Google |
| Keputusan | Tanpa dependensi baru | Manfaatkan `multer`, `fetch`, helper existing |

## 12. Daftar yang perlu dilengkapi

- `[ASUMSI]` Batas deskripsi 1000 karakter (Google tidak mendokumentasikan batas eksplisit).
- `[ISI]` Apakah batas upload 2 MB perlu dinaikkan (Google menerima file lebih besar)?
- `[ISI]` Apakah `staff` boleh mengunggah foto? (saat ini admin-only).

## 13. Kriteria selesai

- 3 mode unggah berfungsi; foto tampil di Google & galeri.
- Paging + filter + sort + pencarian akurat untuk data > 1 halaman.
- Detail menampilkan insight + atribusi; edit kategori & hapus berfungsi.
- `npm test` + `npm run build` panel lulus; test API baru lulus; smoke manual nyata lulus.
- CHANGELOG, register, dan STATE diperbarui; tidak ada perubahan skema DB.

## 14. Catatan implementasi (2026-11-07)

- **Selesai:** TASK-16..24 dan TASK-26. TASK-25 (responsif/dark/a11y) diterapkan, verifikasi visual manual belum.
- **Verifikasi L2:** `api` `tests/googleBusinessMedia.test.js` 12/12 lulus; `panel` 30/30 test lulus; `npm run build` panel lulus; `node --check` berkas API yang berubah lulus.
- **Deviasi kecil dari rencana:**
  - Semua mode upload memakai satu endpoint multipart (`file`/`mediaId`/`photoUrl`); JSON `photoUrl` lama tetap diterima karena multer melewati non-multipart.
  - Rate limit upload 10/menit dan batas file tetap 2 MB.
  - Validasi input memakai pengecekan manual (konsisten dengan controller GBP existing), bukan zod.
  - Helper `buildMediaQuery` dipakai bersama oleh service panel dan unit test (bukan logika ganda).
- **Perbaikan pasca-rilis (2026-11-07):**
  - Guard path dilonggarkan ke `public/uploads/` — sebelumnya hanya `public/uploads/media/` sehingga output Media Kreator (`media-creator/`) ditolak dengan "Path media tidak valid".
  - Pratinjau upload diperkecil (thumbnail 112–128 px) + tombol hapus pilihan; gambar modal detail diperkecil (128 px, sejajar metadata) agar tidak mendominasi layar.
- **Belum:** uji unggah/hapus/ubah kategori ke lokasi Google nyata, verifikasi tampilan di browser, deploy, dan `staff` masih tidak punya akses (admin-only).
