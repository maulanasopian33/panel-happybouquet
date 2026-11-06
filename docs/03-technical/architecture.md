# Arsitektur — Media Kreator

| Field | Isi |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-06 |
| Status | Menunggu persetujuan |
| Sumber | brief v1.0, prd-developer v1.0 |
| Repo | panel (UI), api (data + render) |

## 1. Gambaran
```
Panel (Vue 3)                API (Express + Sequelize)              Storage
─────────────                ─────────────────────────              ───────
TemplateView  ──CRUD──────▶  /api/media-creator/templates
ProjectView   ──CRUD──────▶  /api/media-creator/projects
                  generate ▶  mediaCreatorController
                                └─ mediaCreatorRenderService (jimp)
                                     ├─ baca file sumber (Media)
                                     ├─ crop cover ke W×H
                                     ├─ tempel logo (posisi/skala/opacity)
                                     └─ tulis PNG → public/uploads/media-creator/{projectId}/
                                └─ catat Media + MediaCreatorOutput
ProjectView   ◀──preview───  /public/uploads/...
```

## 2. Keputusan teknis
| ID | Keputusan | Alasan |
|---|---|---|
| ADR-01 | Render di server | Konsisten antar-device, output bisa dibuat ulang, panel tidak dibebani gambar besar |
| ADR-02 | `jimp@0.22.12` (pure JS, CommonJS) | Aman di cPanel/Passenger tanpa binary native; API repo masih CommonJS |
| ADR-03 | Satu request = satu template | Menghindari timeout Passenger, progres per kartu, kegagalan terisolasi |
| ADR-04 | Render sekuensial dari klien | RAM puncak server rendah (satu gambar sekaligus) |
| ADR-05 | Output = baris `Media` | Otomatis muncul di Media Library, penghapusan file sudah ada polanya |
| ADR-06 | Snapshot JSON di output | Riwayat hasil tetap akurat walau template berubah |
| ADR-07 | Batas output 2048 px + sumber 2 MB | Menjaga RAM & disk di server rendah |

`jimp` 0.22 menyediakan `cover`, `resize`, `opacity`, `composite`, `quality`/`getBufferAsync('image/png')` — cukup, tanpa `sharp`.

## 3. Modul API
| File | Isi |
|---|---|
| `src/models/MediaCreatorTemplate.js` | model template |
| `src/models/MediaCreatorProject.js` | model project |
| `src/models/MediaCreatorOutput.js` | model output |
| `src/services/mediaCreatorTemplateService.js` | CRUD + validasi template |
| `src/services/mediaCreatorProjectService.js` | CRUD project + pembersihan file |
| `src/services/mediaCreatorRenderService.js` | geometri + render jimp |
| `src/controllers/mediaCreatorController.js` | HTTP, validasi zod, envelope response |
| `src/routes/mediaCreatorRoutes.js` | daftar endpoint |
| `database/migrations/…-create-media-creator*.js` | 3 migrasi |

Registrasi route di `src/app.js`: `app.use('/api/media-creator', mediaCreatorRoutes)`.
Asosiasi di `src/models/index.js`: Project→Media (source), Project→Output, Output→Template, Output→Media (result), Template→Media (watermark).

## 4. Alur render (detail)
1. Ambil project + `source_media_id`; ambil template; validasi keduanya ada & tipe file gambar.
2. Baca sumber dengan `Jimp.read(absPath)`, `cover(width, height)` (crop tengah, tanpa distorsi).
3. Jika ada watermark: `Jimp.read(logo)`, `resize` lebar = `round(width × scale/100)`, `opacity(opacity/100)`.
4. Hitung posisi jangkar kiri-atas:
   - preset → `margin` dari tepi sesuai 9 titik;
   - `custom` → `x% × (width − logoWidth)`, `y% × (height − logoHeight)`;
   - clamp 0..(kanvas − logo).
5. `composite(logo, x, y)`; tulis PNG ke `public/uploads/media-creator/{projectId}/{timestamp}-{slugTemplate}.png`.
6. Upsert output: hapus output lama untuk (project, template) + file/Media lama, lalu buat baris `Media` + `MediaCreatorOutput` dengan snapshot.
7. Kegagalan di tengah → hapus file parsial, kembalikan 500 dengan pesan template yang gagal.

## 5. Strategi server rendah
| Batas | Nilai |
|---|---|
| Ukuran foto sumber | 2 MB (middleware upload existing) |
| Dimensi output | 200–2048 px per sisi |
| Template per project | 8 |
| Render bersamaan | 1 (klien mengirim berurutan) |
| Timeout internal | `Promise.race` 30 detik per render → 504 |
| Rate limit generate | 30 request/menit per user |
| Pembersihan | hapus file bila render gagal atau output diganti |

`jimp` mendekode gambar penuh ke RGBA (~4 byte/px). Foto 2 MB biasanya ≤ 4000 px; satu gambar 12 MP ≈ 48 MB → masih aman untuk RAM 256 MB karena hanya satu render aktif.

## 6. Penanganan kegagalan
| Kondisi | Perilaku |
|---|---|
| Sumber hilang dari disk | 404 "Foto sumber tidak ditemukan", tidak ada file tersisa |
| Logo hilang | render tanpa logo + `warning` di respons (template tetap valid) |
| Disk penuh / tulis gagal | 500, file parsial dihapus |
| Dua generate bersamaan untuk project sama | kunci in-memory per `projectId`; request kedua 409 |
| Timeout | 504, file parsial dihapus |

Kunci in-memory cukup karena produksi berjalan satu proses Node (Passenger). Bila kelak multi-instance, ganti ke lock Redis (`ioredis` sudah ada).

## 7. UI panel
| File | Isi |
|---|---|
| `src/services/mediaCreatorService.ts` | panggilan API (pakai `apiJson`) |
| `src/composables/useMediaCreator.ts` | state + aksi template/project/generate |
| `src/views/media-creator/MediaCreatorProjectListView.vue` | daftar project |
| `src/views/media-creator/MediaCreatorProjectView.vue` | buat/edit project + pilih template + hasil |
| `src/views/media-creator/MediaCreatorTemplateListView.vue` | daftar template |
| `src/views/media-creator/MediaCreatorTemplateFormView.vue` | form + preview overlay |

Reuse: `MediaPicker.vue` untuk logo & foto sumber, `mediaService.upload` untuk unggah foto baru, `useToast`, `ConfirmModal`, `PageHeader`, `EmptyState`, `getMediaUrl`.

## 8. Yang TIDAK diubah
- Modul produk, storefront, `mediaService` existing, tabel `Media`.
- Autentikasi cookie httpOnly (`apiFetch` + `X-Requested-With`) — endpoint baru tetap `authenticateToken` + `adminOnly`.
- Tidak menambah library frontend.
