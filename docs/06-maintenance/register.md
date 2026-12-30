# Register Perubahan & Bug

| ID | Jenis | Ringkasan | Status | Tanggal | Dokumen terdampak |
|---|---|---|---|---|---|
| CR-0001 | Fitur baru | Media Kreator: template watermark + project + generate PNG multi-rasio | Selesai (F0–F4; F5 deploy menyusul) | 2026-11-06 | brief, prd-developer, prd-ai-agent, prd-design, architecture, database-schema, api-spec, security, roadmap, test-plan, deployment |
| CR-0002 | Fitur baru | Foto Toko: upload 3 sumber (Media Library/file/URL) + paging & filter galeri + detail/edit kategori | Selesai dev (uji Google nyata belum) | 2026-11-07 | `01-product/prd-google-business-photos.md`, STATE |
| CR-0003 | Fitur baru | Ledger keuangan panel: arus kas periode, filter buku kas, analisis produk, pembalikan beralasan | Selesai dev (deploy menyusul) | 2026-12-31 | `tasks/specs/financial-ledger-panel.md`, STATE |
| CR-0004 | Redesign | Sistem visual admin Obsidian & Lotus Gold, responsif dan aksesibel | Selesai di dev | 2026-12-31 | `tasks/specs/panel-visual-redesign.md`, STATE |
| CR-0005 | Penyempurnaan UX | Alur pencatatan transaksi harian yang mobile-first | Selesai di dev | 2026-12-31 | `tasks/specs/panel-visual-redesign.md`, STATE |
| CR-0006 | Penyempurnaan UX | Alur penjualan panel: order manual, pelanggan inline, status, dan invoice tersimpan | Selesai di dev | 2026-12-31 | `tasks/specs/order-sales-workflow.md`, STATE |
| CR-0007 | Penyempurnaan UX | Siklus invoice order online/manual dan status pengerjaan yang informatif | Selesai di dev | 2026-12-31 | `tasks/specs/order-sales-workflow.md`, API CR-0015 |

## CR-0001 — Media Kreator
- **Masalah:** pembuatan materi promosi produk masih manual di aplikasi eksternal, watermark tidak konsisten, hasil tidak terdokumentasi.
- **Perubahan:** modul baru di panel + endpoint baru di API untuk template, project, dan render PNG server-side.
- **Dampak:** tabel baru (3), endpoint baru (12), route panel baru (6), dependensi API baru (`jimp`).
- **Tidak berubah:** modul produk, media library existing, storefront.
- **Catatan implementasi (2026-11-06):**
  - `source_media_id` nullable (`ON DELETE SET NULL`) agar project tidak yatim saat foto dihapus dari Media Library.
  - Kolom `template_ids` (JSON) menyimpan pilihan template per project.
  - Mengganti foto sumber menghapus output lama dan mengembalikan status `draft` (bukan hanya menandai usang).
  - Hapus output menghapus baris output lebih dulu, lalu file + baris `Media`.
  - Test API memakai kanvas 240 px karena Jimp sangat lambat di sandbox Jest; render produksi 300 px terukur ±215 ms.
- **Verifikasi:** `api` 11/11 test lulus; `panel` 18/18 test lulus + build lulus; smoke API nyata lulus (upload → template → project → generate → hapus).

## CR-0002 — Foto Toko (Google Business)
- **Masalah:** upload hanya via URL publik; galeri memuat semua media tiap lokasi tanpa paging/filter; metadata & insight foto tidak dimanfaatkan.
- **Perubahan:** unggah dari Media Library/file/URL (bytes via `startUpload`+upload+`create`), kategori resmi lengkap + deskripsi, galeri per lokasi dengan paging/filter/sort/ringkasan, modal detail (insight, dimensi, atribusi), edit kategori (PATCH), refresh cache.
- **Dampak:** `api` — perluasan service/controller/route media (tanpa migrasi DB); `panel` — tulis ulang `GoogleBusinessPhotosView` + service/helper. Tanpa dependensi baru.
- **Tidak berubah:** skema DB, halaman Google Business lain, Media Library, storefront.
- **Spesifikasi & task:** `docs/01-product/prd-google-business-photos.md` (FR/AC, kontrak API, TASK-16..26).
- **Verifikasi (2026-11-07):** `api` test media 12/12 + `node --check`; `panel` 30/30 test + `npm run build` lulus.
- **Perbaikan (2026-11-07):** guard path Media Library diperluas ke `public/uploads` (output Media Kreator sebelumnya ditolak "Path media tidak valid"); pratinjau upload & gambar modal detail diperkecil.
- **Status:** selesai di dev; belum diuji ke lokasi Google nyata dan belum deploy.

