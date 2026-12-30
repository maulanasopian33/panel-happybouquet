# PanelHappyBouquet — STATE

Diperbarui: 2026-12-31 | Tahap: **CR-0006 Alur penjualan panel selesai di dev; CR-0005 UX mobile buku kas selesai di dev; CR-0004 Redesign visual panel selesai di dev; CR-0003 ledger keuangan selesai di dev; CR-0002 Foto Toko menunggu uji Google nyata/deploy; Media Kreator F0–F4 selesai di dev** | Versi dokumen: 1.8

> Bukan log. Timpa tiap sesi; riwayat ada di register, changelog, dan git.

## Langkah berikutnya (maks. 5)
1. Uji CR-0006 di staging: pelanggan baru, order manual, konfirmasi pembayaran, perubahan tahap, dan unduh invoice PDF.
2. Uji CR-0002 ke lokasi Google nyata (unggah Media Library/file/URL, filter+paging, edit kategori, hapus, cek atribusi) lalu deploy `api` + `panel`.
3. Deploy API Media Kreator: jalankan 3 migrasi `db:migrate`, uji `npm install`/render `jimp` di Passenger (gerbang utama shared hosting).
4. Deploy panel (`npm run build` → `dist/`) dan uji 1 template + 1 project nyata dari panel produksi.
5. Tentukan kuota disk/retensi output (`[ISI]`) dan apakah `staff` boleh generate.

## Posisi sekarang
- **CR-0004 Redesign Visual Panel selesai di dev**: token ivory/obsidian/lotus gold, gaya kartu/form/tabel, font sistem, target sentuh, fokus terlihat, shell drawer desktop/mobile, login lokal tanpa font/gambar eksternal, dan mode terang default dengan pilihan tema tersimpan. Perilaku route/data tidak berubah.
- **CR-0005 UX Mobile Buku Kas selesai di dev**: tombol catat transaksi mudah dijangkau di bawah layar, form layar penuh dengan aksi simpan tetap terlihat, dan template cepat tampil sebelum kolom utama. Validasi, payload, dan desktop tetap.
- **CR-0006 Alur Penjualan Panel selesai di dev**: order manual memilih/membuat pelanggan inline, daftar mendukung pencarian/filter server-side dan kartu mobile, detail membatasi status ke kontrak API serta menggunakan invoice tersimpan, dan pembayaran order online dapat dilunasi dari detail. Tidak ada perubahan API atau skema.
- **Batasan CR-0006**: invoice order online dan histori perubahan status belum didukung API; panel tidak menawarkan PDF untuk order online dan tidak mengklaim menyediakan timeline. Email pelanggan tetap wajib sesuai kontrak.
- **Verifikasi CR-0006**: 39/39 test panel dan build lulus; uji alur terhadap API/DB produksi tidak dilakukan.
- **CR-0002 (Foto Toko) selesai di dev**: panel `/google-business/photos` mendukung upload Media Library/file/URL (bytes via startUpload+upload+create), kategori resmi + deskripsi, validasi foto, galeri per lokasi dengan ringkasan/filter/sort/paging 12–24–48, detail + insight + atribusi, edit kategori (kecuali cover/profil), hapus, refresh cache. API: list/filter/paging server (cache 10 menit, maks 2.500 item), detail, upload multipart, patch kategori, rate limit 10/menit, guard path Media Library. Tanpa migrasi/dependensi baru.
- **Verifikasi CR-0002**: `api` `tests/googleBusinessMedia.test.js` 12/12 lulus; `panel` 30/30 test lulus + `npm run build` lulus. Uji ke lokasi Google nyata belum.
- **Perbaikan CR-0002 (2026-11-07)**: guard path diperluas ke `public/uploads` (Media Kreator bisa dipilih), pratinjau upload & gambar modal detail diperkecil.
- **F0–F4 Media Kreator selesai**: 3 model + 3 migrasi (sudah dijalankan di DB dev), `jimp@0.22.12`, service template/project/render, controller zod, route `/api/media-creator`, rate limit generate 30/menit, lock per project (409).
- **Panel selesai**: halaman daftar template, form template + preview, daftar project, workspace (foto, unggah, pilih template, generate berurutan, status per template, hasil, preview/unduh/hapus), route admin, sidebar Katalog → Media.
- **Verifikasi dev**: `api` test `tests/mediaCreator.test.js` 11/11 lulus (±86 s, `--runInBand`) dan unit test render `tests/mediaCreatorRender.test.js` 22/22 lulus (±20 s: 9 posisi, custom clamp, path guard, timeout 504, dimensi PNG, logo hilang); `panel` `npm test` 18/18 lulus dan `npm run build` lulus; smoke API nyata (login → upload → template → project → generate) 215 ms untuk 300×300, cleanup bersih.
- **Dokumen diselaraskan dengan implementasi**: `source_media_id` nullable (SET NULL), kolom `template_ids` JSON, ganti foto sumber menghapus output lama (BR-11), path migrasi `migrations/`, jumlah endpoint 12 + 6 route panel.
- **CR-0003 Ledger Keuangan selesai di dev**: panel menampilkan arus kas per periode, rincian kategori, saldo pos dana, dan penjualan per produk; buku kas mendukung filter/pagination, metadata transaksi, serta pembalikan dengan alasan. PDF menyatakan bukan dokumen SPT final. Verifikasi panel: 34/34 test lulus dan build lulus.

