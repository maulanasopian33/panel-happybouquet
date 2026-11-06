# Security Checklist — Media Kreator

| Field | Isi |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-06 |
| Cakupan | endpoint `/api/media-creator/*`, upload & render file, UI panel |

## 1. Autentikasi & otorisasi
- [x] Semua endpoint memakai `authenticateToken` + `authorizeRoles('admin','super_admin')`.
- [x] Halaman panel diberi `meta.requiresAdmin`.
- [x] Akses output (`DELETE /projects/:id/outputs/:outputId`) memverifikasi `output.project_id === req.params.id` untuk mencegah IDOR.
- [x] Generate memverifikasi `template_id` terdaftar pada project dan aktif.

## 2. Validasi input (zod)
- [x] `width`/`height` integer 200–2048.
- [x] `watermark_scale` 5–100, `watermark_opacity` 0–100, `margin` 0–500.
- [x] `watermark_position` enum terbatas (9 preset + `custom`).
- [x] `watermark_x`/`watermark_y` 0–100 dan diwajibkan hanya saat `custom`.
- [x] `template_ids` array 1–8, integer unik.
- [x] `name` 1–120, di-trim; `source_media_id`/`watermark_media_id` integer.
- [x] Body bukan JSON atau field asing → ditolak 422 (`.strict()` pada skema kritis).

## 3. Penanganan file
- [x] Path file **selalu** diambil dari kolom `Media.path`, bukan dari input user (anti path traversal).
- [x] Sebelum baca/tulis: `path.resolve` + pastikan diawali `public/uploads/`.
- [x] `mimeType` sumber & logo harus `image/png|jpeg|webp`; selain itu 422.
- [x] Nama file output dibuat server: `{timestamp}-{slug}.png` (`slug` hanya `[a-z0-9-]`).
- [x] Tidak ada pengambilan gambar dari URL eksternal (anti SSRF).
- [x] File parsial dihapus pada kegagalan render.
- [x] Hapus project/output menghapus file fisik + baris `Media` (tidak ada orphan).
- [x] Ukuran upload tetap dibatasi 2 MB oleh `uploadMiddleware`.

## 4. Beban & penyalahgunaan
- [x] Satu template per request, render sekuensial, lock per project.
- [x] Batas 8 template per project, output ≤ 2048 px/sisi.
- [x] Timeout render 30 detik.
- [x] Rate limit generate 30/menit/user (`express-rate-limit`, pola yang sudah ada).
- [x] Kegagalan satu template tidak menggagalkan seluruh project.

## 5. Data & privasi
- [x] Respons hanya mengirim path relatif (`public/uploads/...`), bukan path absolut server.
- [x] Tidak menyimpan data pribadi konsumen; hanya foto produk & logo brand milik toko.
- [x] Log hanya `projectId`, `outputId`, `templateId`, durasi — tanpa isi file/base64.
- [x] Snapshot `config` hanya berisi konfigurasi template (tanpa token/secret).

## 6. Yang harus diuji manual sebelum rilis
- [ ] Upload file bukan gambar (mis. `.pdf` diubah ekstensi) ditolak.
- [ ] Render dengan logo transparan besar tetap ≤ 8 detik di server produksi.
- [ ] Hapus project tidak menyisakan file di `public/uploads/media-creator/`.
- [ ] Request generate ganda cepat menghasilkan 409, bukan dua file.
- [ ] Direktori `public/uploads/media-creator` writable oleh user Passenger.
