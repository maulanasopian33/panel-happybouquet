# Roadmap Teknis — Happy Bouquet Admin Panel v2.0

> Dasbor Manajemen Kemitraan Reseller, Verifikasi Transaksi Manual, & Manajemen Harga Grosir  
> Versi dokumen: 1.0 | Status: Acuan Pengerjaan

---

## 1. Gambaran Umum Sistem

Happy Bouquet Admin Panel v2.0 adalah pusat kendali dan sistem administrasi utama bagi Administrator dan Staff operasional untuk mengelola ekosistem kemitraan bisnis reseller. Panel ini dirancang untuk memberikan visibilitas penuh terhadap performa penjualan, kontrol distribusi produk grosir, serta penentuan kebijakan harga berjenjang.

Melalui panel ini, admin melakukan audit pendaftaran mitra baru, memverifikasi unggahan bukti pembayaran manual, memantau akumulasi margin laba, dan mengunduh invoice digital. Seluruh data operasional dikelola secara terpusat pada MariaDB menggunakan Sequelize ORM tanpa dependensi cloud storage eksternal.

**Konsep utama:**

- **Centralized Partnership Review:** Alur kerja sekuensial untuk memeriksa berkas pendaftaran reseller dari status `pending_review` menjadi `active` atau `rejected`.
- **Granular Wholesale Pricing Management:** Kontrol penuh admin dalam menetapkan harga dasar produk khusus untuk tier Silver, Gold, dan Platinum per item produk.
- **Manual Payment Auditing Hub:** Antarmuka khusus untuk memeriksa file bukti transfer bank milik reseller dan mengubah status pesanan yang memicu kalkulasi keuntungan komisi secara otomatis.

---

## 2. Tech Stack yang Direkomendasikan

### Backend (Admin Engine)

| Komponen     | Teknologi                         | Alasan                                                                                                |
| ------------ | --------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Runtime      | **Node.js 20 LTS**                | Konsumsi resource server yang efisien dengan performa I/O tinggi.                                     |
| Framework    | **Express.js**                    | Menangani logika middleware RBAC (Role-Based Access Control) admin secara fleksibel.                  |
| Language     | **TypeScript**                    | Memastikan kejelasan tipe data payload transaksi admin untuk mencegah _corruption data_.              |
| ORM          | **Sequelize v6**                  | Memudahkan operasi query relasional kompleks seperti _Eager Loading_ gabungan tabel.                  |
| Database     | **MariaDB 10.11**                 | Sistem manajemen database relasional berkinerja tinggi untuk beban data transaksional.                |
| Auth         | **JWT + HttpOnly Cookie**         | Menyimpan token akses admin secara aman di sisi klien untuk memitigasi serangan XSS.                  |
| File Storage | **Local Storage Engine (Multer)** | Menampung dan melayani file bukti transfer dan invoice di dalam folder terlindungi pada server lokal. |
| Queue/Job    | **BullMQ (Redis)**                | Mengantrekan rendering invoice PDF berukuran besar dan pemrosesan asinkron notifikasi email.          |

### Frontend (Admin Console)

| Komponen      | Teknologi                              | Alasan                                                                                     |
| ------------- | -------------------------------------- | ------------------------------------------------------------------------------------------ |
| Framework     | **Vue 3 (Composition API)**            | Sesuai dengan spesifikasi ekosistem front-end panel admin Happy Bouquet yang reaktif.      |
| Language      | **TypeScript**                         | Menjamin tipe data properti komponen Vue sinkron dengan skema API backend.                 |
| UI Library    | **Tailwind CSS + PrimeVue / Shadcn**   | Mempercepat penyusunan tata letak dasbor komponen data-table, charts, dan modal dialog.    |
| State         | **Pinia**                              | State management resmi Vue 3 untuk menyimpan status sesi login admin secara global.        |
| Data Fetching | **Axios + TanStack Query (Vue Query)** | Mengotomatisasi manajemen server-state, sinkronisasi caching, dan penyegaran data berkala. |

### DevOps & Tooling

| Komponen         | Teknologi                   |
| ---------------- | --------------------------- |
| Containerization | **Docker & Docker Compose** |
| Reverse Proxy    | **Nginx**                   |
| Database Admin   | **Adminer**                 |
| Dokumentasi API  | **Swagger UI / Scalar**     |

---

## 3. Fitur Lengkap (Feature List)

### 3.1 Modul Manajemen Sesi & Keamanan Admin

