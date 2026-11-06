# Deployment Guide — Media Kreator

| Field | Isi |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-06 |
| Target | cPanel + Passenger (produksi existing) |
| Sumber | api/AGENTS.md bagian Deployment |

## 1. Prasyarat
- Node versi sama dengan produksi saat ini; `jimp@0.22.12` pure JS (tidak butuh build tools).
- Direktori `public/uploads/` writable oleh user aplikasi.
- Akses SSH/cPanel untuk migrasi dan restart Passenger.

## 2. API (`api-happyBouquet`)
1. Tambah `jimp@0.22.12` ke `dependencies`, jalankan `npm install` (lokal) dan pastikan `package-lock.json` ikut.
2. Buat 3 migrasi; jalankan **manual** (migrasi otomatis saat startup dikomentari):
   ```bash
   npx sequelize-cli db:migrate --env production   # .sequelizerc.prod
   ```
   Cek rollback di staging: `db:migrate:undo` tiga kali.
3. Pastikan folder `public/uploads/media-creator` dibuat otomatis saat render (`mkdir -p`). Permission default 755/775 mengikuti folder `media` yang sudah ada.
4. Daftarkan route di `src/app.js` lalu deploy seperti biasa (tag `v*` → rsync + `tmp/restart.txt`) atau `.cpanel.yml`.
5. Verifikasi setelah restart:
   ```bash
   curl -i https://api.happybouquet.web.id/api/media-creator/templates   # 401 tanpa login
   ```
6. Uji 1 render nyata dan cek ukuran file + durasi di log.

## 3. Panel (`PanelHappyBouquet`)
1. `npm run build` (vue-tsc + vite) — pastikan lulus.
2. Unggah isi `dist/` + `.htaccess` ke `happy-bouquet/panel` seperti deploy existing.
3. Tidak ada env baru; memakai `VITE_API_URL` yang sudah ada dan proxy `/public` di dev.
4. Verifikasi: buka `/media-creator`, buat template & project, generate, refresh halaman.

## 4. Setelah rilis
- Pantau `public/uploads/media-creator/` (ukuran disk) dan waktu respons `/generate` di log.
- Bila render > 10 detik atau RAM mendekati batas, turunkan `width/height` maksimum template ke 1440.
- Backup: file upload ikut backup `public/uploads`; tabel baru ikut dump MySQL.

## 5. Rollback
1. Panel: kembalikan `dist/` versi sebelumnya (menu hilang, data aman).
2. API: revert route + `npm install`, restart Passenger.
3. DB: `db:migrate:undo` (outputs → projects → templates) **hanya** bila ingin membuang data fitur; baris `Media` hasil render perlu dibersihkan manual bila migrasi di-undo.
