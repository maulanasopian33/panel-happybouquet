# 🌸 Panel Admin Happy Bouquet: Knowledge Base (KB) Struktur & Alur
Versi Dokumen: 1.0  
Status Dokumen: Final (Selesai Didokumentasikan)  

---

## 1. GAMBARAN UMUM
Panel Admin Happy Bouquet (`PanelHappyBouquet`) adalah aplikasi dashboard administrasi internal yang dibangun menggunakan **Vue 3 (Composition API)**, **TypeScript**, **Vite** sebagai build tool, dan **TailwindCSS** untuk desain antarmuka. 

Aplikasi ini berfungsi sebagai pusat kendali operasional e-commerce karangan bunga (Buket) bagi Admin & Staff untuk mengelola katalog, stok bahan baku (inventory), keuangan (kas/buku besar), pesanan, integrasi platform luar (TikTok), dan memantau analitik kunjungan secara real-time.

---

## 2. STRUKTUR FILE PROYEK (DIRECTORY AUDIT)

Aplikasi memiliki struktur direktori modular berbasis fitur Vue 3:

```
PanelHappyBouquet/
├── .dev/                     ← Folder dokumentasi developer
│   ├── admin-panel-kb.md     ← [DOKUMEN INI] KB struktur & alur panel
│   ├── audit-report.md       ← Laporan audit komprehensif sistem
│   └── roadmap/              ← File pelacak fitur & sprint
├── public/                   ← Aset statis public
├── src/
│   ├── assets/               ← File CSS global & gambar lokal
│   ├── components/           ← Komponen antarmuka (Reusable UI)
│   │   ├── common/           ← Komponen umum (Toast, Modal, Spinner)
│   │   ├── customer/         ← Komponen pendukung data pelanggan
│   │   ├── finance/          ← Komponen penunjang buku besar / kas
│   │   ├── product/          ← Komponen detail/form produk
│   │   ├── promo/            ← Komponen kelola diskon & voucher
│   │   ├── tiktok/           ← Komponen integrasi video & uploader
│   │   └── user/             ← Komponen pengaturan akun staff
│   ├── composables/          ← Layer State & Business Logic (Composables)
│   ├── layouts/              ← Wrapper layout halaman utama
│   │   └── DefaultLayout.vue ← Struktur Sidebar, Header, & RouterView
│   ├── router/               ← Konfigurasi navigasi Vue Router
│   │   └── index.ts          ← Pengaturan rute & Route Guard Admin
│   ├── services/             ← Driver client API (Axios instance)
│   │   ├── authService.ts    ← Integrasi API login/register
│   │   ├── customerService.ts← Integrasi API kelola data customer
│   │   └── userService.ts    ← Integrasi API staff/admin
│   ├── types/                ← Definisi Interface TypeScript
│   ├── views/                ← Konten halaman utama (Views)
│   │   ├── admin/            ← Halaman analitik khusus admin
│   │   │   └── AnalyticsView.vue
│   │   ├── user/             ← Halaman integrasi TikTok staff
│   │   │   └── TikTokPostView.vue
│   │   └── *.vue files       ← Views utama (Dashboard, Inventory, Finance, dll.)
│   ├── App.vue               ← Entry point komponen utama Vue
│   └── main.ts               ← File inisialisasi aplikasi
├── tailwind.config.js        ← Konfigurasi framework TailwindCSS
├── tsconfig.json             ← Konfigurasi compiler TypeScript
├── vite.config.ts            ← Konfigurasi build runner Vite
└── package.json              ← Pengelola dependency proyek
```

---

## 3. ALUR KERJA UTAMA (FRONTEND WORKFLOW)

### 3.1 Alur Autentikasi & Route Guard
```
[User buka halaman]
        │
        ▼
[Router Guard: router.beforeEach]
        │
        ├── Apakah route butuh Admin? (meta: { requiresAdmin: true })
        │        │
        │        ├── TIDAK ──► Lanjutkan rute (next())
        │        │
        │        └── YA
        │             │
        │             ▼
        │      [Cek localStorage 'user']
        │             │
        │             ├── Ada data & role === 'admin' ──► Lanjutkan (next())
        │             │
        │             └── Kosong / Bukan Admin
        │                          │
        │                          ▼
        │                   [Alert Denied] ──► Redirect ke Dashboard ('/')
```
1. **Login**: Halaman `LoginView.vue` memanggil `authService.login()`. Hasil respons JWT Token dan data profil disimpan ke `localStorage` (`token` & `user`).
2. **Sesi**: Axios secara otomatis melampirkan token JWT pada header `Authorization: Bearer <token>` untuk setiap request.
3. **Logout**: Saat tombol logout di `DefaultLayout.vue` diklik, sistem menghapus `token` & `user` dari `localStorage`, lalu me-redirect user ke halaman `/login`.

---

### 3.2 Alur Manajemen Inventori (Inventory & Photo Upload Flow)
Modul ini mengelola material bahan baku buket di `InventoryView.vue` menggunakan composable `useInventory.ts`.