- [ ] Login Administrator & Staff dengan verifikasi kredensial ketat.
- [ ] Proteksi Route Guard berbasis otorisasi token di sisi Vue Router.
- [ ] Middleware verifikasi berkala ke API `/api/auth/me` untuk memastikan keabsahan sesi.
- [ ] Mekanisme logout aman dengan penghapusan token di dalam HttpOnly Cookie.

### 3.2 Modul Peninjauan Kemitraan (Reseller Approval Hub)

- [ ] Datbor khusus menampilkan pengajuan kemitraan berstatus `pending_review`.
- [ ] Tombol aksi persetujuan cepat (_Approve_) untuk mengaktifkan toko reseller.
- [ ] Modal dialog penolakan (_Reject_) dengan isian wajib berupa alasan penolakan tertulis.
- [ ] Aksi pembekuan akun (_Suspend_) untuk reseller yang melanggar ketentuan operasional.
- [ ] Manajemen perpindahan tingkatan kelas mitra (Upgrade/Downgrade tier: Silver, Gold, Platinum).

### 3.3 Modul Kontrol Katalog Grosir & Visibilitas

- [ ] Manajemen flag visibilitas produk global (`reseller_product_visibility`) untuk menentukan produk yang boleh dijual kembali oleh reseller.
- [ ] Antarmuka filter cepat untuk menampilkan daftar produk grosir vs produk ritel umum.

### 3.4 Modul Konfigurasi Matriks Harga Berjenjang

- [ ] Formulir entri harga grosir spesifik per produk untuk setiap tingkat kemitraan (Silver Price, Gold Price, Platinum Price).
- [ ] Validasi nilai input untuk memastikan harga grosir tier lebih rendah daripada harga jual eceran publik.
- [ ] Fitur update massal harga tier (_bulk update prices_) memanfaatkan fungsionalitas database.

### 3.5 Modul Verifikasi Transaksi Manual & Audit Bukti Transfer

- [ ] Ringkasan daftar pesanan dari reseller berstatus `pending_payment` dan `paid_unverified`.
- [ ] Komponen peninjauan dokumen (_Image Viewer Component_) untuk memeriksa keaslian foto bukti transfer bank yang diunggah reseller.
- [ ] Tombol konfirmasi pembayaran untuk mengubah status pesanan menjadi `confirmed` (Memicu pembuatan invoice otomatis oleh BullMQ).
- [ ] Tombol pembatalan transaksi dengan pengembalian status pesanan menjadi `cancelled` jika bukti transfer tidak valid.

### 3.6 Modul Agregasi Laba & Pengawasan Kinerja Mitra

- [ ] Dasbor monitoring total akumulasi omset penjualan dari seluruh lini reseller.
- [ ] Tabel pelacakan performa performa individu reseller (Jumlah pesanan, total profit sistem, total komisi reseller).
- [ ] Laporan detail riwayat margin laba per item produk yang sukses dikonfirmasi.

### 3.7 Modul Manajemen Invoice & Cetak Dokumen Lokal

- [ ] Antarmuka pencarian dan filter arsip nomor invoice resmi sistem (Format: `INV-YYYY-MM-XXXX`).
- [ ] Fitur cetak langsung (_Print View_) atau unduh file fisik PDF invoice dari folder lokal server backend.

### 3.8 Modul Pengaturan Template Notifikasi Sistem

- [ ] Dasbor pengelolaan draf susunan kalimat notifikasi internal aplikasi (_In-App Alert Notification_).
- [ ] Manajemen template isi pesan otomatis konfirmasi email berbasis SMTP.

---

## 4. Skema Database Korelatif Panel Admin (MariaDB SQL DDL)

Berikut adalah struktur DDL SQL pendukung operasional panel admin yang dikelola via Sequelize ORM:

