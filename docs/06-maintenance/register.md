# Register Perubahan & Bug

| ID | Jenis | Ringkasan | Status | Tanggal | Dokumen terdampak |
|---|---|---|---|---|---|
| CR-0001 | Fitur baru | Media Kreator: template watermark + project + generate PNG multi-rasio | Selesai (F0–F4; F5 deploy menyusul) | 2026-11-06 | brief, prd-developer, prd-ai-agent, prd-design, architecture, database-schema, api-spec, security, roadmap, test-plan, deployment |

## CR-0001 — Media Kreator
- **Masalah:** pembuatan materi promosi produk masih manual di aplikasi eksternal, watermark tidak konsisten, hasil tidak terdokumentasi.
- **Perubahan:** modul baru di panel + endpoint baru di API untuk template, project, dan render PNG server-side.
- **Dampak:** tabel baru (3), endpoint baru (11), route panel baru (6), dependensi API baru (`jimp`).
- **Tidak berubah:** modul produk, media library existing, storefront.
- **Catatan implementasi (2026-11-06):**
  - `source_media_id` nullable (`ON DELETE SET NULL`) agar project tidak yatim saat foto dihapus dari Media Library.
  - Kolom `template_ids` (JSON) menyimpan pilihan template per project.
  - Mengganti foto sumber menghapus output lama dan mengembalikan status `draft` (bukan hanya menandai usang).
  - Hapus output menghapus baris output lebih dulu, lalu file + baris `Media`.
  - Test API memakai kanvas 240 px karena Jimp sangat lambat di sandbox Jest; render produksi 300 px terukur ±215 ms.
- **Verifikasi:** `api` 10/10 test lulus; `panel` 18/18 test lulus + build lulus; smoke API nyata lulus (upload → template → project → generate → hapus).