```
[Buka Modal Tambah/Edit Material]
        │
        ▼
[Input Form & File Foto]
        │
        ├── Apakah ada file foto baru?
        │      │
        │      ├── YA  ──► Payload dikonversi otomatis ke FormData (multipart/form-data)
        │      │
        │      └── TIDAK ─► Payload dikirim via JSON murni (application/json)
        │
        ▼
[Kirim request ke API backend]
        │
        ▼
[Refresh state materials via fetchMaterials()]
```

**Penyelesaian Masalah Koneksi Gambar (Image Absolute Resolver)**:
Path file foto material yang tersimpan ke database berupa relative URL (contoh: `/uploads/materials/abc.png`). Di frontend, terdapat fungsi resolver dinamis:
```typescript
const resolveImagePath = (path: string) => {
  if (!path) return '/placeholder-image.jpg';
  const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  return `${API_URL}${path}`;
};
```
Fungsi ini menjamin gambar yang ditampilkan di grid list dan preview form modal tidak rusak (*broken link*).

---

### 3.3 Alur Manajemen Transaksi & Keuangan
Alur verifikasi pembayaran manual dikelola melalui halaman `OrderDetailView.vue` dan `FinanceView.vue`.

1. **Detail Order**: Admin membuka `OrderDetailView.vue` untuk memantau detail produk yang dipesan, snapshots alamat pengiriman, dan pratinjau bukti transfer yang diunggah oleh pembeli/reseller.
2. **Konfirmasi Pembayaran**: Admin mengklik "Konfirmasi Pembayaran". Aksi ini mengirimkan request patch ke `/api/orders/:id/confirm-payment`.
3. **Dampak UI**: Setelah sukses, status order berubah secara reaktif menjadi `confirmed` (Paid). Composable `useFinance` mendeteksi mutasi kas sehingga grafik neraca keuangan (Balance Sheet) pada halaman `FinanceView.vue` ter-refresh secara real-time menampilkan laba bersih, COGS, dan alokasi hutang upah pekerja (`worker_fee`).

---

### 3.4 Alur Real-time Analytics (Realtime Traffic Monitor)
Visualisasi trafik pengunjung storefront aktif dipantau di halaman `admin/AnalyticsView.vue`.

```
[Buka halaman AnalyticsView.vue]
        │
        ▼
[Inisialisasi Socket.io connection]
        │
        ▼
[Socket.emit('join_admin_analytics')]
        │
        ▼
[Socket.on('analytics_update')]
        │
        ▼
[Update state reaktif: activeVisitors, topProducts, deviceStats]
        │
        ▼
[Chart.js me-render ulang grafik garis & donut secara reaktif]
```
1. **Room Join**: Saat halaman dimount, client websocket melakukan handshaking dan memanggil event `join_admin_analytics` agar masuk ke dalam broadcast room server.
2. **Receptive Update**: Setiap 5 detik, server mem-broadcast data objek analytics terkompresi. Frontend menangkap event `analytics_update` lalu memperbarui state lokal secara reaktif.
3. **Visualisasi**: Library **Chart.js** (`vue-chartjs`) memantau perubahan state trafik secara reaktif untuk merender ulang pergerakan grafik tren 1 menit terakhir tanpa merestart/merefresh halaman browser admin.

---

### 3.5 Alur Integrasi TikTok (Media Publisher)
Panel admin memfasilitasi publikasi marketing buket ke platform TikTok melalui rute `/post-tiktok` dan `/admin/tiktok-settings`.

1. **Pengaturan Akun**: Admin mengonfigurasi autentikasi API TikTok (client key & secret) di `TikTokSettingView.vue` untuk mendapatkan otorisasi akses token yang disimpan di server backend.
2. **Publishing Video**: Staff membuka `TikTokPostView.vue`, memilih file video promosi (.mp4), menulis deskripsi konten, dan mengklik "Posting Video". File dikirim menggunakan payload Form-Data ke server backend untuk kemudian diunggah otomatis ke akun TikTok resmi toko via API resmi TikTok.

---

## 4. DESIGN PATTERNS & CONVENTIONS DI FRONTEND

1. **Composition API & Composables**:
   Aplikasi memisahkan layer presentasi (views/components) dari layer state & fetching data dengan memanfaatkan **Composable Functions** (`src/composables/`). State global dibagikan di tingkat modul (misal: array `materials` di-share secara singleton di dalam composable `useInventory` agar seragam di semua komponen).
2. **Lucide Icons**:
   Semua ikon visual menggunakan pustaka `lucide-vue-next` untuk memastikan estetika visual dashboard tetap seragam, modern, ringan, dan tajam.
3. **Transition Group**:
   Pergantian rute halaman (`DefaultLayout.vue`) dibungkus menggunakan `<transition name="fade" mode="out-in">` untuk memberikan micro-animation yang halus dan meningkatkan estetika premium aplikasi.
4. **Local Storage Session Backup**:
   State user dan authentication token selalu dibackup ke `localStorage` agar sesi tetap aktif ketika admin tidak sengaja menutup tab browser atau melakukan reload halaman.
