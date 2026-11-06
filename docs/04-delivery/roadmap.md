# Roadmap — Media Kreator

| Field | Isi |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-06 |
| Status | Terimplementasi (2026-11-06) |
| Sumber | prd-developer v1.0, architecture v1.0 |

## Fase & gerbang
| Fase | Isi | Keluaran | Gerbang |
|---|---|---|---|
| F0 — Fondasi API (0,5–1 hari) | `jimp`, 3 model, 3 migrasi, asosiasi | migrasi jalan & rollback bersih | app boot tanpa error |
| F1 — Template API + UI (1 hari) | service/controller/route template; panel list + form + preview | CRUD template | AC-01.1..01.3 |
| F2 — Project API + UI (1 hari) | CRUD project; workspace pilih foto & template | project `draft` tersimpan | AC-02.1..02.2 |
| F3 — Render (1–1,5 hari) | `mediaCreatorRenderService`, endpoint generate, lock, cleanup | PNG per template | AC-03.x, AC-04.x |
| F4 — Hasil & pembersihan (0,5 hari) | preview/unduh/hapus output, hapus project cascade | Media Library terisi | AC-05.x |
| F5 — Hardening & rilis (0,5 hari) | rate limit, test API/panel, dokumentasi, deploy | siap produksi | checklist keamanan |

Status 2026-11-06: F0–F4 selesai di dev (API + panel); F5 tersisa deploy ke server produksi/uji `jimp` di shared hosting.

Total estimasi: **4,5–5,5 hari kerja** satu developer.

## Urutan rilis
1. API dulu (migrasi + endpoint), deploy ke staging/produksi dengan `tmp/restart.txt`.
2. Panel menyusul (build `dist/` → cPanel). Panel lama tetap aman karena menu baru belum ada.
3. Uji 1 template + 1 project nyata, lalu aktifkan ke admin lain.

## Dependensi & risiko jadwal
| Risiko | Dampak | Rencana |
|---|---|---|
| `jimp` gagal install di server | F3 tertunda | Uji `npm install jimp@0.22.12` di server sebelum F1; alternatif: render di klien (ubah ADR-01) |
| RAM Passenger < 256 MB | render 2048 px gagal | Turunkan batas output ke 1440 px lewat validasi |
| Logo PNG sangat besar | render lambat | Batas upload 2 MB + peringatan di UI "disarankan < 500 KB" |
| Kualitas crop tidak sesuai harapan | revisi desain | v1 cover center; tambah opsi fokus crop di backlog |

## Backlog (di luar v1)
- Watermark teks/brand, frame, filter.
- Batch multi-foto.
- Posisi drag-and-drop.
- Duplikat template, template bawaan (seed 1:1, 3:4, 4:5, 9:16).
- Riwayat versi output & perbandingan.
- Kompresi otomatis/kuota disk.
