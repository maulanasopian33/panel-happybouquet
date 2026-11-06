# Project Brief — Media Kreator (PanelHappyBouquet)

| Field | Isi |
|---|---|
| Proyek | PanelHappyBouquet — modul Media Kreator |
| Versi | 1.0 |
| Tanggal | 2026-11-06 |
| Status | Terimplementasi (2026-11-06) |
| Sumber | Percakapan user 2026-11-06 + audit kode panel/API |

## 1. Latar belakang
Admin Happy Bouquet saat ini membuat foto produk & materi promosi manual di aplikasi desain eksternal: memotong foto ke beberapa rasio, menempel logo, lalu menyimpan file satu per satu. Proses ini berulang, tidak konsisten (posisi logo berbeda-beda), dan hasilnya tidak tercatat.

## 2. Tujuan
| ID | Tujuan | Ukuran keberhasilan |
|---|---|---|
| G-01 | Satu foto produk bisa jadi beberapa materi siap unggah dalam satu alur | 1 foto → ≥3 rasio selesai < 2 menit |
| G-02 | Watermark konsisten di semua materi | Posisi/ukuran/opacity dari template, bukan manual |
| G-03 | Hasil tersimpan & bisa diunduh ulang | Semua output punya record DB + file PNG |
| G-04 | Template bisa diatur admin tanpa deploy | CRUD template di panel |
| G-05 | Berjalan di server rendah (VPS kecil / shared hosting cPanel) | Render 1 output ≤ 8 detik, RAM puncak ≤ 256 MB |

## 3. Ruang lingkup
**Termasuk**
- Manage template: nama, rasio (lebar × tinggi), logo watermark (dari Media Library), posisi (9 preset + koordinat %), skala, opacity, margin, aktif/nonaktif.
- Project media: nama, 1 foto produk (pilih dari Media Library atau unggah baru), daftar template yang dipilih.
- Generate PNG di server, satu file per template, otomatis masuk Media Library + tercatat di DB.
- Preview hasil, unduh per file, generate ulang, hapus project (file ikut terhapus).

**Di luar scope (v1)**
- Banyak foto dalam satu project (batch).
- Watermark teks/brand, frame, filter, shadow.
- Drag-and-drop posisi bebas dengan mouse (v1: 9 preset + input X/Y %).
- Publikasi otomatis ke Instagram/Facebook/TikTok.
- Penjadwalan, approval, multi-user workspace.
- Format selain PNG.

## 4. Aktor
| Aktor | Hak |
|---|---|
| Admin / Super Admin | Semua fitur (panel sudah membatasi `meta.requiresAdmin`) |
| Staff | Tidak ada akses |

## 5. Alur utama
1. Admin membuat template (sekali): pilih rasio, logo, posisi, skala, opacity → simpan.
2. Admin membuat project: unggah/pilih foto produk, pilih template (boleh banyak), simpan.
3. Admin klik **Generate**: panel memanggil API per template secara berurutan; server merender PNG dan menyimpannya.
4. Admin melihat hasil, mengunduh PNG, atau generate ulang bila template diubah.

## 6. Batasan & keputusan yang sudah disepakati
- **Render di server** (bukan browser), supaya hasil konsisten antar-device dan bisa diproses ulang.
- **Satu foto → banyak template** per project.
- Template mengatur **logo + posisi/ukuran/opacity** (tanpa teks).
- Server target: shared hosting cPanel/Passenger atau VPS kecil → mesin render **pure JavaScript (`jimp`)**, tanpa binary native; render **sekuensial**, satu template per request.
- Hasil HD: template menentukan dimensi output (default 1080 px sisi lebar, opsi sampai 2048 px).
- Penyimpanan file mengikuti pola Media Library (`public/uploads/...`) dan dicatat di tabel `Media`.

## 7. Risiko utama
| ID | Risiko | Mitigasi |
|---|---|---|
| RISK-01 | RAM server habis saat foto besar | Batas unggah 2 MB (middleware yang ada), render sekuensial, batas output 2048 px |
| RISK-02 | Proses render lama menahan request | Satu template per request + progres per kartu di UI; batas 8 template/project |
| RISK-03 | Template diubah setelah output dibuat | Output menyimpan snapshot konfigurasi template |
| RISK-04 | File hasil menumpuk | Hapus project = hapus file + baris `Media`; generate ulang menimpa output lama |

## 8. Asumsi
- `[ASUMSI]` Semua admin boleh melihat/mengubah semua template & project (tidak ada kepemilikan per user).
- `[ASUMSI]` Output PNG disimpan permanen sampai project dihapus; tidak ada retensi otomatis.
- `[ASUMSI]` Nama project dan template unik tidak diwajibkan.
- `[ASUMSI]` Logo watermark berformat PNG transparan (disarankan), tetapi JPG/WebP tetap diterima.
- `[ISI]` Target jumlah project per bulan dan batas kuota disk belum ditentukan.

## 9. Kriteria selesai (ringkas)
- Admin bisa membuat template dan melihat preview posisi watermark.
- Admin bisa membuat project dari 1 foto dan menghasilkan minimal 3 rasio berbeda sebagai PNG.
- Output muncul di Media Library dan bertahan setelah reload.
- Menghapus project membersihkan file dan record terkait.
- `npm run build` + `npm test` panel lulus; test API baru lulus.
