# PanelHappyBouquet — STATE

Diperbarui: 2026-11-07 | Tahap: **Media Kreator F0–F4 selesai di dev + unit test render; F5 (deploy & uji server) belum** | Versi dokumen: 1.2

> Bukan log. Timpa tiap sesi; riwayat ada di register, changelog, dan git.

## Langkah berikutnya (maks. 5)
1. Deploy API ke server: jalankan 3 migrasi `db:migrate`, uji `npm install`/render `jimp` di Passenger (gerbang utama shared hosting).
2. Deploy panel (`npm run build` → `dist/`) dan uji 1 template + 1 project nyata dari panel produksi.
3. Tentukan kuota disk/retensi output (`[ISI]`) dan apakah `staff` boleh generate.
4. Aktifkan fitur ke admin lain setelah render produksi terbukti stabil.

## Posisi sekarang
- **F0–F4 selesai**: 3 model + 3 migrasi (sudah dijalankan di DB dev), `jimp@0.22.12`, service template/project/render, controller zod, route `/api/media-creator`, rate limit generate 30/menit, lock per project (409).
- **Panel selesai**: halaman daftar template, form template + preview, daftar project, workspace (foto, unggah, pilih template, generate berurutan, status per template, hasil, preview/unduh/hapus), route admin, sidebar Katalog → Media.
- **Verifikasi dev**: `api` test `tests/mediaCreator.test.js` 11/11 lulus (±86 s, `--runInBand`) dan unit test render `tests/mediaCreatorRender.test.js` 22/22 lulus (±20 s: 9 posisi, custom clamp, path guard, timeout 504, dimensi PNG, logo hilang); `panel` `npm test` 18/18 lulus dan `npm run build` lulus; smoke API nyata (login → upload → template → project → generate) 215 ms untuk 300×300, cleanup bersih.
- **Dokumen diselaraskan dengan implementasi**: `source_media_id` nullable (SET NULL), kolom `template_ids` JSON, ganti foto sumber menghapus output lama (BR-11), path migrasi `migrations/`, jumlah endpoint 12 + 6 route panel.

## Keputusan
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