```sql
-- ============================================
-- 1. admin_users: Repositori akun pengendali admin/staf
-- ============================================
CREATE TABLE admin_users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50) NOT NULL UNIQUE,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(30) NOT NULL DEFAULT 'staff',                    -- 'superadmin', 'staff'
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at DATETIME NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 2. resellers: Master data mitra dalam pengawasan admin
-- ============================================
CREATE TABLE resellers (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  user_id       INT NOT NULL UNIQUE,
  slug          VARCHAR(100) NOT NULL UNIQUE,
  shop_name     VARCHAR(255) NOT NULL,
  shop_logo_url VARCHAR(500) NULL,
  shop_bio      TEXT NULL,
  whatsapp_number VARCHAR(20) NOT NULL,
  tier          VARCHAR(20) NOT NULL DEFAULT 'silver',                   -- 'silver', 'gold', 'platinum'
  status        VARCHAR(30) NOT NULL DEFAULT 'pending_review',           -- 'pending_review', 'active', 'suspended', 'rejected'
  is_catalog_public BOOLEAN NOT NULL DEFAULT TRUE,
  total_orders  INT NOT NULL DEFAULT 0,
  approved_at   DATETIME NULL,
  approved_by   INT NULL,                                                -- FK ke admin_users
  rejection_reason TEXT NULL,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_reseller_approved_by FOREIGN KEY (approved_by) REFERENCES admin_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_admin_reseller_status ON resellers(status);
CREATE INDEX idx_admin_reseller_tier ON resellers(tier);

-- ============================================
-- 3. reseller_tier_prices: Kontrol penentuan nilai nominal harga grosir produk
-- ============================================
CREATE TABLE reseller_tier_prices (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  product_id    INT NOT NULL,                                            -- Terhubung ke tabel produk eksternal
  tier          VARCHAR(20) NOT NULL,                                    -- 'silver', 'gold', 'platinum'
  reseller_price DECIMAL(15,2) NOT NULL,                                 -- Harga jual pokok dari admin ke reseller
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_admin_product_tier UNIQUE (product_id, tier)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 4. reseller_product_visibility: Otorisasi produk masuk jalur grosir
-- ============================================
CREATE TABLE reseller_product_visibility (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  product_id    INT NOT NULL UNIQUE,
  is_resellable BOOLEAN NOT NULL DEFAULT TRUE,                           -- Flag kontrol admin
  updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 5. reseller_earnings: Audit pembagian profit & pendapatan mitra
-- ============================================
CREATE TABLE reseller_earnings (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  reseller_id     INT NOT NULL,
  order_id        INT NOT NULL,                                          -- Terhubung ke tabel order inti
  product_id      INT NOT NULL,
  quantity        INT NOT NULL,
  reseller_price  DECIMAL(15,2) NOT NULL,                                -- Nominal tagihan admin
  public_price    DECIMAL(15,2) NOT NULL,                                -- Acuan eceran standar
  margin_per_unit DECIMAL(15,2) NOT NULL,                                -- Margin profit bersih reseller
  total_margin    DECIMAL(15,2) NOT NULL,
  status          VARCHAR(30) NOT NULL DEFAULT 'pending',                -- 'pending', 'earned', 'cancelled'
  earned_at       DATETIME NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_admin_earn_reseller FOREIGN KEY (reseller_id) REFERENCES resellers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================
-- 6. invoices: Dokumen pencatatan cetak digital
-- ============================================
CREATE TABLE invoices (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  invoice_number  VARCHAR(50) NOT NULL UNIQUE,                           -- Format: INV-2026-06-0001
  order_id        INT NOT NULL UNIQUE,
  pdf_file_path   VARCHAR(500) NOT NULL,                                 -- Lokasi direktori internal absolut
  total_amount    DECIMAL(15,2) NOT NULL,
  issued_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

```

---

## 5. Struktur File Proyek (Admin Console Integration)

```
happy-bouquet-v2/
├── apps/
│   ├── backend/
│   │   └── src/
│   │       ├── models/
│   │       │   ├── adminUser.model.ts    # Model entitas administrator Sequelize
│   │       │   ├── reseller.model.ts     # Model relasi data reseller
│   │       │   └── resellerTierPrice.model.ts
│   │       └── controllers/
│   │           └── admin.reseller.controller.ts # API handler logika approval, tiering, dan verifikasi manual
│   └── admin-panel-frontend/             # Panel Admin Front-End (Vue 3 Architecture)
│       ├── src/
│       │   ├── assets/                   # Aset statis & style CSS Tailwind
│       │   ├── config/
│       │   │   └── constants.ts          # Defini kode status order & level peran user
│       │   ├── router/
│       │   │   ├── index.ts              # Pengonfigurasi routing Vue Router
│       │   │   └── guards.ts             # Route guard penilai kecocokan token admin via server
│       │   ├── store/
│       │   │   └── auth.ts               # Pinia store penampung data state sesi admin
│       │   ├── services/                 # Layer abstraksi request data HTTP API
│       │   │   ├── admin.service.ts      # Pengurus requst approval reseller & tier prices
│       │   │   └── order.service.ts      # Pengurus request verifikasi pembayaran manual
│       │   ├── views/                    # Komponen Kontainer Halaman Utama Vue
│       │   │   ├── Login.vue             # Halaman otorisasi masuk admin
│       │   │   ├── Dashboard.vue         # Dasbor ringkasan analitik real-time
│       │   │   ├── ResellerOverview.vue  # Panel monitoring & persetujuan akun kemitraan baru
│       │   │   ├── PricingMatrix.vue     # Tabel kelola input nominal harga tier per produk
│       │   │   └── OrderVerification.vue # Daftar audit berkas foto bukti transfer manual
│       │   ├── components/               # Komponen Reusable UI Atomik
│       │   │   ├── Sidebar.vue           # Navigasi utama panel pengendali admin
│       │   │   ├── ProofViewerModal.vue  # Modal komponen pratinjau pembaca foto bukti transfer
│       │   │   └── StatCard.vue          # Kartu visual indikator metrik performa toko
│       │   ├── App.vue
│       │   └── main.ts
│       ├── package.json
│       └── vite.config.ts

```

