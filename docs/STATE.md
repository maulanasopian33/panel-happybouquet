# PanelHappyBouquet — STATE

Diperbarui: 2026-11-06 | Tahap: **Media Kreator — perencanaan selesai, menunggu persetujuan** | Versi dokumen: 1.0

> Bukan log. Timpa tiap sesi; riwayat ada di register, changelog, dan git.

## Langkah berikutnya (maks. 5)
1. User menyetujui brief/PRD Media Kreator (`docs/00-brief/project-brief.md`).
2. F0: uji `npm install jimp@0.22.12` di server produksi (gerbang risiko shared hosting).
3. F0–F1: model + migrasi + CRUD template (API), lalu UI template (panel).
4. F2–F3: project + render PNG + generate per template.
5. F4–F5: hasil/unduh/hapus, hardening, test, deploy.

## Posisi sekarang
- Dokumentasi fitur lengkap dibuat: brief, PRD developer, PRD AI agent, PRD design, architecture, database, API spec, security, roadmap, test plan, deployment.
- Belum ada kode fitur yang ditulis. Repo panel bersih (commit terakhir `0e77c63` sinkronisasi produk-API).
- Keputusan kunci: render **server-side** dengan `jimp` (pure JS), **1 foto → banyak template**, watermark logo + 9 posisi/kustom %, output PNG 1080–2048 px, **satu request per template**.

## Keputusan
- 2026-11-06: Media Kreator memakai pipeline app-docs; dokumen fitur disimpan di repo panel, kontrak API tetap milik repo `api`.
- 2026-11-06: Generate per template (bukan batch satu request) untuk aman di Passenger/shared hosting.
- 2026-11-06: Output dicatat sebagai baris `Media` agar muncul di Media Library dan bisa dipakai modul lain.
- 2026-11-06: Template menyimpan snapshot konfigurasi di setiap output agar hasil lama tidak berubah saat template diedit.

## Terbuka
- `[ISI]` Kuota disk / retensi output belum ditentukan.
- `[ISI]` Apakah staff boleh generate (saat ini: admin saja).
- `[ASUMSI]` Mengganti foto sumber menandai project `draft` tetapi tidak menghapus output lama.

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
