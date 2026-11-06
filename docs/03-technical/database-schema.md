# Skema Database — Media Kreator

| Field | Isi |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-06 |
| Status | Terimplementasi (2026-11-06) |
| DB | MySQL/MariaDB (Sequelize, repo `api`) |

## 1. `MediaCreatorTemplates`
| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | INTEGER PK AI | no | | |
| name | STRING(100) | no | | nama template |
| width | INTEGER | no | | lebar output (200–2048) |
| height | INTEGER | no | | tinggi output (200–2048) |
| watermark_media_id | INTEGER FK `Media.id` | yes | NULL | logo; NULL = tanpa watermark |
| watermark_position | STRING(20) | no | `bottom-right` | 9 preset + `custom` |
| watermark_x | DECIMAL(5,2) | yes | NULL | 0–100, hanya `custom` |
| watermark_y | DECIMAL(5,2) | yes | NULL | 0–100, hanya `custom` |
| watermark_scale | INTEGER | no | 18 | % lebar kanvas (5–100) |
| watermark_opacity | INTEGER | no | 80 | 0–100 |
| margin | INTEGER | no | 32 | px dari tepi (0–500) |
| is_active | BOOLEAN | no | true | |
| createdAt / updatedAt | DATETIME | no | | |

Index: `is_active`.

## 2. `MediaCreatorProjects`
| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | INTEGER PK AI | no | | |
| name | STRING(120) | no | | nama project |
| source_media_id | INTEGER FK `Media.id` | yes | NULL | foto produk; SET NULL bila media dihapus |
| status | ENUM(`draft`,`done`,`partial`) | no | `draft` | dihitung ulang saat generate |
| created_by | INTEGER FK `Users.id` | yes | NULL | admin pembuat |
| template_ids | JSON | yes | NULL | daftar ID template terpilih (maks 8) |
| createdAt / updatedAt | DATETIME | no | | |

Index: `createdAt`, `status`.

## 3. `MediaCreatorOutputs`
| Kolom | Tipe | Null | Default | Keterangan |
|---|---|---|---|---|
| id | INTEGER PK AI | no | | |
| project_id | INTEGER FK `MediaCreatorProjects.id` | no | | ON DELETE CASCADE |
| template_id | INTEGER FK `MediaCreatorTemplates.id` | yes | NULL | ON DELETE SET NULL |
| media_id | INTEGER FK `Media.id` | no | | file PNG hasil |
| template_name | STRING(100) | no | | nama saat render (snapshot) |
| width / height | INTEGER | no | | dimensi hasil |
| file_size | INTEGER | no | | byte |
| config | JSON | no | | snapshot konfigurasi template |
| createdAt / updatedAt | DATETIME | no | | |

Index unik: `(project_id, template_id)` — mencegah duplikat, dipakai untuk upsert.
Catatan: MySQL mengizinkan beberapa baris `NULL` pada `template_id`; output tanpa template hanya terjadi jika template dihapus (tidak digenerate ulang).

## 4. Relasi
```
Media 1 ──< MediaCreatorProjects (source_media_id)
Media 1 ──< MediaCreatorTemplates (watermark_media_id)
MediaCreatorProjects 1 ──< MediaCreatorOutputs (CASCADE)
MediaCreatorTemplates 1 ──< MediaCreatorOutputs (SET NULL)
Media 1 ──0..1 MediaCreatorOutputs (media_id)
Users 1 ──< MediaCreatorProjects (created_by)
```
Tidak ada perubahan pada tabel `Media` (hanya penambahan baris).

## 5. Migrasi
Tiga file CommonJS di `migrations/` (repo `api`), urutan:
1. `create-media-creator-templates`
2. `create-media-creator-projects`
3. `create-media-creator-outputs` (setelah 1 & 2)

Rollback: drop outputs → projects → templates. Tidak ada seed wajib; template awal (1:1, 3:4, 4:5) boleh dibuat manual lewat panel.

## 6. Estimasi ukuran
1 output PNG 1080 px ≈ 1,5–4 MB; 2048 px ≈ 4–10 MB. 30 project × 5 output ≈ 150–600 MB. `[ISI]` kuota disk belum ditentukan; sediakan pembersihan manual via hapus project.
