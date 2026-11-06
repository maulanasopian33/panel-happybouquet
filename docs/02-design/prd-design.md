# PRD Design — Media Kreator

| Field | Isi |
|---|---|
| Versi | 1.0 |
| Tanggal | 2026-11-06 |
| Status | Terimplementasi (2026-11-06) |
| Sumber | prd-developer v1.0 |
| Gaya | Mengikuti panel existing (Tailwind, kartu putih, aksen rose, dark mode) |

## 1. Navigasi
Grup sidebar **Katalog → Media** (dekat "Media Library"):
```
Media
├─ Media Library      (/media)
├─ Media Kreator      (/media-creator)
└─ Template Watermark (/media-creator/templates)
```

## 2. Layar

### SCR-01 — Daftar Template (`/media-creator/templates`)
- Header: judul + tombol **+ Template Baru**.
- Grid kartu (2 kolom mobile, 4 desktop): thumbnail kotak dengan rasio asli (maks 180 px), logo kecil di posisi sesuai template, nama, `1080 × 1080`, badge Aktif/Nonaktif.
- Aksi kartu: Edit, Aktif/Nonaktifkan, Hapus (ConfirmModal).
- Kosong: EmptyState "Belum ada template. Buat template pertama untuk mulai membuat materi promosi."
- State: loading skeleton 4 kartu, error alert dengan tombol ulangi.

### SCR-02 — Form Template (`/media-creator/templates/new`, `…/:id/edit`)
Dua kolom di desktop (form kiri, preview kanan sticky), satu kolom di mobile.
| Bagian | Isi |
|---|---|
| Identitas | Nama template |
| Rasio | Tombol preset `1:1 1080×1080`, `3:4 1080×1440`, `4:5 1080×1350`, `16:9 1920×1080`, `9:16 1080×1920`; input Lebar & Tinggi manual (px) |
| Watermark | Tombol **Pilih Logo** (MediaPicker, filter gambar), preview logo + tombol hapus; grid 3×3 tombol posisi; mode `Custom` memunculkan slider X (%) dan Y (%) |
| Tampilan watermark | Slider Skala (5–100%), Opacity (0–100%), Margin (0–500 px, nonaktif saat custom) |
| Status | Toggle Aktif |
- Preview: kotak rasio template berisi gambar contoh abu-abu bertuliskan "Preview" + logo di posisi/skala/opacity terhitung. Badge dimensi di bawah.
- Aksi: **Simpan** (disabled saat submit), **Batal**.
- Validasi inline di bawah field; pesan bahasa Indonesia.

### SCR-03 — Daftar Project (`/media-creator`)
- Header + **+ Project Baru**.
- Tabel (desktop) / kartu (mobile): thumbnail foto sumber 48 px, nama, jumlah output, status badge (`Draft` abu, `Selesai` hijau, `Sebagian` kuning), tanggal, aksi Buka & Hapus.
- Filter status + pencarian nama. Pagination 12/halaman.

### SCR-04 — Workspace Project (`/media-creator/new`, `/media-creator/:id`)
Urutan blok:
1. **Sumber**: kartu foto (klik → MediaPicker) atau tombol **Unggah Foto** (input file, `mediaService.upload`, tampil progress). Nama project.
2. **Template**: grid kartu checkbox (thumbnail rasio + nama + dimensi). Template nonaktif tidak tampil. Bila kosong: link "Buat template dulu".
3. **Generate**: tombol utama **Generate Semua**; di bawahnya daftar template terpilih dengan status per item:
   - `Menunggu` (abu), `Memproses…` (spinner), `Selesai` (centang hijau + thumbnail hasil), `Gagal` (merah + pesan + tombol **Ulangi**).
   - Progres keseluruhan `3/5 selesai` dengan progress bar.
4. **Hasil**: grid preview PNG (aspect mengikuti rasio), tombol Unduh per gambar dan hapus hasil.
- Perilaku: Generate Semua memproses template yang belum punya output, berurutan; setelah selesai, project disimpan/`PUT` lebih dulu bila belum tersimpan (alur buat baru: Simpan → Generate).
- Tombol simpan sticky di bawah pada mobile.

### SCR-05 — Preview/Unduh
- Klik gambar → modal preview besar (latar gelap), nama file, dimensi, ukuran, tombol **Unduh PNG**.
- Unduh memakai atribut `download` dengan nama file yang ditentukan server.

## 3. Komponen & reuse
`PageHeader`, `EmptyState`, `ConfirmModal`, `SearchInput`, `MediaPicker`, `useToast`, `getMediaUrl`. Tidak ada komponen library baru kecuali kartu template (lokal di view).

## 4. State & pesan
| Kondisi | Tampilan |
|---|---|
| Loading daftar | skeleton kartu/tabel |
| Gagal muat | alert merah + tombol "Coba lagi" |
| Simpan sukses | toast hijau "Template disimpan" / "Project disimpan" |
| Generate sukses | toast "3 output berhasil dibuat" |
| Generate sebagian gagal | toast kuning "2 berhasil, 1 gagal" + detail per kartu |
| Validasi | pesan di bawah field, border merah |
| Hapus | ConfirmModal dengan peringatan file ikut terhapus |

## 5. Responsif & aksesibilitas
- Mobile: satu kolom, tombol aksi minimal 40 px, grid template 2 kolom.
- Semua tombol ikon punya `aria-label`; checkbox template punya `<label>`; slider punya label teks nilai.
- Kontras mengikuti token panel; dark mode mengikuti kelas existing.
- Fokus terlihat pada input, tombol, dan kartu template.

## 6. Copy (Bahasa Indonesia)
- Judul: "Media Kreator", "Template Watermark", "Project Media".
- CTA: "Generate", "Generate Ulang", "Unduh PNG", "Pilih Foto", "Pilih Logo".
- Peringatan hapus: "Hapus project ini? Semua file hasil generate ikut terhapus dan tidak bisa dikembalikan."
