# Test Plan — Media Kreator

| Field | Isi |
|---|---|
| Versi | 1.1 |
| Tanggal | 2026-11-07 |
| Sumber | prd-developer v1.0 |
| Tingkat default | L2 (test file terdampak) + L3 sebelum rilis |

## 1. Otomatis

### API (`api`, Jest + Supertest, `--runInBand`)
File: `tests/mediaCreator.test.js`
| Kasus | Menutup |
|---|---|
| POST template valid → 201; invalid width/scale → 422 | AC-01.1, AC-01.2 |
| GET template `?active=true` hanya aktif | AC-02.2 |
| POST project dengan 9 template → 422 | AC-06.1 |
| Generate 1:1 → file ada, `Media` + output tercatat, dimensi 1080×1080 | AC-03.1, AC-04.1 |
| Generate template tanpa watermark → sukses, file ada | AC-04.2 |
| Generate ulang template sama → jumlah output tetap 1, file lama terhapus | AC-03.3 |
| Hapus project → output, Media, dan file hilang; sumber tetap | AC-05.1 |
| DELETE output project lain → 404 | Keamanan IDOR |

File: `tests/mediaCreatorRender.test.js` (unit, tanpa DB)
| Kasus | Harapan |
|---|---|
| 9 preset lengkap | koordinat sesuai tabel |
| preset tak dikenal | jatuh ke bottom-right |
| custom 50/90 | posisi proporsional terhadap ruang sisa |
| custom di luar 0–100 | dijepit ke tepi kanvas |
| logo lebih besar dari kanvas | clamp 0 (tidak negatif) |
| `resolveUploadPath` | tolak path di luar `public/uploads` |
| `withTimeout` | selesai tepat waktu / lempar 504 |
| `renderImage` | PNG sesuai rasio template |
| `renderImage` logo hilang | sukses + warning tanpa logo |

### Panel (`panel`, Vitest)
File: `tests/useMediaCreator.spec.ts` (mock `global.fetch`, pola `tests/useProduct.spec.ts`)
| Kasus | Harapan |
|---|---|
| `fetchTemplates({active:true})` | URL mengandung `active=true`, data terisi |
| `generateOutput(projectId, templateId)` | body `{template_id}`, hasil dikembalikan |
| `generate` gagal | error dilempar, state `loading` kembali false |
| `deleteProject` | memanggil DELETE dan memuat ulang daftar |

## 2. Manual (wajib sebelum rilis)
| Langkah | Menutup |
|---|---|
| Buat template 1:1 (logo bottom-right 18%/80%/32) → preview bergerak saat slider diubah | AC-01.1, AC-01.3 |
| Buat project dari foto Media Library + 2 template → generate semua | AC-02.1, AC-03.1 |
| Generate ulang salah satu template | AC-03.3 |
| Buka hasil di Media Library, unduh PNG, cek dimensi di file manager | AC-04.1, AC-05.2 |
| Putus koneksi saat generate → kartu gagal, tombol Ulangi bekerja | AC-03.2 |
| Hapus project → cek folder `public/uploads/media-creator/{id}` kosong/hilang | AC-05.1 |
| Buka panel di mobile 375 px | Desain responsif |
| Akun staff membuka `/media-creator` | ditolak guard |

## 3. Kualitas hasil
- Foto tidak gepeng (aspect ratio dipertahankan, crop cover).
- Logo tidak keluar kanvas pada semua preset & skala 100%.
- PNG tidak memiliki area transparan tak diinginkan (foto menutup penuh kanvas).
- Ukuran file 1080 px wajar (< 5 MB).

## 4. Regresi
- `panel npm run build` + `npm test` (semua test lama tetap lulus).
- `api npm run build` + test produk yang ada (route tidak bertabrakan; `/api/media-creator` baru).
- Media Library existing tetap bisa upload/hapus.
