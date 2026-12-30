# Panduan Buku Kas dan Persiapan SPT

Fitur keuangan panel membantu mencatat arus kas, melampirkan bukti, merekonsiliasi mutasi bank, meninjau klasifikasi, dan menyiapkan bahan laporan tahunan. Fitur ini bukan aplikasi e-filing, tidak menentukan pajak terutang, dan tidak menggantikan pemeriksaan konsultan atau petugas pajak.

## Persiapan sebelum digunakan

1. Pastikan API dan panel mengarah ke database yang sama.
2. Dari folder API, terapkan migrasi secara manual setelah memverifikasi environment dan target database:

   ```powershell
   npx sequelize-cli db:migrate
   ```

3. API production harus memiliki `ENCRYPTION_KEY` tepat 32 karakter. Profil menyimpan nomor pajak terenkripsi; panel hanya menerima tampilannya yang tersamarkan.
4. Pastikan direktori `storage/finance-evidence` pada server dapat ditulis dan masuk ke kebijakan backup privat. Direktori ini tidak boleh dipindahkan ke `public/`.
5. Migrasi tidak dijalankan otomatis saat server mulai. Jangan mengimpor transaksi sebelum migrasi selesai dan backup database tersedia.

## Alur kerja yang disarankan

1. Buka **Keuangan → Persiapan SPT** dan pilih tahun pajak.
2. Isi profil wajib pajak, basis pembukuan, periode fiskal, dan status PKP sesuai dokumen serta arahan konsultan. Nomor pajak bersifat opsional; kolom kosong mempertahankan nomor yang sudah disimpan.
3. Tinjau pemetaan kategori operasional per tahun. Label klasifikasi adalah bahan kerja, bukan keputusan pajak otomatis. Simpan hanya klasifikasi yang telah dikonfirmasi.
4. Buka **Keuangan → Buku Besar** untuk mencatat transaksi. Gunakan template pencatatan cepat untuk mengisi kategori/uraian umum, atau unggah bukti JPG/PNG/WebP/PDF (maksimal 5 MB per file).
5. Untuk gambar, tombol OCR memproses gambar di browser dan menampilkan saran tanggal, nominal, serta uraian. Periksa saran dan terapkan secara manual bila benar. PDF dapat dilampirkan, tetapi tidak dipindai OCR.
6. Untuk rekonsiliasi, pilih pos dana dan unggah CSV mutasi. Sistem mendeteksi berkas identik dan baris duplikat; cocokkan baris dengan transaksi yang ada atau buat transaksi baru dari baris yang belum cocok.
7. Sebelum menutup periode, tinjau transaksi yang belum diklasifikasikan dan bukti yang belum tersedia. Periode yang ditutup mengunci perubahan; gunakan **Buka kembali** dengan alasan bila koreksi benar-benar diperlukan.
8. Unduh ringkasan PDF dan CSV dari **Persiapan SPT**. Cocokkan kembali seluruh data serta dokumen sumber dengan konsultan/petugas pajak sebelum menyiapkan SPT resmi.

## Format CSV mutasi bank

Header dapat memakai Bahasa Indonesia atau Inggris, misalnya:

```csv
Tanggal;Uraian;Debit;Kredit;Referensi
31/12/2026;Pembelian bahan;125000;0;TRF-001
```

Atau gunakan kolom `date`, `description`, `amount`, `type`, dan `reference_number`; `type` berisi `debit`/`credit` atau padanan Bahasa Indonesia. Tanggal yang diterima adalah `YYYY-MM-DD` atau `DD/MM/YYYY`. Pemisah koma, titik koma, dan tab didukung. Nominal menggunakan format angka Indonesia atau internasional; periksa hasil baris sebelum mencatatnya.

## Arti indikator

- **Perlu tinjauan klasifikasi**: belum ada klasifikasi yang ditinjau atau pemetaannya masih `Perlu ditinjau`.
- **Belum ada bukti**: transaksi tidak memiliki lampiran aktif. Tidak semua transaksi membutuhkan kuitansi; gunakan pertimbangan dan aturan yang berlaku.
- **Duplikat mutasi**: sidik jari baris pernah ditemukan pada impor lain. Baris tidak otomatis menambah saldo.
- **Analisis produk**: ringkasan pesanan lunas dan biaya yang tercatat; laba/margin merupakan estimasi operasional, bukan dasar pajak final.

Klasifikasi transaksi lama disalin sebagai snapshot dan tidak berubah hanya karena pemetaan kategori diperbarui. Perubahan snapshot dilakukan lewat tinjauan transaksi dan dicatat pada riwayat audit.
