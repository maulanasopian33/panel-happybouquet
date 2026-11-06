# PRD Developer — Media Kreator

| Field | Isi |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-06 |
| Status | Terimplementasi (2026-11-06) |
| Sumber | `docs/00-brief/project-brief.md` v1.0 |
| Repo | `PanelHappyBouquet` (UI) + `../api/api-happyBouquet` (model & render) |

## 1. Aturan bisnis
- BR-01: Hanya `admin`/`super_admin` yang boleh mengakses seluruh endpoint & halaman.
- BR-02: Template boleh nonaktif; template nonaktif tidak muncul sebagai pilihan saat membuat project, tetapi output lama tetap tampil.
- BR-03: Satu project hanya punya satu foto sumber dan maksimal 8 template terpilih.
- BR-04: Generate dijalankan per template (satu request = satu output) agar server rendah tetap responsif.
- BR-05: Generate ulang untuk template yang sama mengganti output lama (file lama dihapus, record `Media` lama dihapus).
- BR-06: Output menyimpan snapshot konfigurasi template saat render, sehingga perubahan template tidak mengubah hasil lama.
- BR-07: Menghapus project menghapus semua output, file PNG, dan baris `Media` hasil render.
- BR-08: Menghapus template tidak menghapus output lama (`template_id` menjadi `NULL`).
- BR-09: Foto sumber diambil dari Media Library atau diunggah langsung (format & batas 2 MB mengikuti middleware media existing).
- BR-10: Logo watermark wajib berasal dari Media Library (tidak menerima URL eksternal) untuk mencegah SSRF.
- BR-11: Mengganti foto sumber pada project menghapus semua output lama (file + baris `Media`) dan mengembalikan status ke `draft`.

## 2. Functional requirements

### FR-01 — Manage template
Admin dapat membuat/mengubah/menonaktifkan/menghapus template dengan field:
| Field | Aturan |
|---|---|
| `name` | 1–100 karakter, wajib |
| `width`, `height` | 200–2048 px, wajib; rasio bebas; tombol preset 1:1, 3:4, 4:5, 16:9, 9:16 |
| `watermark_media_id` | opsional (tanpa watermark = foto polos) |
| `watermark_position` | salah satu dari 9 preset atau `custom` |
| `watermark_x`, `watermark_y` | 0–100 (%), hanya dipakai saat `custom`; titik jangkar = sudut kiri-atas logo |
| `watermark_scale` | 5–100 (% dari lebar kanvas) |
| `watermark_opacity` | 0–100 (%) |
| `margin` | 0–500 px, jarak dari tepi untuk preset |
| `is_active` | boolean |

Fitur pendukung: preview kotak rasio dengan overlay logo sesuai posisi/skala/opacity.

### FR-02 — Project media
- Buat project: nama, foto sumber, pilih template aktif (checkbox).
- Daftar project: thumbnail foto sumber, jumlah output, status, tanggal, aksi buka/hapus.
- Edit project: ganti nama, foto sumber, pilihan template.

### FR-03 — Generate
- Tombol **Generate** merender semua template terpilih yang belum punya output; tombol **Generate ulang** per kartu.
- UI mengirim request berurutan (paralelisme 1), menampilkan status per template: menunggu → proses → selesai/gagal.
- Bila satu template gagal, template lain tetap diproses; error ditampilkan per kartu dan bisa diulang.
- Status project: `draft` (belum ada output), `partial` (sebagian gagal), `done` (semua terpilih punya output).

### FR-04 — Hasil
- Setiap output menampilkan preview PNG, dimensi, ukuran file, nama template, tombol unduh, tombol hapus output.
- Unduh memakai nama file `<slug-project>-<slug-template>.png`.

### FR-05 — Integrasi Media Library
- File output dicatat sebagai `Media` (mimeType `image/png`, `alt` = nama project + template) sehingga muncul di Media Library dan bisa dipakai modul lain.

## 3. Acceptance criteria

**AC-01.1 — Buat template**
Diberikan admin di halaman Template Watermark, ketika mengisi nama, rasio 1080×1350, logo, posisi `bottom-right`, skala 18%, opacity 80%, margin 32, lalu menyimpan, maka template tersimpan dan muncul di daftar dengan thumbnail rasio yang benar.

**AC-01.2 — Validasi template**
Diberikan form template, ketika lebar diisi 100 (di bawah minimum) atau skala 0, maka form menolak simpan dan menampilkan pesan validasi; server juga mengembalikan 422 bila dipaksa.

**AC-01.3 — Preview watermark**
Diberikan template dengan posisi `custom` X=50 Y=90, ketika nilai diubah, maka overlay logo pada preview bergerak sesuai koordinat tanpa perlu menyimpan.

**AC-02.1 — Buat project**
Diberikan minimal satu template aktif, ketika admin memilih foto dari Media Library, mengisi nama, dan mencentang dua template, lalu menyimpan, maka project tersimpan dengan status `draft`.

**AC-02.2 — Template nonaktif**
Diberikan template nonaktif, ketika admin membuka form project, maka template tersebut tidak muncul di pilihan.

**AC-03.1 — Generate berhasil**
Diberikan project `draft` dengan dua template terpilih (1:1 dan 3:4), ketika admin menekan Generate, maka terbentuk dua file PNG dengan dimensi sesuai template, masing-masing tercatat di tabel output dan Media Library, dan status project menjadi `done`.

**AC-03.2 — Generate sebagian gagal**
Diberikan dua template, ketika render template kedua gagal (mis. logo rusak), maka template pertama tetap tersimpan, kartu kedua menampilkan error, status project `partial`, dan tombol ulangi hanya memproses yang gagal.

**AC-03.3 — Generate ulang tidak menduplikasi**
Diberikan output yang sudah ada untuk template X, ketika admin menekan Generate ulang pada template X, maka jumlah output untuk template X tetap satu, file lama terhapus, dan file baru tercatat.

**AC-04.1 — Watermark sesuai template**
Diberikan foto 3000×2000 dan template 1080×1080 posisi `bottom-right` margin 32 skala 18 opacity 80, ketika dirender, maka gambar keluar 1080×1080, foto ter-crop cover (tidak gepeng), dan logo berada 32 px dari tepi kanan & bawah dengan lebar 194 px (±2 px) dan opacity 80%.

**AC-04.2 — Tanpa watermark**
Diberikan template tanpa `watermark_media_id`, ketika dirender, maka output hanya berisi foto ter-crop tanpa logo.

**AC-05.1 — Hapus project**
Diberikan project dengan tiga output, ketika admin menghapus project, maka baris project, tiga baris output, tiga baris Media, dan tiga file PNG terhapus; file sumber tetap ada.

**AC-05.2 — Unduh**
Diberikan output yang sudah ada, ketika admin menekan unduh, maka browser mengunduh PNG dengan nama `<slug-project>-<slug-template>.png`.

**AC-06.1 — Batas resource**
Diberikan permintaan generate untuk 9 template sekaligus, ketika dikirim ke API, maka API menolak dengan 422 karena melebihi batas 8 template per project.

## 4. Di luar scope
Batch banyak foto, watermark teks, frame/filter, publikasi sosial media, penjadwalan, format JPG/WebP untuk output, kuota penyimpanan, audit log khusus.