---

## 6. API Endpoint Reference (Admin Dedicated Routes)

Seluruh route di bawah ini diproteksi ketat menggunakan middleware pengecekan berkala peran multi-role (`verifyAdminToken`).

```
POST    /api/admin/auth/login                         Melakukan verifikasi kredensial & menerbitkan HttpOnly Cookie token admin
GET     /api/admin/auth/me                            Mengaudit ulang validitas sesi ketersediaan token admin secara berkala
GET     /api/admin/resellers                          Mengambil kumpulan list seluruh reseller (Filter: pending, active, suspended)
PATCH   /api/admin/resellers/:id/approve              Mengesahkan pendaftaran akun reseller menjadi aktif operasional
PATCH   /api/admin/resellers/:id/reject               Menolak pendaftaran pendaftaran dengan menyertakan payload alasan tertulis
PATCH   /api/admin/resellers/:id/suspend              Membekukan hak akses login panel dan penutupan paksa etalase katalog
PATCH   /api/admin/resellers/:id/tier                 Mengubah tingkat level kemitraan reseller ('silver' | 'gold' | 'platinum')
POST    /api/admin/products/tier-pricing              Menetapkan konfigurasi nominal harga grosir berjenjang per produk item
PATCH   /api/admin/products/:id/visibility            Menetapkan hak izin edar distribusi produk masuk etalase grosir reseller
GET     /api/admin/orders/pending-verification        Mengambil daftar transaksi pesanan yang telah mengunggah bukti transfer
PATCH   /api/admin/orders/:id/verify-payment          Mengubah status order menjadi confirmed pasca audit visual berkas manual
GET     /api/admin/invoices/:id/download              Melakukan streaming unduhan file fisik PDF invoice dari local storage

```

---

## 7. Standar API Response (Admin Context)

### Success Response (Pengambilan Data List Reseller)

```json
{
  "success": true,
  "data": [
    {
      "id": 5,
      "shop_name": "Rose Florist Mitra",
      "whatsapp_number": "628123456789",
      "tier": "gold",
      "status": "pending_review",
      "created_at": "2026-06-13T05:00:00.000Z"
    }
  ],
  "message": "Daftar pengajuan reseller berhasil dimuat.",
  "meta": {
    "page": 1,
    "limit": 10,
    "total": 1,
    "totalPages": 1
  }
}
```

### Error Response (Penolakan Approval Tanpa Alasan)

```json
{
  "success": false,
  "error": {
    "code": "INCOMPLETE_PAYLOAD",
    "message": "Aksi penolakan kemitraan wajib menyertakan alasan penolakan yang jelas.",
    "details": [
      {
        "field": "rejection_reason",
        "issue": "Nilai karakter string kosong tidak diizinkan."
      }
    ]
  }
}
```

---

## 8. Role & Permission Matrix (Admin Internal Level)

| Aksi Fungsional / Menu Panel              | Super Admin (Owner) | Staff Operasional | Reseller Partner         |
| ----------------------------------------- | ------------------- | ----------------- | ------------------------ |
| Create/Delete Akun Staff Baru             | ✓                   | —                 | —                        |
| Konfigurasi Setelan Aturan Dasar Sistem   | ✓                   | —                 | —                        |
| Verifikasi Manual & Konfirmasi Pembayaran | ✓                   | ✓                 | —                        |
| Eksekusi Approval / Rejection Reseller    | ✓                   | ✓                 | —                        |
| Manajemen Matriks Modifikasi Harga Tier   | ✓                   | ✓                 | —                        |
| Audit Laporan Profit Agregat Perusahaan   | ✓                   | —                 | —                        |
| Download & Cetak PDF Dokumen Invoice      | ✓                   | ✓                 | Terbatas (Milik Sendiri) |

---

## 9. Urutan Pengerjaan (Sprint Plan Panel Admin)

### Sprint 1 (Minggu 1–2): Struktur Model Admin, Auth Guard, & Layouting Vue