## Keputusan
- 2026-12-31: Panel memakai 80/15/5 warm ivory/obsidian/lotus gold, teks emas gelap di permukaan terang, font sistem tanpa CDN, dan tema terang saat preferensi belum disetel.
- 2026-12-31: Alur buku kas ponsel menempatkan aksi catat di jangkauan ibu jari; formulir memakai layar penuh, header/footer sticky, dan template cepat di awal.
- 2026-12-31: Alur penjualan panel mengikuti kontrak API yang ada; invoice order reguler memakai PDF tersimpan setelah lunas, sementara invoice online dan histori status menunggu dukungan backend.
- 2026-11-07: Foto Toko (CR-0002) memakai bytes upload (`startUpload` → upload → `create` dataRef) untuk Media Library/file; URL publik tetap sebagai mode lanjutan. Paging/filter/sort dihitung di server dari data lengkap + cache 10 menit.
- 2026-12-31: Dashboard keuangan panel memisahkan arus kas rentang tanggal dari akumulasi laba historis dan memberi batasan bahwa laporan bukan SPT final atau neraca tervalidasi.
- 2026-11-06: Media Kreator memakai pipeline app-docs; dokumen fitur disimpan di repo panel, kontrak API tetap milik repo `api`.
- 2026-11-06: Generate per template (bukan batch satu request) untuk aman di Passenger/shared hosting.
- 2026-11-06: Output dicatat sebagai baris `Media` agar muncul di Media Library dan bisa dipakai modul lain.
- 2026-11-06: Template menyimpan snapshot konfigurasi di setiap output agar hasil lama tidak berubah saat template diedit.
- 2026-11-06: Render memakai `jimp` murni JS (tanpa native binary) dan mengembalikan PNG selesai; panel tidak memproses gambar.
- 2026-11-06: Hapus output = hapus baris output lebih dulu, lalu file + baris `Media` (aman untuk FK yang tidak selalu CASCADE).

## Terbuka
- `[ISI]` Kuota disk / retensi output belum ditentukan.
- `[ISI]` Apakah staff boleh generate (saat ini API: `admin`, `super_admin`).
- `[RISIKO]` `jimp` belum diuji di server produksi/shared hosting; RAM Passenger < 256 MB dapat membatasi output 2048 px.
- `[CATATAN]` Test API memakai template 240 px karena Jimp sangat lambat di sandbox Jest; produksi 1080 px terukur ±0,2–0,5 s.

## Peta ID → dokumen
| Kebutuhan | Dokumen |
|---|---|
| Tujuan, scope, risiko | `docs/00-brief/project-brief.md` |
| Aturan bisnis, FR, AC | `docs/01-product/prd-developer.md` |
| Tugas implementasi | `docs/01-product/prd-ai-agent.md` |
| Layar & komponen | `docs/02-design/prd-design.md` |
| Arsitektur & render | `docs/03-technical/architecture.md` |
| Tabel & migrasi | `docs/03-technical/database-schema.md` |
| Endpoint | `docs/03-technical/api-spec.md` |
| Keamanan | `docs/03-technical/security-checklist.md` |
| Jadwal | `docs/04-delivery/roadmap.md` |
| Pengujian | `docs/04-delivery/test-plan.md` |
| Deploy | `docs/04-delivery/deployment-guide.md` |
| CR/bug | `docs/06-maintenance/register.md` |
| Rencana Foto Toko (CR-0002) | `docs/01-product/prd-google-business-photos.md` |
