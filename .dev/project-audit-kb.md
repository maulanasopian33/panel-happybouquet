# 🌸 Happy Bouquet: Audit Proyek & Knowledge Base (KB) Lengkap
Versi Dokumen: 1.0  
Tanggal Audit: 13 Juni 2026  
Status Dokumen: Final (Selesai Audit)  

---

## DAFTAR ISI
1. [Gambaran Umum Proyek](#1-gambaran-umum-proyek)
2. [Audit Struktur Folder & Ekosistem](#2-audit-struktur-folder--ekosistem)
3. [Arsitektur Database & Relasi ORM](#3-arsitektur-database--relasi-orm)
4. [Alur Kerja Utama (Workflow Systems)](#4-alur-kerja-utama-workflow-systems)
5. [Hasil Audit & Temuan Penting (Audit Findings)](#5-hasil-audit--temuan-penting-audit-findings)
6. [Rekomendasi Perbaikan & Implementasi Baru](#6-rekomendasi-perbaikan--implementasi-baru)

---

## 1. GAMBARAN UMUM PROYEK

Happy Bouquet adalah ekosistem aplikasi E-Commerce terintegrasi untuk bisnis karangan bunga (bouquet). Sistem ini memadukan penjualan langsung ke pelanggan (Direct Customer) dengan **Ekosistem Kemitraan (Reseller System)** berjenjang 3-level:
1. **Admin / Owner / Staff (Panel Admin)**: Mengelola katalog, stok material/bahan baku, keuangan (buku besar), verifikasi bukti transfer pembayaran manual, menyetujui kemitraan reseller, dan menetapkan harga grosir per tier.
2. **Reseller (Panel Reseller)**: Memiliki katalog personal online dengan sub-domain/slug unik (`/r/nama-toko`). Reseller mempromosikan produk dengan markup harga publik dan memesan langsung ke admin menggunakan harga tier khusus reseller. Reseller juga memiliki CRM mandiri untuk mencatat data kontak pelanggan akhir (Client).
3. **Client (End Customer)**: Pembeli akhir yang melihat katalog online reseller dan memesan via tombol pintas WhatsApp yang terhubung langsung ke chat personal reseller dengan teks template order otomatis. Client tidak perlu memiliki akun di sistem utama.

Sistem pembayaran bersifat manual (transfer bank ke rekening admin yang diverifikasi manual) guna meminimalkan biaya payment gateway, dan penyimpanan media/invoice dilakukan di penyimpanan lokal (Local Disk Storage).

---

## 2. AUDIT STRUKTUR FOLDER & EKOSISTEM

Proyek Happy Bouquet terbagi menjadi beberapa sub-aplikasi di dalam satu direktori induk:

```
happybouquet/ (Direktori Induk)
├── api/
│   └── api-happyBouquet/    ← [BACKEND] Node.js Express + TS API
├── PanelHappyBouquet/       ← [FRONTEND - ADMIN] Vue 3 + Vite Panel
├── happybouquet/            ← [FRONTEND - STORE] Nuxt.js Website Utama
├── Reseller/                ← [FRONTEND - RESELLER] (Saat ini folder kosong)
├── katalog/
│   └── Happy Bouquet/       ← [LEGACY KATALOG] Folder statis / prototype
└── *.html files             ← Kumpulan file mockup static HTML (Desain Lama)
```

### 2.1 Backend: `api-happyBouquet` (Express + TypeScript + MySQL)
Menggunakan Sequelize ORM untuk mengelola basis data relasional. Struktur folder backend:
- `src/config/`: File konfigurasi database (`config.js`), inisialisasi Sequelize (`database.ts`), dan Redis client (`redis.ts`).
- `src/constants/`: Berkas standarisasi kode error (`errors.ts`).
- `src/controllers/`: Penangan request API (Auth, Reseller, Order, Material, Analytics, TikTok).
- `src/middlewares/`: Middleware Express (Auth Token verification, Role Checker, Multer local upload, Error Handler).
- `src/models/`: Definisi model tabel database Sequelize (`User`, `Product`, `Order`, `Material`, dan 7 tabel reseller).
- `src/routes/`: Rute URL API (dikonsumsi oleh panel frontend).
- `src/services/`: Logika bisnis utama terisolasi (misal: perhitungan harga reseller, stock validation, profit allocation).
- `src/utils/`: Utilitas pembantu (normalisasi WhatsApp link, logger, response generator).
- `src/workers/`: Worker asinkronus (Node-cron analytics sync worker).
- `tests/`: Unit testing menggunakan Supertest & Jest (meliputi pendaftaran reseller dan generator WhatsApp link).
- `.dev/`: Log decisions, roadmaps, known issues, dan dokumen addendum audit.

### 2.2 Frontend: `PanelHappyBouquet` (Vue 3 + Vite + TailwindCSS)
Panel dashboard administrasi utama yang digunakan oleh Admin & Staff. Struktur folder frontend:
- `src/components/`: Kumpulan komponen visual (modals, tables, layout elements).
- `src/composables/`: State management & HTTP request wrapper (misal: `useInventory.ts`, `useFinance.ts`, `useVisitorTracker.ts`).
- `src/layouts/`: Kerangka layout (`DefaultLayout.vue` dengan Sidebar terpadu).
- `src/router/`: Konfigurasi Vue Router (`index.ts`) dilengkapi route guard berbasis peranan (`requiresAdmin`).
- `src/views/`: Halaman dashboard admin (Katalog, Inventory, Finance, Analytics, TikTok integration).
- `.dev/`: Log tracking developer (`context.md`, `changelog.txt`, `known-issues.md`, roadmaps, `inventory-kb.md`).

---

## 3. ARSITEKTUR DATABASE & RELASI ORM

Ekosistem Happy Bouquet menggunakan **MariaDB/MySQL** yang dikelola melalui Sequelize ORM. Relasi database terbagi menjadi sistem inti (Core E-Commerce) dan sistem reseller (Reseller Addon).

### 3.1 Model Database Inti (Core)
- **`User`**: Menyimpan pengguna sistem dengan peranan (`role`): `super_admin`, `admin`, `staff`, `reseller`, atau `customer`.
- **`Product`**: Detail produk utama (nama, harga publik, slug, status aktif).
- **`Category`**: Pengelompokan kategori produk.
- **`Material`**: Bahan baku penyusun buket (stok, harga modal, satuan, dan `minStock` untuk low-stock alert).
- **`ProductCostTemplate`**: Pemetaan (Bill of Materials) yang mendefinisikan resep bahan baku dan biaya jasa (`labor`) per produk.
- **`Order`**: Menyimpan detail pesanan, total harga, status pembayaran, dan status produksi.
- **`OrderCostItem`**: Snapshot detail pengeluaran biaya bahan baku dan upah pekerja dari sebuah order saat pembayaran dikonfirmasi.
- **`FundAccount` & `FundTransaction`**: Buku besar keuangan untuk modal usaha (`capital`) dan hutang upah pekerja (`worker_fee`).
- **`Promo`**: Pengelolaan diskon dan voucher.

### 3.2 Model Database Reseller (v2.0 Extension)
Ada 7 tabel baru untuk mendukung fungsionalitas reseller:
1. **`Reseller`**: Menyimpan data profil toko reseller (`shop_name`, `slug`, `whatsapp_number`, `tier`, `status` [pending_review, active, suspended, rejected]).
2. **`ResellerTierPrice`**: Menentukan harga grosir beli reseller ke admin per produk per tier (`silver`, `gold`, `platinum`).
3. **`ResellerClient`**: Database kontak CRM pelanggan akhir (client) milik reseller.
4. **`ResellerWhatsappTemplate`**: Template teks kustom untuk pesan pemesanan WhatsApp client.
5. **`ResellerCatalogSetting`**: Pengaturan gaya kosmetik halaman katalog (banner, warna aksen, visibilitas stok/harga, pengumuman toko).
6. **`ResellerEarning`**: Log perolehan laba bersih (margin) reseller per transaksi.
7. **`ResellerProductVisibility`**: Flag apakah suatu produk diizinkan untuk didistribusikan ke katalog reseller.

### 3.3 Bagan Asosiasi Relasi ORM (Sequelize)
```
users (role=reseller)
    │ 1 (user_id)
    ▼
resellers ─────────────── reseller_whatsapp_templates (1:1)
    │     ─────────────── reseller_catalog_settings (1:1)
    │
    ├─────── (1:many) ── reseller_clients
    │                       │
    │                       ▼ (client_id)
    └─────── (1:many) ── orders (reseller_id, type="reseller")
                            │
                            └── reseller_earnings (1:1 per order item)

products ─────────────── reseller_product_visibility (1:1)
         ─────────────── reseller_tier_prices (1:many)
```

---

## 4. ALUR KERJA UTAMA (WORKFLOW SYSTEMS)

### 4.1 Registrasi & Persetujuan Reseller
1. Calon mitra mendaftar via `POST /api/reseller/register`. Akun user terbuat dengan role `reseller` dan reseller profile berstatus `pending_review`.
2. Admin melihat pendaftar di panel admin (`/api/admin/resellers`).
3. Admin dapat menyetujui (`approve`) yang memicu aktivasi status menjadi `active`, atau menolak (`reject`) dengan menyertakan alasan penolakan (`rejection_reason`).
4. Admin dapat menyesuaikan tingkatan reseller (`tier`: silver, gold, platinum) yang mempengaruhi diskon harga beli.

### 4.2 Alur Pemesanan Client (WhatsApp Generator)
1. End-customer mengunjungi katalog online reseller di `happybouquet.com/r/{slug}`.
2. Saat mengklik tombol "Pesan via WhatsApp" pada produk, sistem memanggil endpoint `GET /api/catalog/:slug/whatsapp-link/:productId`.
3. Backend membaca template pesan kustom reseller, melakukan kompilasi dengan menyuntikkan data variabel (`{product_name}`, `{price}`, `{reseller_name}`), lalu menghasilkan link WhatsApp terformat:  
   `https://wa.me/{whatsapp_number}?text={encoded_message}`.
4. WhatsApp client terbuka langsung ke chat personal reseller.

### 4.3 checkout Order & Validasi Stok (Reseller Panel)
1. Reseller membuat order di panel reseller atas nama client via `POST /api/reseller/orders`.
2. **Validasi Stok Otomatis**: Backend secara pintar mengecek template cost produk (resep bahan baku) di `ProductCostTemplate`. Jika stok bahan baku di tabel `materials` kurang dari kebutuhan (`itemQty * quantity`), order akan ditolak dengan error `Stok bahan baku tidak mencukupi`.
3. **Kalkulasi Harga Snapshoot**: Sistem mendeteksi tier reseller dan mengenakan harga beli khusus dari `ResellerTierPrice`. Jika harga tier belum diset oleh admin, sistem melakukan fallback ke harga publik standar.
4. Order tersimpan di tabel `orders` dengan bendera `order_type: 'reseller'` dan log laba tersimpan di `reseller_earnings` dengan status `pending`.

### 4.4 Verifikasi Pembayaran & Pemotongan Inventori
1. Reseller mentransfer dana secara manual ke rekening bank admin, lalu mengunggah berkas foto bukti transfer melalui endpoint `/api/reseller/orders/:id/upload-payment`.
2. Admin memverifikasi bukti pembayaran dan memanggil `/api/orders/:id/confirm-payment`.
3. **Transaksi Finansial & Potong Stok**:
   - Status pembayaran order berubah menjadi `paid` dan status produksi menjadi `confirmed`.
   - Stok bahan baku di tabel `materials` langsung dipotong secara otomatis sesuai kuantitas resep produk. Jika stok menipis, peringatan `LOW STOCK ALERT` akan terpicu di backend.
   - Pendapatan dicatat ke saldo Modal Usaha (`capital`) dan pengeluaran didebit sebesar COGS (stok bahan + overhead). Upah jasa pembuatan dialokasikan ke pos Dana Pekerja (`worker_fee`).

### 4.5 Penyelesaian Order & Alokasi Komisi
1. Ketika order selesai dikerjakan, admin mengubah status order menjadi `completed` via `/api/orders/:id/status`.
2. Log komisi reseller di tabel `reseller_earnings` otomatis berubah status menjadi `earned` dan waktu perolehan (`earned_at`) diisi.
3. Total transaksi sukses reseller (`total_orders`) dan pelanggan (`reseller_clients.total_orders`) diinkrementasi 1 secara otomatis.

### 4.6 Pelacakan Trafik Realtime (Realtime Analytics)
1. Toko online mengunggah aktivitas halaman pengunjung menggunakan tracker event asinkronus (`navigator.sendBeacon`) ke endpoint `POST /api/v1/analytics/collect`.
2. Data trafik (IP, User-Agent, UTM campaign, URL path) disimpan secara instan ke cache Redis (`analytics:raw_logs`) guna mencegah overhead IOPS pada database MySQL.
3. Socket.io mem-broadcast ringkasan data statistik real-time (jumlah pengunjung aktif, grafik tren 1 menit terakhir, device stats, top produk dikunjungi) ke Admin Panel (`admin_analytics` room) setiap 5 detik.
4. Worker cron job berjalan setiap 1 jam untuk memindahkan (agregasi) raw logs dari Redis ke database SQL permanen.

---

## 5. HASIL AUDIT & TEMUAN PENTING (AUDIT FINDINGS)

Selama melakukan analisis menyeluruh pada codebase frontend dan backend, ditemukan beberapa ketidaksesuaian kritis (gap) dan poin potensial perbaikan:

### 5.1 Kesenjangan Implementasi Frontend (Frontend Gap)
> [!WARNING]
> **Halaman Reseller Belum Ada di Panel Frontend (`PanelHappyBouquet`)**
> Meskipun backend API untuk reseller (Sprint 1 & Sprint 2) sudah selesai 100% (meliputi registrasi, manajemen client, order reseller, setting katalog, upload bukti transfer, harga tier), **tidak ada satupun halaman reseller yang terimplementasi di kode frontend `PanelHappyBouquet`**.
> Router `router/index.ts` dan navigasi `DefaultLayout.vue` di Panel hanya memiliki menu admin saja. Halaman login, dashboard reseller, form order client, riwayat earning, dan pengaturan profil katalog reseller belum dibuat sama sekali di frontend.

### 5.2 Kesenjangan Integrasi Analytics
> [!IMPORTANT]
> **Storefront Nuxt Tidak Mengirimkan Data Tracking**
> - Composable `useVisitorTracker.ts` sudah disiapkan di repositori `PanelHappyBouquet`, tetapi file ini tidak digunakan (karena panel admin adalah dashboard privat).
> - Sebaliknya, frontend storefront utama (`happybouquet` berbasis Nuxt.js) **tidak memuat tracking script ke custom endpoint `/collect`**. Toko online tersebut saat ini hanya mengimplementasikan script GA4 standar (`Analytics.ts`).
> - Akibatnya, data real-time analytics di dashboard admin saat ini **murni menampilkan data tiruan (Mock Data)** yang di-emit oleh backend Socket.io per 5 detik karena tidak ada data riil yang masuk dari storefront.

### 5.3 Technical Debt di Analytics Worker Backend
> [!CAUTION]
> **Worker Sync Database Masih Berupa Placeholder (TODO)**
> Di file backend `src/workers/analyticsWorker.ts`, fungsi sync database `syncAnalyticsToDB()` saat ini hanya melakukan `JSON.parse(logEntry)` lalu di-looping hingga kosong tanpa melakukan penyimpanan apa pun ke database SQL karena model Sequelize `AnalyticsLog` belum diimplementasikan di backend. Ini berpotensi membuang data log historis secara permanen setelah data tersebut di-pop dari Redis.

### 5.4 Celah Keamanan & Manajemen Sesi
- **Tanpa Refresh Token**: Autentikasi JWT saat ini hanya menggunakan single token berumur 1 hari tanpa mekanisme Refresh Token. Jika token dicuri, akses bertahan 24 jam. Jika umur token dipersingkat, user akan sering ter-logout karena tidak ada auto-refresh.
- **Rate Limiting & Trust Proxy**: Rate limiter Express (`express-rate-limit`) dikonfigurasi dengan `validate: { trustProxy: false }`. Jika aplikasi dideploy di cPanel/Nginx reverse proxy, limiter berisiko memblokir seluruh request karena membaca IP proxy sebagai IP user tunggal jika header `X-Forwarded-For` tidak divalidasi dengan benar.

---

## 6. REKOMENDASI PERBAIKAN & IMPLEMENTASI BARU

Berikut adalah daftar rekomendasi perbaikan terstruktur (dibagi menjadi jangka pendek, menengah, dan panjang) untuk diselesaikan pada sprint pengembangan berikutnya:

### 6.1 Jangka Pendek (Perbaikan Bug & Sinkronisasi Sistem)
1. **Implementasi SQL Analytics Log & Menyelesaikan Worker**:
   - Buat model Sequelize `AnalyticsLog` di backend untuk menyimpan data log pengunjung.
   - Perbarui worker `analyticsWorker.ts` untuk meng-insert data menggunakan `AnalyticsLog.bulkCreate` agar log analitik tersimpan permanen di database MariaDB.
2. **Integrasi Tracking Script di Nuxt Storefront**:
   - Salin dan sesuaikan logika `useVisitorTracker.ts` (menggunakan `navigator.sendBeacon`) ke proyek frontend Nuxt `happybouquet` agar data view dari pengunjung riil terkirim ke backend `/collect`.
3. **Penyelarasan IP Proxy di Backend**:
   - Konfigurasi `app.set('trust proxy', true)` di Express `app.ts` disesuaikan dengan infrastruktur hosting (misal: jika menggunakan Cloudflare atau cPanel proxy) agar pendeteksian IP dan GeoIP via `geoip-lite` akurat.

### 6.2 Jangka Menengah (Pembuatan Panel Reseller di Frontend)
1. **Membuat Folder & Proyek Panel Reseller Dedicated**:
   - Mengingat folder `Reseller/` di direktori utama masih kosong, buat panel reseller terpisah (bisa menggunakan Vite + Vue 3 seperti Panel Admin atau Next.js 14 seperti rekomendasi di roadmap `upgrate.md`).
   - Fitur-fitur wajib di frontend reseller:
     - Form Registrasi Publik & Halaman login reseller.
     - Dashboard Ringkasan Komisi (Earning) & Grafik transaksi.
     - Repositori CRUD Client (CRM Kontak).
     - Formulir checkout order atas nama client dilengkapi uploader bukti transfer.
     - Halaman kustomisasi tampilan katalog (banner, warna aksen, template WA).

### 6.3 Jangka Panjang (Peningkatan Fitur Profesional)
1. **Sistem Notifikasi Multi-Channel**:
   - Integrasikan pengiriman pesan konfirmasi pesanan dan peringatan stok menipis (`low_stock`) secara otomatis melalui SMTP Email (Nodemailer) dan WhatsApp Gateway (seperti Fonnte atau Wablas).
2. **Otomatisasi Generator PDF Invoice**:
   - Buat background job menggunakan **BullMQ + Redis** di backend untuk me-render data transaksi menjadi berkas PDF invoice resmi (`invoices` table) dan simpan ke local disk storage. Sediakan tombol unduh invoice di panel admin maupun reseller.
3. **Keamanan Sesi Lanjutan**:
   - Implementasikan sistem **Access Token (short-lived 15m) + Refresh Token (30d)** yang disimpan aman di HttpOnly cookie untuk melindungi akses panel admin dan reseller secara profesional.
