# Register Perubahan & Bug

| ID | Jenis | Ringkasan | Status | Tanggal | Dokumen terdampak |
|---|---|---|---|---|---|
| CR-0001 | Fitur baru | Media Kreator: template watermark + project + generate PNG multi-rasio | Terbuka (rencana) | 2026-11-06 | brief, prd-developer, prd-ai-agent, prd-design, architecture, database-schema, api-spec, security, roadmap, test-plan, deployment |

## CR-0001 — Media Kreator
- **Masalah:** pembuatan materi promosi produk masih manual di aplikasi eksternal, watermark tidak konsisten, hasil tidak terdokumentasi.
- **Perubahan:** modul baru di panel + endpoint baru di API untuk template, project, dan render PNG server-side.
- **Dampak:** tabel baru (3), endpoint baru (9), route panel baru (4), dependensi API baru (`jimp`).
- **Tidak berubah:** modul produk, media library existing, storefront.