1. Membuat migrasi database tabel `admin_users` pada MariaDB dan menginisialisasi model data pendukung menggunakan Sequelize ORM.
2. Menyusun template arsitektur folder front-end panel admin berbasis Vue 3 Vite TypeScript.
3. Membuat fungsionalitas pengamanan HttpOnly Cookie di backend Express dan mengintegrasikannya dengan Pinia Auth Store beserta Router Navigation Guards Vue.
4. Membangun tata letak komponen global UI panel seperti Sidebar menu navigasi, Header, dan struktur penampung konten utama responsif.

### Sprint 2 (Minggu 3–4): Modul Verifikasi Mitra & Matriks Harga Grosir

1. Menghubungkan endpoint API peninjauan reseller ke front-end Vue menggunakan Axios dan TanStack Query.
2. Membuat tampilan halaman `ResellerOverview.vue` lengkap dengan tabel data interaktif untuk mengeksekusi aksi _Approve_, _Reject_, dan perubahan tingkat tier.
3. Membangun halaman `PricingMatrix.vue` yang menampilkan grid daftar produk utama sistem beserta form input penetapan harga grosir berjenjang (Silver, Gold, Platinum).
4. Mengimplementasikan validasi input sisi klien untuk mengunci parameter agar harga grosir tidak melampaui batas atas harga eceran publik.

### Sprint 3 (Minggu 5–6): Audit Pembayaran Manual, Invoice viewer, & Dashboard Metrik

1. Membangun antarmuka modul `OrderVerification.vue` untuk memuat data antrean pesanan masuk dari lini kemitraan reseller.
2. Mengembangkan komponen modal `ProofViewerModal.vue` yang menyajikan visualisasi pembaca berkas gambar bukti transfer bank langsung dari folder lokal backend.
3. Menghubungkan tombol eksekusi konfirmasi pembayaran yang memicu sistem database Sequelize untuk mengubah status pesanan menjadi `confirmed` sekaligus mengirimkan instruksi pembuatan PDF invoice ke BullMQ worker.
4. Menyusun visualisasi chart performa pada menu halaman utama dasbor admin untuk memantau total omset penjualan kotor, grafik komisi laba, dan counter pesanan terproses.

---

## 10. Environment Variables (Admin Integration)

### Backend Engine Environment Extension

```bash
# .env (apps/backend/.env Additions)
# Konfigurasi Akses Database MariaDB Core
DB_DIALECT=mariadb
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=happy_bouquet_db
DB_USER=root
DB_PASSWORD=rootsecurepassword123

# Enkripsi Token Otorisasi Sesi Khusus Admin Panel
JWT_ADMIN_COOKIE_NAME=hb_adm_secure_token
JWT_ADMIN_SECRET=critical_high_secured_admin_panel_token_secret_string_2026
JWT_ADMIN_EXPIRES_IN=8h

```

### Admin Front-End Environment

```bash
# .env (apps/admin-panel-frontend/.env)
VITE_APP_NAME="Happy Bouquet Admin Console"
VITE_API_BASE_URL=http://localhost:3001/api/admin
VITE_LOCAL_STORAGE_PUBLIC_URL=http://localhost:3001/storage

```

---

## 11. Konfigurasi Infrastruktur (Docker Compose Environment)

Gunakan susunan blok infrastruktur pendukung lokal berikut untuk menjalankan database MariaDB beserta Adminer sebagai pustaka penjelajah data visual admin selama masa pengerjaan:

```yaml
version: "3.8"

services:
  # Wadah Penyimpanan Basis Data Utama Sistem
  mariadb_hb:
    image: mariadb:10.11
    container_name: hb_mariadb_container
    environment:
      MARIADB_DATABASE: happy_bouquet_db
      MARIADB_USER: user_hb
      MARIADB_PASSWORD: securepassword123
      MARIADB_ROOT_PASSWORD: rootsecurepassword123
    ports:
      - "3306:3306"
    volumes:
      - mariadb_admin_data:/var/lib/mysql
    networks:
      - hb_admin_network
    restart: always

  # Wadah Manajemen Visual Database (Pengganti phpMyAdmin / pgAdmin)
  adminer_hb:
    image: adminer
    container_name: hb_adminer_container
    ports:
      - "8080:8080"
    networks:
      - hb_admin_network
    depends_on:
      - mariadb_hb
    restart: unless-stopped

volumes:
  mariadb_admin_data:
    driver: local

networks:
  hb_admin_network:
    driver: bridge
```

---

_Dokumen ini adalah acuan hidup — update seiring perkembangan proyek._

```

```
