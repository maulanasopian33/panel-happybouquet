# PRD AI Agent — Media Kreator

| Field | Isi |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-06 |
| Status | Terimplementasi (2026-11-06) |
| Sumber | brief v1.0, prd-developer v1.0, architecture v1.0, api-spec v1.0 |
| Repo | `panel` = PanelHappyBouquet, `api` = ../api/api-happyBouquet |

## Konteks wajib dibaca agent
- `panel/AGENTS.md`, `api/AGENTS.md` (konvensi masing-masing; commit terpisah per repo).
- `panel/docs/03-technical/architecture.md` dan `api-spec.md`.
- Pola yang harus diikuti: `panel/src/lib/apiFetch.ts` (semua request), `panel/src/services/mediaService.ts` (service), `api/src/services/productService.js` (service + zod di controller), `api/src/middlewares/authMiddleware.js`, `api/src/utils/response.js`.

## Jangan ubah
- Skema/tabel `Media`, `Product`, auth, storefront.
- `axios`/`auth.store.ts`, `DefaultLayout` selain penambahan menu.
- Format envelope respons API.
- Jangan menambah dependensi panel. API hanya boleh menambah `jimp@0.22.12`.

## Urutan tugas

| ID | Tugas | File utama | Verifikasi |
|---|---|---|---|
| TASK-01 | Tambah dependensi `jimp@0.22.12` (api) | `api/package.json` | `npm install` sukses, `node -e "require('jimp')"` |
| TASK-02 | Model + asosiasi 3 tabel | `api/src/models/MediaCreator{Template,Project,Output}.js`, `models/index.js` | `npm run build` api (echo) + boot app tanpa error |
| TASK-03 | Migrasi 3 tabel | `api/database/migrations/*media-creator*` | `npx sequelize-cli db:migrate` lalu rollback |
| TASK-04 | Service template (CRUD + validasi referensi Media) | `api/src/services/mediaCreatorTemplateService.js` | test API TASK-09 |
| TASK-05 | Service project (CRUD + cascade file/Media) | `api/src/services/mediaCreatorProjectService.js` | test API TASK-09 |
| TASK-06 | Service render jimp + geometri posisi | `api/src/services/mediaCreatorRenderService.js` | unit test geometri (`tests/mediaCreatorRender.test.js`) |
| TASK-07 | Controller + zod + route + mount | `api/src/controllers/mediaCreatorController.js`, `routes/mediaCreatorRoutes.js`, `app.js` | test API |
| TASK-08 | Rate limit + lock generate | controller/service | test manual 2 request paralel → 409 |
| TASK-09 | Test API (template CRUD, project CRUD, generate 1:1 & tanpa watermark, hapus project) | `api/tests/mediaCreator.test.js` | `npx jest tests/mediaCreator.test.js --runInBand` |
| TASK-10 | Service + composable panel | `panel/src/services/mediaCreatorService.ts`, `panel/src/composables/useMediaCreator.ts`, `panel/src/types/mediaCreator.ts` | `npm run build` panel |
| TASK-11 | View template (list + form + preview overlay) | `panel/src/views/media-creator/MediaCreatorTemplate*.vue` | build + cek manual AC-01.1..01.3 |
| TASK-12 | View project (list + workspace + hasil) | `panel/src/views/media-creator/MediaCreatorProject*.vue` | build + cek manual AC-02..AC-05 |
| TASK-13 | Route + menu sidebar | `panel/src/router/index.ts`, `layouts/DefaultLayout.vue` | route kebuka, guard admin |
| TASK-14 | Test panel untuk service/composable | `panel/tests/useMediaCreator.spec.ts` | `npm test` |
| TASK-15 | Dokumentasi selesai: changelog, STATE, register | `panel/changelog.txt`, `panel/docs/STATE.md`, `panel/docs/06-maintenance/register.md` | review |

## Aturan implementasi
1. **Render** (`mediaCreatorRenderService.js`):
   - `renderOutput({ projectId, project, template, sourcePath, watermarkPath, outAbsPath })`.
   - `Jimp.read(sourcePath)` → `cover(width, height)`.
   - Logo: `resize({ w: round(width * scale/100) })`, `opacity(opacity/100)`.
   - Posisi preset: margin dari tepi; custom: `x% * (width - logoW)`, `y% * (height - logoH)`; clamp.
   - `getBufferAsync(Jimp.MIME_PNG)` → `fs.promises.writeFile`.
   - Ekspor fungsi murni `computePosition({ position, margin, canvasW, canvasH, logoW, logoH, x, y })` agar mudah diuji.
2. **Nama file**: `Date.now() + '-' + slug(template.name) + '.png'`; direktori `public/uploads/media-creator/{projectId}/` dibuat `mkdir -p`.
3. **Baris Media hasil**: `originalName` = `${project.name} - ${template.name}.png`, `alt` sama, `path` relatif.
4. **Upsert output**: cari `(project_id, template_id)`; bila ada → hapus file & Media lama, update baris; bila tidak → create.
5. **Status project**: hitung ulang setelah generate (`draft` bila 0 output, `done` bila semua template terpilih punya output, selain itu `partial`).
6. **Panel**: ikuti pola `useProduct` (ref state + try/catch + toast). Generate berurutan `for (const t of templates) await generate(t.id)`; kumpulkan hasil/gagal, jangan `Promise.all`.
7. **Preview overlay template**: skala tampilan = lebar kotak / `width`; overlay logo memakai persentase, tanpa render server.
8. Teks UI & komentar kode dalam Bahasa Indonesia.

## Definisi selesai
- Semua AC di `prd-developer.md` bisa dibuktikan manual.
- `panel`: `npm run build` lulus, `npm test` lulus.
- `api`: `npx jest tests/mediaCreator.test.js --runInBand` lulus; `npm test` penuh tidak wajib.
- Tidak ada file tersisa di `public/uploads/media-creator/` setelah project dihapus.
- `panel/changelog.txt` + `docs/STATE.md` + register diperbarui; commit terpisah per repo.