## CR-0003 — Ledger Keuangan Panel
- **Masalah:** halaman keuangan masih memakai label/angka lama, tidak menampilkan laporan kas dan penjualan produk berdasarkan periode, serta memberi kesan neraca sebagai laporan tervalidasi.
- **Perubahan:** ringkasan periode kas dengan kategori dan saldo pos dana, analisis produk, buku kas terfilter/paginated, form metadata transaksi, pembalikan dengan alasan, dan ekspor PDF pendukung dengan disclaimer pajak.
- **Dampak:** panel — pembaruan composable, tipe, halaman ringkasan/buku kas, form modal, dan test; tidak menambah dependensi atau migrasi.
- **Tidak berubah:** API, storefront, routes yang sudah ada, maupun data historis transaksi.
- **Verifikasi (2026-12-31):** `npm test` 33/33 lulus; `npm run build` lulus.
- **Batasan:** PDF dan ringkasan adalah alat bantu operasional; klasifikasi dan kewajiban SPT harus divalidasi bersama petugas pajak/konsultan.

## CR-0004 — Redesign Visual Panel Admin
- **Masalah:** shell dan komponen panel masih dominan slate/rose, font kecil, dan jarak/target sentuh belum konsisten dengan identitas visual HappyBouquet.
- **Perubahan:** terapkan token warm ivory/putih, obsidian, emas teks kontras AA, tipografi sistem, target sentuh, permukaan kartu/form/tabel, shell desktop/mobile, login Indonesia tanpa gambar eksternal, dan pilihan dark mode yang tetap tersimpan.
- **Tidak berubah:** route, autentikasi/API, hak akses, alur data, dan logika bisnis.
- **Spesifikasi:** `tasks/specs/panel-visual-redesign.md`.
- **Verifikasi:** `npm test` dan `npm run build`; uji visual browser pada login desktop/mobile.

## CR-0005 — Pencatatan Transaksi Harian di Mobile
- **Masalah:** tombol catat dan aksi simpan tidak selalu mudah dijangkau saat buku kas serta formulir digunakan dari ponsel.
- **Perubahan:** tombol catat menetap di bawah layar ponsel, formulir menjadi layar penuh dengan header/footer aksi sticky, dan template cepat dipindahkan ke awal.
- **Tidak berubah:** desktop, validasi, payload, alur penyimpanan, API, route, dan hak akses.
- **Spesifikasi:** `tasks/specs/panel-visual-redesign.md`.
- **Verifikasi:** `npm test` 36/36 dan `npm run build` lulus; uji browser pada 390×844 dan 360×740 tanpa overflow, tombol simpan tetap terlihat saat form digulir.

## CR-0006 — Alur Penjualan Panel
- **Masalah:** order manual tidak dapat menambah pelanggan di alur yang sama; detail/list kurang jelas di ponsel; status UI menawarkan nilai yang ditolak API; invoice belum lunas tampak dapat diunduh dan nota cetak memakai alamat/telepon toko contoh.
- **Perubahan:** pencarian/pembuatan pelanggan inline, validasi jumlah bulat, daftar pesanan responsif dengan pencarian/filter server-side, label status terpisah untuk pengerjaan dan pembayaran, transisi status sesuai API, akses invoice PDF tersimpan setelah lunas, serta konfirmasi pelunasan order online.
- **Dampak:** panel — `OrderFormView`, `OrderListView`, `OrderDetailView`, `InvoiceListView`, `useOrder`, `invoiceService`, dan test terkait; tidak ada perubahan API, skema, atau dependensi.
- **Tidak berubah:** aturan harga dari server, satu produk per order manual, invoice reguler hanya setelah lunas, dan kontrak pelanggan (email wajib).
- **Batasan:** invoice PDF order online dan histori perubahan status belum didukung API; panel menyatakannya secara eksplisit, tidak membuat data/timeline palsu.
- **Spesifikasi:** `tasks/specs/order-sales-workflow.md`.
- **Verifikasi:** `npm test` 39/39 dan `npm run build` lulus; uji alur pada API/DB produksi tidak dilakukan.

## CR-0007 — Siklus Invoice dan Tahapan Pengerjaan
- **Perubahan:** invoice tersimpan tersedia untuk order reguler dan publik pada seluruh status pembayaran; detail order publik menyediakan akses invoice, sedangkan alur pengerjaan tetap membedakan pembayaran dari status produksi.
- **Spesifikasi lintas repo:** API CR-0015.
- **Verifikasi:** `InvoiceListView.spec.ts` 3/3 lulus; build panel lulus.
