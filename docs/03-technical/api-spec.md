# API Spec — Media Kreator

| Field | Isi |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-06 |
| Base URL | `/api/media-creator` |
| Auth | Cookie `hb_token` + header `X-Requested-With: XMLHttpRequest`; role `admin`/`super_admin` |
| Envelope | `{ "status": true, "message": "...", "data": ... }` (pola `utils/response`) |

## 1. Template

### API-01 `GET /templates`
Query: `?active=true` (opsional), `?page`, `?limit`.
Respons `data`: `{ templates: Template[], pagination: { total, page, limit, totalPages } }`.

### API-01b `GET /templates/:id`
200 + objek template. 404 bila tidak ada. Dipakai halaman edit panel.

### API-02 `POST /templates`
Body JSON:
```json
{
  "name": "Feed Instagram 1:1",
  "width": 1080,
  "height": 1080,
  "watermark_media_id": 12,
  "watermark_position": "bottom-right",
  "watermark_x": null,
  "watermark_y": null,
  "watermark_scale": 18,
  "watermark_opacity": 80,
  "margin": 32,
  "is_active": true
}
```
201 + objek template. 422 bila validasi gagal (zod).

### API-03 `PUT /templates/:id`
Body sama (parsial diperbolehkan). 200 + template. 404 bila tidak ada.

### API-04 `DELETE /templates/:id`
200. Output lama tetap ada (`template_id` jadi NULL).

## 2. Project

### API-05 `GET /projects`
Query: `?page`, `?limit`, `?status`, `?q` (cari nama).
Respons: `{ projects: Project[], pagination: {...} }`, tiap project menyertakan `sourceMedia` dan seluruh `outputs` (beserta `media`).

### API-06 `POST /projects`
```json
{ "name": "Rose Bouquet - Promo Nov", "source_media_id": 34, "template_ids": [1, 2, 3] }
```
201 + project (`status: "draft"`). `template_ids` maksimal 8, hanya template aktif, minimal 1.

### API-07 `GET /projects/:id`
200 + project + semua output + `selectedTemplateIds`.
404 bila tidak ada.

### API-08 `PUT /projects/:id`
Body: `name`, `source_media_id`, `template_ids`. Mengubah `source_media_id` menghapus output lama + baris Media hasil dan mengembalikan `status` ke `draft` (foto baru membuat hasil lama tidak relevan).

### API-09 `DELETE /projects/:id`
200. Menghapus output + file PNG + baris `Media` hasil render. Foto sumber & logo tidak dihapus.

## 3. Generate

### API-10 `POST /projects/:id/generate`
```json
{ "template_id": 2 }
```
- Render satu template (sinkron, target ≤ 8 detik).
- 200:
```json
{
  "status": true,
  "message": "Output berhasil dibuat",
  "data": {
    "id": 91,
    "project_id": 7,
    "template_id": 2,
    "template_name": "Story 9:16",
    "width": 1080,
    "height": 1920,
    "file_size": 1843200,
    "media": { "id": 210, "path": "public/uploads/media-creator/7/story-9x16-1730000000.png" },
    "config": { "width": 1080, "height": 1920, "watermark_position": "bottom-center", "...": "..." },
    "warning": null
  }
}
```
- 404 project/template/sumber tidak ada.
- 409 generate lain sedang berjalan untuk project yang sama.
- 422 `template_id` bukan milik project atau template nonaktif.
- 504 render melewati 30 detik.
- 500 kegagalan render; file parsial dihapus.

### API-11 `DELETE /projects/:id/outputs/:outputId`
200. Menghapus output + file + baris `Media`. Digunakan tombol hapus hasil.

## 4. Status & error
| Kode | Arti |
|---|---|
| 200/201 | sukses |
| 401/403 | belum login / bukan admin |
| 404 | resource tidak ditemukan |
| 409 | generate bersamaan |
| 422 | validasi (termasuk > 8 template, template nonaktif) |
| 429 | rate limit generate (30/menit) |
| 500 | render gagal |
| 504 | render timeout |

Format error: `{ "status": false, "message": "…", "errors": [...]? }`.

## 5. Contoh klien (panel)
```
POST /media-creator/projects/7/generate  { template_id: 2 }
```
Dipanggil berurutan untuk tiap template; UI menampilkan progres per kartu.
