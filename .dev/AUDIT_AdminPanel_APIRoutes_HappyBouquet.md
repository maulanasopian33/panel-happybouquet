# 🌸 LAPORAN AUDIT LENGKAP — Panel Admin & API Routes

## Happy Bouquet — PanelHappyBouquet v1.0 + API Routes v2.0

> **Tanggal Audit:** 13 Juni 2026  
> **Stack Frontend:** Vue 3 (Composition API) + TypeScript + Vite + TailwindCSS  
> **Stack Backend:** Node.js / Express / TypeScript / Sequelize / MySQL / Redis / Socket.io  
> **Auditor:** Code Architecture Review  
> **Sumber:** `admin-panel-kb.md` + `api_routes_kb.md`

---

## DAFTAR ISI

1. [Ringkasan Eksekutif](#1-ringkasan-eksekutif)
2. [Audit Struktur Folder Panel Admin](#2-audit-struktur-folder-panel-admin)
3. [Audit Penamaan Komponen & File](#3-audit-penamaan-komponen--file)
4. [Audit Layer Arsitektur Frontend](#4-audit-layer-arsitektur-frontend)
5. [Audit Keamanan Frontend](#5-audit-keamanan-frontend)
6. [Audit API Routes — Konsistensi & Kelengkapan](#6-audit-api-routes--konsistensi--kelengkapan)
7. [Audit Integrasi Frontend ↔ Backend](#7-audit-integrasi-frontend--backend)
8. [Temuan & Masalah Terklasifikasi](#8-temuan--masalah-terklasifikasi)
9. [Rekomendasi Fitur Admin Panel Baru](#9-rekomendasi-fitur-admin-panel-baru)
10. [Target Struktur Folder Final](#10-target-struktur-folder-final)
11. [Target Struktur API Routes Final](#11-target-struktur-api-routes-final)
12. [Panel Reseller — Desain & Spesifikasi](#12-panel-reseller--desain--spesifikasi)
13. [Rencana Implementasi](#13-rencana-implementasi)
14. [Kesimpulan](#14-kesimpulan)

---

## 1. RINGKASAN EKSEKUTIF

### 1.1 Penilaian Keseluruhan

| Kategori                       | Status                  | Nilai |
| ------------------------------ | ----------------------- | ----- |
| Struktur Folder Frontend       | 🟡 Sebagian Terstruktur | 65%   |
| Penamaan Komponen & File       | 🟡 Tidak Konsisten      | 60%   |
| Keamanan Auth Frontend         | 🔴 Kritis               | 40%   |
| Layer Arsitektur (Composables) | 🟡 Cukup                | 65%   |
| Kelengkapan Halaman/Views      | 🟡 Sebagian             | 60%   |
| Konsistensi API Routes         | 🟡 Cukup                | 70%   |
| Kelengkapan API Documentation  | 🟡 Parsial              | 55%   |
| Integrasi Frontend ↔ Backend   | 🟠 Ada Gap              | 55%   |
| Fitur Admin Panel              | 🟡 Belum Lengkap        | 60%   |
| Aksesibilitas & UX             | 🔴 Tidak Dibahas        | 30%   |

### 1.2 Statistik Temuan

| Tingkat     | Jumlah |
| ----------- | ------ |
| 🔴 Critical | 5      |
| 🟠 High     | 8      |
| 🟡 Medium   | 10     |
| 🟢 Low      | 9      |
| **Total**   | **32** |

### 1.3 Gap Terbesar yang Ditemukan

Dari KB yang ada, terdapat **gap serius** antara backend dan frontend:

```
BACKEND memiliki:              FRONTEND belum ada:
─────────────────              ───────────────────
Modul Reseller (7 endpoint)  → Panel Reseller belum ada
Modul Invoice (2 endpoint)   → Halaman Invoice belum ada
Modul Notifikasi             → Notifikasi center belum ada
Sistem Tier Price Reseller   → UI kelola tier price belum ada
Katalog Publik Reseller      → Frontend katalog belum ada
Earning/Komisi Reseller      → UI earning reseller belum ada
```

---

## 2. AUDIT STRUKTUR FOLDER PANEL ADMIN

### 2.1 Struktur Saat Ini (dengan penilaian)

```
PanelHappyBouquet/
├── .dev/                              ✅ Praktik baik
│   ├── admin-panel-kb.md
│   ├── audit-report.md
│   └── roadmap/
├── public/                            ✅
├── src/
│   ├── assets/                        ⚠️ Tidak ada subfolder (css, images, fonts)
│   ├── components/
│   │   ├── common/                    ✅ Toast, Modal, Spinner
│   │   ├── customer/                  ⚠️ Nama kurang spesifik
│   │   ├── finance/                   ✅
│   │   ├── product/                   ✅
│   │   ├── promo/                     ✅
│   │   ├── tiktok/                    ⚠️ Integrasi spesifik di dalam components
│   │   └── user/                      ⚠️ "user" terlalu generik (admin? staff?)
│   │
│   │   # 🔴 Folder yang TIDAK ADA tapi seharusnya ada:
│   │   ├── order/ (MISSING)           🔴 Tidak ada komponen order!
│   │   ├── material/ (MISSING)        🔴 Tidak ada komponen material/inventory!
│   │   ├── reseller/ (MISSING)        🔴 Fitur reseller belum ada komponen
│   │   ├── analytics/ (MISSING)       🔴 Chart & widget analytics tidak ada folder
│   │   └── layout/ (MISSING)          🔴 Komponen layout tidak terpisah
│   │
│   ├── composables/                   ⚠️ Tidak ada subfolder per domain
│   │   # Teridentifikasi dari KB:
│   │   ├── useInventory.ts            ✅
│   │   ├── useFinance.ts              ✅
│   │   # Yang TIDAK ADA:
│   │   ├── useOrders.ts (MISSING)     🔴
│   │   ├── useAuth.ts (MISSING)       🔴
│   │   ├── useReseller.ts (MISSING)   🔴
│   │   ├── useProducts.ts (MISSING)   🔴
│   │   └── useNotifications.ts (MISSING) 🔴
│   │
│   ├── layouts/
│   │   └── DefaultLayout.vue          ⚠️ Hanya 1 layout, tidak ada AuthLayout
│   │
│   ├── router/
│   │   └── index.ts                   🔴 Route guard hanya pakai localStorage,
│   │                                     tidak validasi token ke server
│   │
│   ├── services/
│   │   ├── authService.ts             ✅
│   │   ├── customerService.ts         ✅
│   │   └── userService.ts             ✅
│   │   # Yang TIDAK ADA:
│   │   ├── orderService.ts (MISSING)      🔴
│   │   ├── productService.ts (MISSING)    🔴
│   │   ├── inventoryService.ts (MISSING)  🔴
│   │   ├── financeService.ts (MISSING)    🔴
│   │   ├── resellerService.ts (MISSING)   🔴
│   │   ├── invoiceService.ts (MISSING)    🔴
│   │   ├── notificationService.ts (MISSING) 🔴
│   │   └── analyticsService.ts (MISSING)  🔴
│   │
│   ├── types/                         ⚠️ Ada tapi isinya tidak dijelaskan di KB
│   │
│   └── views/
│       ├── admin/
│       │   └── AnalyticsView.vue      ✅
│       ├── user/
│       │   └── TikTokPostView.vue     ⚠️ "user/" sebagai folder view tidak tepat
│       └── *.vue files (di root views/) ⚠️ View tidak terorganisir per domain
│
├── tailwind.config.js                 ✅
├── tsconfig.json                      ✅
├── vite.config.ts                     ✅
└── package.json                       ✅
```

### 2.2 Masalah Kritis Struktur

| #   | Masalah                                   | Dampak                                                              | Prioritas   |
| --- | ----------------------------------------- | ------------------------------------------------------------------- | ----------- |
| S1  | Views root tidak dikelompokkan per domain | Sulit navigasi, makin berantakan seiring project berkembang         | 🟠 High     |
| S2  | Services hanya ada 3 dari ~10 domain      | Kemungkinan ada API call langsung di composable/view (anti-pattern) | 🔴 Critical |
| S3  | Tidak ada folder `order/` di components   | Komponen order tersebar atau digabung di tempat yang tidak tepat    | 🔴 Critical |
| S4  | Composables tidak bersubfolder            | Akan tumbuh sangat besar dan sulit dicari                           | 🟡 Medium   |
| S5  | Hanya ada 1 layout (`DefaultLayout`)      | Tidak ada layout terpisah untuk halaman Login & Error               | 🟡 Medium   |
| S6  | `types/` tidak memiliki pembagian domain  | TypeScript types akan tumpang tindih                                | 🟡 Medium   |

---

## 3. AUDIT PENAMAAN KOMPONEN & FILE

### 3.1 Penamaan View Files

| File Saat Ini          | Masalah                                          | Rekomendasi                |
| ---------------------- | ------------------------------------------------ | -------------------------- |
| `AnalyticsView.vue`    | ✅ PascalCase, domain-first                      | Pertahankan pola ini       |
| `TikTokPostView.vue`   | ✅ Deskriptif                                    | Pertahankan                |
| `*.vue` di root views/ | ❌ Tidak dijelaskan, kemungkinan tidak konsisten | Lihat rekomendasi di bawah |

**Target penamaan views (semua PascalCase, dikelompokkan per domain):**

```
views/
├── auth/
│   ├── LoginView.vue
│   └── ForgotPasswordView.vue          ← BARU
├── dashboard/
│   └── DashboardView.vue
├── order/
│   ├── OrderListView.vue
│   ├── OrderDetailView.vue
│   └── OrderCreateView.vue             ← BARU (untuk input order manual)
├── product/
│   ├── ProductListView.vue
│   ├── ProductDetailView.vue
│   └── ProductFormView.vue
├── category/
│   └── CategoryView.vue
├── inventory/
│   ├── InventoryView.vue               ← Renamed dari posisi root
│   └── RestockView.vue                 ← BARU
├── finance/
│   ├── FinanceView.vue
│   ├── FundAccountView.vue
│   └── ExpenseView.vue                 ← BARU
├── customer/
│   ├── CustomerListView.vue
│   └── CustomerDetailView.vue
├── reseller/
│   ├── ResellerListView.vue            ← BARU
│   ├── ResellerDetailView.vue          ← BARU
│   ├── ResellerTierPriceView.vue       ← BARU
│   └── ResellerApprovalView.vue        ← BARU
├── promo/
│   ├── PromoListView.vue
│   └── PromoFormView.vue
├── invoice/
│   └── InvoiceView.vue                 ← BARU
├── report/
│   ├── SalesReportView.vue             ← BARU
│   └── ProfitReportView.vue
├── banner/
│   └── BannerView.vue
├── analytics/
│   └── AnalyticsView.vue               ← Dipindah dari admin/
├── settings/
│   ├── AppSettingsView.vue             ← BARU
│   └── TikTokSettingView.vue
└── staff/
    └── StaffManagementView.vue         ← BARU (renamed dari user/)
```

### 3.2 Penamaan Service Files

| Pattern Saat Ini     | Masalah                | Rekomendasi                                  |
| -------------------- | ---------------------- | -------------------------------------------- |
| `authService.ts`     | camelCase tanpa suffix | `auth.service.ts` (konsisten dengan backend) |
| `customerService.ts` | sama                   | `customer.service.ts`                        |
| `userService.ts`     | sama                   | `user.service.ts`                            |

**Rekomendasi:** Standardisasi ke `[domain].service.ts` (kebab-case + `.service.ts` suffix) untuk semua file service, konsisten dengan konvensi backend.

### 3.3 Penamaan Composable Files

| Pattern Saat Ini  | Masalah                          | Rekomendasi          |
| ----------------- | -------------------------------- | -------------------- |
| `useInventory.ts` | ✅ camelCase dengan prefix `use` | Pertahankan pola ini |
| `useFinance.ts`   | ✅                               | Pertahankan          |

**Tambahan composable yang dibutuhkan (lengkap):**

```
composables/
├── auth/
│   ├── useAuth.ts                  ← Login, logout, token, current user
│   └── usePermission.ts            ← Cek role dan permission
├── order/
│   ├── useOrders.ts                ← List, filter, pagination order
│   ├── useOrderDetail.ts           ← Detail, update status, konfirmasi
│   └── useOrderCreate.ts           ← Buat order manual
├── product/
│   ├── useProducts.ts
│   └── useProductForm.ts           ← Form create/edit product
├── inventory/
│   └── useInventory.ts             ← Sudah ada, pindahkan ke subfolder
├── finance/
│   └── useFinance.ts               ← Sudah ada, pindahkan ke subfolder
├── customer/
│   └── useCustomers.ts
├── reseller/
│   ├── useResellers.ts             ← Daftar & manajemen reseller
│   ├── useResellerApproval.ts      ← Approve/reject/suspend
│   └── useTierPrices.ts            ← Kelola harga tier
├── analytics/
│   └── useAnalytics.ts             ← Socket.io connection + state
├── notification/
│   └── useNotifications.ts         ← In-app notification center
├── invoice/
│   └── useInvoice.ts
└── ui/
    ├── useToast.ts                  ← Global toast notification
    ├── useModal.ts                  ← Global modal state
    └── useTable.ts                  ← Shared table pagination/sort state
```

---

## 4. AUDIT LAYER ARSITEKTUR FRONTEND

### 4.1 Pola Arsitektur Saat Ini

```
Views (*.vue)
    │
    ├── memanggil Composables (useInventory, useFinance)
    │       │
    │       ├── memanggil Services (authService, customerService)
    │       │       │
    │       │       └── Axios → Backend API
    │       │
    │       └── mengelola State lokal (ref, reactive)
    │
    └── memanggil Services LANGSUNG (❌ anti-pattern yang perlu diperbaiki)
```

**Masalah:** Dari KB terlihat bahwa hanya `useInventory` dan `useFinance` yang menggunakan composable. Kemungkinan besar views lain (`OrderDetailView`, `CustomerView`, dll.) memanggil service atau bahkan Axios langsung — ini melanggar separation of concerns.

### 4.2 Target Pola Arsitektur

```
Views/Components (UI only, tidak ada logic bisnis)
    │
    ▼
Composables (state management + business logic)
    │
    ▼
Services (HTTP client, hanya API calls)
    │
    ▼
Axios Instance (interceptors: token inject + error handling)
    │
    ▼
Backend API
```

**Aturan yang harus ditegakkan:**

- Views **tidak boleh** import service langsung
- Views **tidak boleh** menggunakan `axios` langsung
- Composables boleh panggil multiple services
- Services **tidak boleh** menyimpan state

### 4.3 Audit Axios Instance

**Masalah yang teridentifikasi:**

| #   | Masalah                                                                                        | Dampak                                                      |
| --- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| A1  | Dari KB: token diambil dari `localStorage` per request — apakah pakai interceptor atau manual? | Jika manual di tiap service → duplikasi kode                |
| A2  | Tidak ada response interceptor untuk handle 401 (token expired)                                | User tidak di-redirect ke login otomatis saat token expired |
| A3  | Tidak ada retry logic untuk request yang gagal (network error)                                 | UX buruk saat jaringan tidak stabil                         |
| A4  | Tidak ada request timeout konfigurasi                                                          | Request bisa hang selamanya                                 |
| A5  | Base URL dari `VITE_API_URL` — apakah ada fallback yang aman?                                  | Risk di production jika env tidak di-set                    |

**Target konfigurasi Axios yang benar:**

```typescript
// src/lib/axios.ts
import axios from "axios";
import router from "@/router";

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL,
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

// Request interceptor — inject token
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Response interceptor — handle 401 & 403
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      router.push("/login");
    }
    return Promise.reject(error);
  },
);

export default apiClient;
```

### 4.4 Audit State Management

**Kondisi saat ini:** Tidak ada global state management (Pinia/Vuex)

**Penilaian:**

| Aspek                 | Kondisi                  | Rekomendasi                                                                |
| --------------------- | ------------------------ | -------------------------------------------------------------------------- |
| State user (auth)     | Dari `localStorage`      | Pindah ke Pinia store `useAuthStore`                                       |
| State notifikasi      | Belum ada                | Buat Pinia store `useNotificationStore`                                    |
| State antar komponen  | Via composable singleton | Bisa diterima untuk sekarang, tapi pertimbangkan Pinia jika makin kompleks |
| State cart/order baru | Belum ada                | Jika ada form multi-step order, butuh Pinia                                |

**Rekomendasi:** Install `pinia` dan buat minimal 2 store:

```
src/stores/
├── auth.store.ts         ← user, token, role, isLoggedIn
└── notification.store.ts ← daftar notif, unread count
```

---

## 5. AUDIT KEAMANAN FRONTEND

### 🔴 CRITICAL

| ID  | Temuan                                                                           | Lokasi                               | Risiko                                                                                                                                | Perbaikan                                                                          |
| --- | -------------------------------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| FC1 | **Token JWT disimpan di `localStorage`**                                         | `LoginView.vue`, `DefaultLayout.vue` | XSS attack bisa steal token; script berbahaya akses `localStorage` dengan mudah                                                       | Simpan access token di memory (Pinia), refresh token di `httpOnly Cookie`          |
| FC2 | **Route guard hanya cek `localStorage` secara lokal** — tidak validasi ke server | `router/index.ts`                    | Siapapun bisa bypass guard dengan inject data palsu ke `localStorage`: `localStorage.setItem('user', JSON.stringify({role:'admin'}))` | Tambah endpoint `/api/auth/me` yang verify token ke server, panggil saat app mount |
| FC3 | **Role check hanya `=== 'admin'`** — tidak handle role `super_admin` dan `staff` | `router/index.ts`                    | Staff tidak bisa akses halaman yang seharusnya boleh diakses                                                                          | Buat utility `hasPermission(role, action)` yang handle semua role                  |
| FC4 | **Tidak ada proteksi XSS pada rendering konten dinamis**                         | Views yang render data dari API      | Jika backend mengembalikan HTML/script di data, Vue's `v-html` bisa rentan                                                            | Hindari `v-html`, pakai `innerText` atau sanitize dengan DOMPurify                 |
| FC5 | **Token tidak di-invalidate saat window/tab tertutup**                           | Session handling                     | Token tetap valid di localStorage selamanya (sampai manual logout)                                                                    | Set token expiry di localStorage, cek saat app mount                               |

### 🟠 HIGH

| ID  | Temuan                                                                         | Lokasi            | Perbaikan                                                          |
| --- | ------------------------------------------------------------------------------ | ----------------- | ------------------------------------------------------------------ |
| FH1 | Alert box digunakan untuk feedback auth denied (`Alert Denied` di route guard) | `router/index.ts` | Ganti dengan toast notification yang proper                        |
| FH2 | Tidak ada CSRF protection di form                                              | Semua form        | Tambahkan CSRF token header untuk state-changing requests          |
| FH3 | `VITE_API_URL` tidak divalidasi saat startup                                   | `vite.config.ts`  | Tambahkan validasi di `main.ts`                                    |
| FH4 | Tidak ada rate limiting di sisi frontend untuk request berulang                | Form login        | Disable tombol submit selama request berlangsung + tambah cooldown |
| FH5 | File upload tidak divalidasi tipe MIME di frontend sebelum dikirim             | Upload form       | Validasi tipe file di frontend sebelum request (defense in depth)  |

### 🟡 MEDIUM

| ID  | Temuan                                                                     | Perbaikan                                                                               |
| --- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| FM1 | `localStorage` dipakai sebagai "session backup" — ini antipattern keamanan | Gunakan `sessionStorage` untuk data sementara, atau Pinia + cookie                      |
| FM2 | Tidak ada logout otomatis saat idle (inactivity timeout)                   | Tambah idle detection (10-15 menit), auto-logout dan clear session                      |
| FM3 | Tidak ada refresh token mechanism                                          | Ketika access token expired, user harus login ulang — UX buruk dan sekuriti kurang baik |
| FM4 | Error response dari API ditampilkan langsung ke UI tanpa sanitasi          | Bisa expose stack trace atau error internal                                             |

---

## 6. AUDIT API ROUTES — KONSISTENSI & KELENGKAPAN

### 6.1 Penilaian Konsistensi dari KB Routes

#### Naming Convention URL

| Pola                            | Contoh dari KB                                     | Status                        | Rekomendasi                                                                                                   |
| ------------------------------- | -------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------------------------- |
| kebab-case resource             | `/api/reseller-tier-prices`                        | ✅                            | Pertahankan                                                                                                   |
| Gunakan noun, bukan verb        | `/api/admin/resellers/:id/approve`                 | ⚠️ Menggunakan verb `approve` | Pertahankan untuk action endpoints yang tidak sesuai CRUD standar — ini acceptable                            |
| Plural untuk collection         | `/api/admin/resellers`, `/api/notifications`       | ✅                            | Pertahankan                                                                                                   |
| Singular untuk action/singleton | `/api/reseller/dashboard`, `/api/reseller/profile` | ✅                            | Pertahankan                                                                                                   |
| Nested resource max 2 level     | `/api/catalog/:slug/whatsapp-link/:productId`      | ⚠️ 3 level nesting            | Refaktor ke `/api/whatsapp-link?slug=&productId=` atau `/api/catalog/:slug/products/:productId/whatsapp-link` |

#### HTTP Method Usage

| Endpoint               | Method di KB | Evaluasi                                                                |
| ---------------------- | ------------ | ----------------------------------------------------------------------- |
| Approve reseller       | `PATCH`      | ✅ Benar — partial update                                               |
| Reject reseller        | `PATCH`      | ✅ Benar                                                                |
| Toggle resellable      | `PATCH`      | ✅ Benar                                                                |
| Set tier prices (bulk) | `POST`       | ⚠️ Jika upsert → `POST` OK, tapi jika update existing → sebaiknya `PUT` |
| Upload payment proof   | `POST`       | ✅ Benar untuk file upload                                              |
| Get katalog publik     | `GET`        | ✅                                                                      |

#### Response Format Konsistensi

Dari KB, ada 2 masalah di response format:

**Masalah 1 — `data` field tidak konsisten:**

```json
// Endpoint daftar reseller — data adalah ARRAY
"data": [ { ... }, { ... } ]

// Endpoint dashboard reseller — data adalah OBJECT
"data": { "shop_name": ..., "earnings": { ... } }

// Endpoint ambil notifikasi — data adalah OBJECT yang berisi array
"data": { "logs": [ ... ], "total": 1, "page": 1 }
```

**Rekomendasi:** Standardisasi response untuk list endpoint:

```json
// STANDAR BARU untuk semua list endpoint:
{
  "success": true,
  "message": "...",
  "data": [ ... ],          // Selalu array untuk list
  "meta": {                 // Selalu ada untuk list endpoint
    "total": 25,
    "page": 1,
    "limit": 20,
    "total_pages": 2
  }
}

// STANDAR BARU untuk single resource:
{
  "success": true,
  "message": "...",
  "data": { ... }           // Selalu object untuk single resource
}
```

**Masalah 2 — Field naming di response tidak konsisten:**

```json
// Endpoint notifikasi menggunakan camelCase:
"sent_at": "...",
"createdAt": "..."    ← mix snake_case dan camelCase!

// Endpoint invoice:
"pdf_file_path": "...",   ← snake_case
"issued_at": "...",
"createdAt": "..."        ← camelCase
```

**Rekomendasi:** Standardisasi semua response field ke `snake_case`. Konfigurasi Sequelize dengan `underscored: true` dan snake_case transform di response.

### 6.2 Endpoint yang Hilang (Gap Analysis)

Berdasarkan fitur yang didokumentasikan di KB admin panel namun tidak ada di KB routes:

| Fitur Frontend                       | Endpoint yang Dibutuhkan                 | Status di KB Routes                  |
| ------------------------------------ | ---------------------------------------- | ------------------------------------ |
| Konfirmasi pembayaran order          | `PATCH /api/orders/:id/confirm-payment`  | 🔴 Tidak ada                         |
| Detail order (OrderDetailView)       | `GET /api/orders/:id`                    | 🔴 Tidak ada                         |
| List order + filter                  | `GET /api/orders`                        | 🔴 Tidak ada                         |
| Update status order                  | `PATCH /api/orders/:id/status`           | 🔴 Tidak ada                         |
| Analytics realtime (Socket.io event) | `emit join_admin_analytics`              | 🔴 Tidak didokumentasikan            |
| CRUD produk                          | `GET/POST/PUT/DELETE /api/products`      | 🔴 Tidak ada                         |
| CRUD kategori                        | `GET/POST/PUT/DELETE /api/categories`    | 🔴 Tidak ada                         |
| CRUD material/inventory              | `GET/POST/PUT/DELETE /api/materials`     | 🔴 Tidak ada                         |
| Laporan keuangan                     | `GET /api/reports/*`                     | 🔴 Tidak ada                         |
| CRUD promo                           | `GET/POST/PUT/DELETE /api/promos`        | 🔴 Tidak ada                         |
| CRUD hero banner                     | `GET/POST/PUT/DELETE /api/banners`       | 🔴 Tidak ada                         |
| CRUD order channel                   | `GET/POST/PUT/DELETE /api/channels`      | 🔴 Tidak ada                         |
| TikTok post video                    | `POST /api/tiktok/post`                  | 🔴 Tidak ada                         |
| TikTok settings                      | `GET/PUT /api/tiktok/settings`           | 🔴 Tidak ada                         |
| Suspend reseller                     | `PATCH /api/admin/resellers/:id/suspend` | 🔴 Tidak ada di KB (ada di addendum) |
| Ubah tier reseller                   | `PATCH /api/admin/resellers/:id/tier`    | 🔴 Tidak ada di KB                   |
| Mark notifikasi dibaca               | `PATCH /api/notifications/:id/read`      | 🔴 Tidak ada                         |
| Mark semua notif dibaca              | `PATCH /api/notifications/read-all`      | 🔴 Tidak ada                         |
| Download invoice                     | `GET /api/invoices/:orderId/download`    | ✅ Ada                               |
| Auth me (verify token)               | `GET /api/auth/me`                       | 🔴 Tidak ada (kritis untuk security) |
| Refresh token                        | `POST /api/auth/refresh-token`           | 🔴 Tidak ada                         |
| Logout                               | `POST /api/auth/logout`                  | 🔴 Tidak ada                         |

**Kesimpulan:** KB Routes yang ada hanya mendokumentasikan **~15 dari estimasi 80+ endpoint** yang dibutuhkan. Dokumentasi API sangat tidak lengkap.

### 6.3 Audit Keamanan API Routes

| ID  | Masalah                                                                         | Endpoint                                  | Perbaikan                                                         |
| --- | ------------------------------------------------------------------------------- | ----------------------------------------- | ----------------------------------------------------------------- |
| AR1 | Tidak ada dokumentasi rate limiting di routes manapun                           | Semua                                     | Tambahkan di dokumentasi + implementasi di backend                |
| AR2 | `GET /api/catalog/:slug` tidak ada pagination untuk `products`                  | Katalog publik                            | Tambah `?page=&limit=`                                            |
| AR3 | Upload payment proof tidak ada validasi tipe file di dokumentasi response error | `/api/reseller/orders/:id/upload-payment` | Dokumentasikan error response untuk invalid file type/size        |
| AR4 | Tidak ada dokumentasi error response untuk 401/403/404/500                      | Semua                                     | Tambahkan error response per endpoint                             |
| AR5 | Login response tidak include `refresh_token`                                    | `/api/auth/login`                         | Tambahkan `refresh_token` di response (simpan di httpOnly cookie) |

---

## 7. AUDIT INTEGRASI FRONTEND ↔ BACKEND

### 7.1 Gap Data Format

| Aspek            | Backend Response                                                                           | Frontend Expectation                                                  | Gap                                                 |
| ---------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- | --------------------------------------------------- |
| Timestamp format | `"2026-06-13T13:00:00.000Z"` (ISO UTC)                                                     | Tidak diketahui dari KB                                               | Pastikan frontend format ke timezone lokal          |
| Harga format     | `DECIMAL(15,2)` → `"150000.00"` (string dari JSON)                                         | Kemungkinan expect number                                             | Pastikan parse ke `Number` sebelum format ke Rupiah |
| Foto URL         | Relative path (`/uploads/products/rose.jpg`)                                               | `resolveImagePath()` di inventory — tapi apakah semua view pakai ini? | Buat 1 utility global, jangan per-view              |
| Pagination       | Response notif punya `total`, `page`, `totalPages` tapi reseller list tidak ada pagination | Tergantung implementasi                                               | Standardisasi seperti di 6.1                        |
| Array vs Object  | Tidak konsisten (lihat 6.1)                                                                | Frontend perlu tahu format pasti                                      | Standardisasi response                              |

### 7.2 Audit Socket.io Integration

Dari KB, alur analytics sudah didokumentasikan. Namun ada masalah:

| #   | Masalah                                                         | Dampak                                                                 |
| --- | --------------------------------------------------------------- | ---------------------------------------------------------------------- |
| SI1 | Tidak ada error handling jika Socket.io connection gagal        | Halaman analytics kosong tanpa feedback ke user                        |
| SI2 | Tidak ada reconnection logic di frontend                        | Jika koneksi terputus, data berhenti tanpa user tahu                   |
| SI3 | Socket connection tidak di-disconnect saat komponen di-unmount  | Memory leak — koneksi terus berjalan walau halaman sudah ditutup       |
| SI4 | Event `join_admin_analytics` tidak ada validasi token           | Siapapun bisa join room analytics jika Socket.io server tidak validasi |
| SI5 | Interval 5 detik dari backend tidak bisa dikonfigurasi frontend | Tidak ada loading indicator saat menunggu update                       |

**Target implementasi Socket.io yang benar:**

```typescript
// composables/analytics/useAnalytics.ts
import { ref, onMounted, onUnmounted } from "vue";
import { io, Socket } from "socket.io-client";
import { useAuthStore } from "@/stores/auth.store";

export function useAnalytics() {
  const socket = ref<Socket | null>(null);
  const activeVisitors = ref(0);
  const isConnected = ref(false);
  const connectionError = ref<string | null>(null);

  onMounted(() => {
    const auth = useAuthStore();
    socket.value = io(import.meta.env.VITE_SOCKET_URL, {
      auth: { token: auth.token }, // Kirim token untuk auth di socket
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socket.value.on("connect", () => {
      isConnected.value = true;
      socket.value?.emit("join_admin_analytics");
    });

    socket.value.on("analytics_update", (data) => {
      activeVisitors.value = data.activeVisitors;
      // ...update state lainnya
    });

    socket.value.on("connect_error", (err) => {
      connectionError.value = err.message;
    });
  });

  onUnmounted(() => {
    socket.value?.disconnect(); // ← WAJIB untuk cegah memory leak
    socket.value = null;
  });

  return { activeVisitors, isConnected, connectionError };
}
```

---

## 8. TEMUAN & MASALAH TERKLASIFIKASI

### 🔴 CRITICAL (5 temuan)

| ID  | Temuan                                                    | Lokasi                     | Perbaikan                                                    |
| --- | --------------------------------------------------------- | -------------------------- | ------------------------------------------------------------ |
| C1  | JWT token di `localStorage` — rentan XSS                  | `router/index.ts`, `Login` | Access token → Pinia memory; Refresh token → httpOnly cookie |
| C2  | Route guard bypass dengan localStorage injection          | `router/index.ts`          | Tambah `GET /api/auth/me` verification saat app mount        |
| C3  | Role check tidak handle `super_admin` dan `staff`         | Route guard                | Buat `hasPermission()` utility yang cover semua role         |
| C4  | Services mayoritas tidak ada (hanya 3 dari 10+)           | `src/services/`            | Buat semua service file per domain                           |
| C5  | Tidak ada komponen order padahal order adalah core bisnis | `src/components/`          | Buat `components/order/` dengan semua komponen order         |

### 🟠 HIGH (8 temuan)

| ID  | Temuan                                                                     | Perbaikan                                       |
| --- | -------------------------------------------------------------------------- | ----------------------------------------------- |
| H1  | Views tidak dikelompokkan per domain                                       | Reorganisasi `src/views/` per domain            |
| H2  | Tidak ada composable untuk domain order, auth, product, reseller           | Buat composable per domain                      |
| H3  | Axios interceptor tidak ada atau tidak lengkap                             | Buat `src/lib/axios.ts` terpusat                |
| H4  | Tidak ada handling 401 auto-redirect ke login                              | Tambah di Axios response interceptor            |
| H5  | Socket.io tidak di-disconnect saat unmount                                 | Tambah `onUnmounted(() => socket.disconnect())` |
| H6  | KB Routes hanya dokumentasikan 15 dari 80+ endpoint                        | Lengkapi dokumentasi API                        |
| H7  | Response format tidak konsisten (array vs object, camelCase vs snake_case) | Standardisasi response format                   |
| H8  | Tidak ada halaman/alur untuk fitur reseller di frontend                    | Buat semua views & composables reseller         |

### 🟡 MEDIUM (10 temuan)

| ID  | Temuan                                                          | Perbaikan                                                       |
| --- | --------------------------------------------------------------- | --------------------------------------------------------------- |
| M1  | Alert box di route guard — UX buruk                             | Ganti dengan toast/redirect                                     |
| M2  | Hanya 1 layout file, tidak ada AuthLayout                       | Buat `AuthLayout.vue` untuk halaman publik (login, dll)         |
| M3  | Tidak ada loading state global / skeleton screen                | Tambah skeleton loading per section                             |
| M4  | `resolveImagePath` didefinisikan per view, bukan global utility | Pindah ke `src/utils/image.helper.ts`                           |
| M5  | Tidak ada error boundary / fallback UI                          | Buat `ErrorView.vue` dan 404 handler                            |
| M6  | Tidak ada Pinia store untuk state global                        | Install Pinia, buat `auth.store.ts` dan `notification.store.ts` |
| M7  | Tidak ada pagination di list views                              | Semua list view harus punya pagination                          |
| M8  | Tidak ada fitur pencarian / filter di tabel admin               | Tambah search + filter ke semua list view                       |
| M9  | `types/` tidak diaudit — kemungkinan tidak lengkap              | Audit dan lengkapi TypeScript types                             |
| M10 | Tidak ada dark mode (opsional tapi professional)                | Pertimbangkan dengan TailwindCSS dark mode class                |

### 🟢 LOW (9 temuan)

| ID  | Temuan                                                           | Perbaikan                                                     |
| --- | ---------------------------------------------------------------- | ------------------------------------------------------------- |
| L1  | Folder `components/tiktok/` di dalam components — kurang modular | Pindah ke `src/integrations/tiktok/`                          |
| L2  | Folder `components/user/` ambigu                                 | Rename ke `components/staff/`                                 |
| L3  | Tidak ada Eslint/Prettier config di KB                           | Pastikan ada `.eslintrc` dan `.prettierrc`                    |
| L4  | Tidak ada `src/constants/` untuk konstanta global                | Buat untuk status order, role, dll                            |
| L5  | Tidak ada `src/utils/` untuk helper functions                    | Buat untuk format currency, date, dll                         |
| L6  | Tidak ada idle timeout / auto-logout                             | Tambah setelah 15 menit tidak aktif                           |
| L7  | Chart.js dependencies tidak diaudit                              | Pastikan `vue-chartjs` + `chart.js` ada di package.json       |
| L8  | Tidak ada error logging (Sentry/LogRocket)                       | Pertimbangkan untuk production                                |
| L9  | Tidak ada PWA support                                            | Pertimbangkan untuk akses offline atau mobile-like experience |

---

## 9. REKOMENDASI FITUR ADMIN PANEL BARU

### 9.1 Halaman yang Perlu Ditambahkan (Wajib)

#### A. Manajemen Order (MISSING — core bisnis!)

Admin panel saat ini tidak memiliki halaman manajemen order yang lengkap berdasarkan KB. Ini adalah **gap terbesar** karena order adalah inti dari bisnis.

```
Halaman yang dibutuhkan:
├── OrderListView.vue
│     ├── Tabel order dengan filter: status, payment_status, tanggal, channel
│     ├── Search by order_code atau nama customer
│     ├── Pagination
│     ├── Badge status berwarna
│     └── Quick action: lihat detail, konfirmasi bayar
│
├── OrderDetailView.vue (sudah ada di KB tapi perlu dikembangkan)
│     ├── Info customer + reseller (jika via reseller)
│     ├── Detail produk yang dipesan
│     ├── Timeline status order
│     ├── Preview bukti pembayaran
│     ├── Tombol: Konfirmasi Bayar, Mulai Produksi, Selesai, Batalkan
│     └── Catatan/notes dari customer/reseller
│
└── OrderCreateView.vue (BARU — untuk input order offline/manual)
      ├── Pilih customer (existing atau baru)
      ├── Pilih produk + qty
      ├── Input catatan khusus
      └── Pilih channel
```

#### B. Manajemen Reseller (MISSING — fitur baru)

```
Halaman yang dibutuhkan:
├── ResellerListView.vue
│     ├── Tabel reseller dengan filter: status, tier
│     ├── Badge status (pending_review, active, suspended)
│     └── Quick action: approve, reject, lihat detail
│
├── ResellerDetailView.vue
│     ├── Info profil reseller
│     ├── Statistik: total order, total margin yang dibayar
│     ├── Daftar order dari reseller ini
│     └── Tombol: Approve, Reject, Suspend, Ubah Tier
│
├── ResellerApprovalView.vue
│     └── Dashboard khusus: semua pending review dikelompokkan
│
└── ResellerTierPriceView.vue
      ├── Tabel produk × tier = harga
      ├── Edit inline harga per sel
      └── Toggle is_resellable per produk
```

#### C. Manajemen Invoice (MISSING)

```
InvoiceView.vue
├── Daftar invoice dengan filter: status, tanggal
├── Preview PDF inline di modal
├── Tombol download PDF
└── Generate invoice manual (jika order belum punya invoice)
```

#### D. Notification Center (MISSING)

```
Komponen NotificationBell.vue (di Header):
├── Badge jumlah notif yang belum dibaca
├── Dropdown list 5 notif terbaru
└── Link ke halaman semua notifikasi

NotificationListView.vue:
├── Daftar semua notifikasi
├── Mark as read (satu atau semua)
└── Filter: jenis notifikasi
```

#### E. App Settings (MISSING)

```
AppSettingsView.vue
├── Form konfigurasi toko: nama, WA, alamat
├── Toggle: maintenance mode, auto-approve reseller
├── Konfigurasi notifikasi (aktif/nonaktif per channel)
└── Konfigurasi order: min order, auto-cancel hours
```

### 9.2 Komponen Reusable yang Perlu Dibuat

```
components/common/
├── AppTable.vue             ← Tabel generic dengan sort, filter, pagination
├── AppPagination.vue        ← Komponen pagination reusable
├── AppBadge.vue             ← Badge status dengan warna dinamis
├── AppConfirmModal.vue      ← Modal konfirmasi sebelum aksi destruktif
├── AppEmptyState.vue        ← UI saat data kosong
├── AppSkeleton.vue          ← Loading skeleton placeholder
├── AppDateRangePicker.vue   ← Picker tanggal untuk filter laporan
├── AppFileUpload.vue        ← Upload file dengan preview
├── AppImagePreview.vue      ← Preview gambar dengan zoom
├── AppCurrencyInput.vue     ← Input angka dengan format Rupiah
├── AppStatusTimeline.vue    ← Timeline status order
└── AppExportButton.vue      ← Tombol export CSV/PDF

components/order/
├── OrderStatusBadge.vue     ← Badge status order berwarna
├── OrderTable.vue           ← Tabel daftar order
├── OrderDetailCard.vue      ← Card info detail order
├── OrderPaymentProof.vue    ← Preview bukti bayar + konfirmasi
├── OrderTimeline.vue        ← Timeline progres order
└── OrderFilterBar.vue       ← Bar filter: status, tanggal, channel

components/reseller/
├── ResellerCard.vue         ← Card info reseller
├── ResellerStatusBadge.vue  ← Badge status reseller
├── ResellerTierBadge.vue    ← Badge tier: Silver/Gold/Platinum
└── TierPriceTable.vue       ← Tabel edit harga tier

components/analytics/
├── VisitorChart.vue         ← Grafik garis tren pengunjung
├── DeviceDonut.vue          ← Donut chart device stats
├── TopProductsList.vue      ← Daftar produk terpopuler
└── RealtimeCounter.vue      ← Counter aktif visitor dengan animasi
```

### 9.3 Utility Functions yang Perlu Dibuat

```typescript
// src/utils/currency.helper.ts
export const formatRupiah = (amount: number): string =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(amount);

// src/utils/date.helper.ts
export const formatDate = (iso: string, format?: string): string => { ... };
export const timeAgo = (iso: string): string => { ... };

// src/utils/image.helper.ts
export const resolveImageUrl = (path: string | null): string => {
  if (!path) return '/placeholder.jpg';
  return `${import.meta.env.VITE_API_URL}${path}`;
};

// src/utils/order.helper.ts
export const getStatusColor = (status: string): string => { ... };
export const getStatusLabel = (status: string): string => { ... };

// src/constants/order.constants.ts
export const ORDER_STATUSES = ['pending', 'confirmed', 'in_production', 'completed', 'cancelled'];
export const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded'];

// src/constants/reseller.constants.ts
export const RESELLER_TIERS = ['silver', 'gold', 'platinum'];
export const RESELLER_STATUSES = ['pending_review', 'active', 'suspended', 'rejected'];
```

---

## 10. TARGET STRUKTUR FOLDER FINAL

```
PanelHappyBouquet/
├── .dev/
├── public/
├── src/
│   ├── assets/
│   │   ├── styles/
│   │   │   ├── main.css
│   │   │   └── variables.css
│   │   └── images/
│   │       ├── logo.svg
│   │       └── placeholder.jpg
│   │
│   ├── components/
│   │   ├── common/                    ← AppTable, AppModal, AppBadge, dll (lihat 9.2)
│   │   ├── order/                     ← ✨ BARU
│   │   ├── product/
│   │   ├── inventory/                 ← Renamed dari material/
│   │   ├── finance/
│   │   ├── customer/
│   │   ├── reseller/                  ← ✨ BARU
│   │   ├── promo/
│   │   ├── banner/                    ← ✨ BARU
│   │   ├── analytics/                 ← ✨ BARU (pisah dari admin/)
│   │   ├── invoice/                   ← ✨ BARU
│   │   ├── notification/              ← ✨ BARU
│   │   └── staff/                     ← Renamed dari user/
│   │
│   ├── composables/
│   │   ├── auth/
│   │   │   ├── useAuth.ts             ← ✨ BARU
│   │   │   └── usePermission.ts       ← ✨ BARU
│   │   ├── order/
│   │   │   ├── useOrders.ts           ← ✨ BARU
│   │   │   └── useOrderDetail.ts      ← ✨ BARU
│   │   ├── product/
│   │   │   └── useProducts.ts         ← ✨ BARU
│   │   ├── inventory/
│   │   │   └── useInventory.ts        ← Pindah ke subfolder
│   │   ├── finance/
│   │   │   └── useFinance.ts          ← Pindah ke subfolder
│   │   ├── customer/
│   │   │   └── useCustomers.ts        ← ✨ BARU
│   │   ├── reseller/
│   │   │   ├── useResellers.ts        ← ✨ BARU
│   │   │   ├── useResellerApproval.ts ← ✨ BARU
│   │   │   └── useTierPrices.ts       ← ✨ BARU
│   │   ├── analytics/
│   │   │   └── useAnalytics.ts        ← ✨ BARU (Socket.io logic)
│   │   ├── notification/
│   │   │   └── useNotifications.ts    ← ✨ BARU
│   │   ├── invoice/
│   │   │   └── useInvoice.ts          ← ✨ BARU
│   │   └── ui/
│   │       ├── useToast.ts
│   │       ├── useModal.ts
│   │       └── useTable.ts            ← ✨ BARU
│   │
│   ├── layouts/
│   │   ├── DefaultLayout.vue          ← Layout utama (sidebar + header)
│   │   └── AuthLayout.vue             ← ✨ BARU (layout login/publik)
│   │
│   ├── lib/
│   │   └── axios.ts                   ← ✨ BARU (centralized Axios instance)
│   │
│   ├── router/
│   │   ├── index.ts                   ← Route definitions
│   │   ├── guards.ts                  ← ✨ BARU (pisah route guards ke file sendiri)
│   │   └── routes/                    ← ✨ BARU (pisah routes per domain)
│   │       ├── auth.routes.ts
│   │       ├── order.routes.ts
│   │       ├── product.routes.ts
│   │       ├── reseller.routes.ts
│   │       ├── finance.routes.ts
│   │       └── analytics.routes.ts
│   │
│   ├── services/
│   │   ├── auth.service.ts            ← Rename: authService.ts → auth.service.ts
│   │   ├── order.service.ts           ← ✨ BARU
│   │   ├── product.service.ts         ← ✨ BARU
│   │   ├── category.service.ts        ← ✨ BARU
│   │   ├── inventory.service.ts       ← ✨ BARU
│   │   ├── finance.service.ts         ← ✨ BARU
│   │   ├── customer.service.ts        ← Rename: customerService.ts
│   │   ├── reseller.service.ts        ← ✨ BARU
│   │   ├── invoice.service.ts         ← ✨ BARU
│   │   ├── notification.service.ts    ← ✨ BARU
│   │   ├── promo.service.ts           ← ✨ BARU
│   │   ├── banner.service.ts          ← ✨ BARU
│   │   ├── analytics.service.ts       ← ✨ BARU
│   │   ├── tiktok.service.ts          ← ✨ BARU
│   │   └── user.service.ts            ← Rename: userService.ts
│   │
│   ├── stores/                        ← ✨ BARU (Pinia stores)
│   │   ├── auth.store.ts
│   │   └── notification.store.ts
│   │
│   ├── types/
│   │   ├── auth.types.ts
│   │   ├── order.types.ts             ← ✨ BARU
│   │   ├── product.types.ts           ← ✨ BARU
│   │   ├── reseller.types.ts          ← ✨ BARU
│   │   ├── finance.types.ts           ← ✨ BARU
│   │   ├── notification.types.ts      ← ✨ BARU
│   │   └── api.types.ts               ← ✨ BARU (response format types)
│   │
│   ├── utils/
│   │   ├── currency.helper.ts         ← ✨ BARU
│   │   ├── date.helper.ts             ← ✨ BARU
│   │   ├── image.helper.ts            ← ✨ BARU (resolveImageUrl global)
│   │   └── order.helper.ts            ← ✨ BARU (status color, label)
│   │
│   ├── constants/
│   │   ├── order.constants.ts         ← ✨ BARU
│   │   ├── reseller.constants.ts      ← ✨ BARU
│   │   └── role.constants.ts          ← ✨ BARU
│   │
│   ├── views/                         ← Reorganisasi per domain (lihat 3.1)
│   │   ├── auth/
│   │   ├── dashboard/
│   │   ├── order/
│   │   ├── product/
│   │   ├── inventory/
│   │   ├── finance/
│   │   ├── customer/
│   │   ├── reseller/                  ← ✨ BARU
│   │   ├── promo/
│   │   ├── invoice/                   ← ✨ BARU
│   │   ├── report/
│   │   ├── analytics/
│   │   ├── settings/
│   │   ├── banner/
│   │   └── staff/
│   │
│   ├── App.vue
│   └── main.ts
│
├── .eslintrc.cjs                      ← ✨ BARU jika belum ada
├── .prettierrc                        ← ✨ BARU jika belum ada
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
└── package.json
```

---

## 11. TARGET STRUKTUR API ROUTES FINAL

Dokumentasi lengkap semua endpoint yang harus ada:

### Auth Module

```
POST   /api/auth/login
POST   /api/auth/logout             ← TAMBAH
POST   /api/auth/refresh-token      ← TAMBAH
GET    /api/auth/me                 ← TAMBAH (verify token + get profile)
POST   /api/auth/forgot-password    ← TAMBAH
POST   /api/auth/reset-password     ← TAMBAH
```

### Admin — Core Management

```
GET    /api/admin/dashboard          ← Stats overview untuk admin
GET    /api/admin/orders             ← Semua order (admin view + filter)
PATCH  /api/admin/orders/:id/confirm-payment
PATCH  /api/admin/orders/:id/status
GET    /api/admin/customers
GET    /api/admin/customers/:id
```

### Products

```
GET    /api/products                 ← Public + admin
POST   /api/products                 ← Admin only
GET    /api/products/:slug
PUT    /api/products/:id
DELETE /api/products/:id
PATCH  /api/products/:id/toggle-active
PATCH  /api/admin/products/:id/resellable  ← ✅ Sudah ada di KB
```

### Categories

```
GET    /api/categories
POST   /api/categories               ← Admin
PUT    /api/categories/:id           ← Admin
DELETE /api/categories/:id           ← Admin
```

### Orders

```
GET    /api/orders                   ← Customer: order milik sendiri; Admin: semua
POST   /api/orders                   ← Customer: buat order
GET    /api/orders/:id
PATCH  /api/orders/:id/cancel
POST   /api/orders/:id/upload-payment ← Upload bukti bayar (customer)
PATCH  /api/orders/:id/confirm-payment ← Konfirmasi bayar (admin)
PATCH  /api/orders/:id/status         ← Update status (admin)
```

### Inventory / Materials

```
GET    /api/materials
POST   /api/materials
GET    /api/materials/:id
PUT    /api/materials/:id
DELETE /api/materials/:id
POST   /api/materials/:id/restock    ← ✨ Log restock + tambah stok
```

### Financial

```
GET    /api/finance/summary          ← Balance sheet summary
GET    /api/finance/fund-accounts
POST   /api/finance/fund-accounts
GET    /api/finance/transactions
POST   /api/finance/transactions
GET    /api/finance/profit-allocations
POST   /api/finance/expenses         ← ✨ BARU
GET    /api/finance/expenses
```

### Reports

```
GET    /api/reports/sales            ?start=&end=&group_by=product|channel|reseller
GET    /api/reports/profit           ?start=&end=
GET    /api/reports/material-usage   ?start=&end=
GET    /api/reports/customer-retention
GET    /api/reports/revenue-chart    ?period=daily|weekly|monthly
```

### Reseller (Reseller Panel)

```
POST   /api/reseller/register        ← ✅ Ada di KB
GET    /api/reseller/dashboard        ← ✅ Ada di KB
GET    /api/reseller/profile
PUT    /api/reseller/profile
GET    /api/reseller/products         ← Produk + harga tier sesuai tier reseller
GET    /api/reseller/orders           ← Order yang dibuat reseller
POST   /api/reseller/orders           ← ✅ Ada di KB
GET    /api/reseller/orders/:id
POST   /api/reseller/orders/:id/upload-payment  ← ✅ Ada di KB
GET    /api/reseller/clients
POST   /api/reseller/clients          ← ✅ Ada di KB
GET    /api/reseller/clients/:id
PUT    /api/reseller/clients/:id
DELETE /api/reseller/clients/:id
GET    /api/reseller/earnings         ← ✅ Ada di KB
GET    /api/reseller/earnings/summary
GET    /api/reseller/catalog-settings
PUT    /api/reseller/catalog-settings
GET    /api/reseller/whatsapp-template
PUT    /api/reseller/whatsapp-template
```

### Admin — Reseller Management

```
GET    /api/admin/resellers          ← ✅ Ada di KB
GET    /api/admin/resellers/:id
PATCH  /api/admin/resellers/:id/approve   ← ✅ Ada di KB
PATCH  /api/admin/resellers/:id/reject    ← ✅ Ada di KB
PATCH  /api/admin/resellers/:id/suspend   ← TAMBAH
PATCH  /api/admin/resellers/:id/tier      ← TAMBAH
GET    /api/admin/resellers/:id/orders
GET    /api/admin/resellers/:id/earnings
GET    /api/admin/reseller-tier-prices
POST   /api/admin/reseller-tier-prices    ← ✅ Ada di KB
PUT    /api/admin/reseller-tier-prices/:id
```

### Public Catalog (Reseller)

```
GET    /api/catalog/:slug                           ← ✅ Ada di KB
GET    /api/catalog/:slug/products
GET    /api/catalog/:slug/products/:productId
GET    /api/catalog/:slug/products/:productId/whatsapp-link  ← Refaktor dari /whatsapp-link/:productId
```

### Invoice

```
GET    /api/invoices/:orderId         ← ✅ Ada di KB
GET    /api/invoices/:orderId/download ← ✅ Ada di KB
POST   /api/invoices/generate/:orderId ← Admin generate manual
```

### Notifications

```
GET    /api/notifications             ← ✅ Ada di KB (dengan pagination)
PATCH  /api/notifications/:id/read    ← TAMBAH
PATCH  /api/notifications/read-all    ← TAMBAH
DELETE /api/notifications/:id         ← TAMBAH
```

### Promos

```
GET    /api/promos
POST   /api/promos                    ← Admin
GET    /api/promos/:id
PUT    /api/promos/:id                ← Admin
DELETE /api/promos/:id                ← Admin
POST   /api/promos/validate           ← Validate promo code saat checkout
```

### Hero Banners

```
GET    /api/banners
POST   /api/banners                   ← Admin
PUT    /api/banners/:id               ← Admin
DELETE /api/banners/:id               ← Admin
PATCH  /api/banners/reorder           ← Admin (update display_order)
```

### TikTok

```
GET    /api/tiktok/settings
PUT    /api/tiktok/settings
POST   /api/tiktok/post               ← Upload + publish video
GET    /api/tiktok/auth/callback      ← OAuth callback
```

### Settings

```
GET    /api/settings/public           ← Publik (nama toko, WA, dll)
GET    /api/admin/settings            ← Admin: semua setting
PUT    /api/admin/settings/:key       ← Update satu setting
```

---

## 12. PANEL RESELLER — DESAIN & SPESIFIKASI

Panel reseller adalah **aplikasi Vue 3 terpisah** atau **subdomain/subroute** dari admin panel dengan akses yang dibatasi. Berikut spesifikasi lengkapnya:

### 12.1 Opsi Implementasi

| Opsi                              | Deskripsi                                                              | Pros                                  | Cons                         |
| --------------------------------- | ---------------------------------------------------------------------- | ------------------------------------- | ---------------------------- |
| **A. Subdomain Terpisah**         | `reseller.happybouquet.com` — app Vue sendiri                          | Completely isolated, branding sendiri | 2 project Vue untuk maintain |
| **B. Sub-route di App yang Sama** | `admin.happybouquet.com/reseller/*` — satu Vue app, role-based routing | 1 project, share komponen             | Route guard harus ketat      |
| **C. Halaman Publik Static**      | Next.js / Nuxt untuk katalog publik                                    | SEO-friendly                          | Tech stack berbeda           |

**Rekomendasi:** Opsi B (sub-route) untuk jangka pendek, Opsi A jika skala besar.

### 12.2 Halaman Panel Reseller

```
/reseller/login          ← Login khusus reseller
/reseller/dashboard      ← Overview: order, earning, notifikasi
/reseller/orders         ← Daftar order yang dibuat reseller
/reseller/orders/create  ← Form buat order baru ke admin
/reseller/orders/:id     ← Detail order + upload bukti bayar
/reseller/clients        ← Manajemen data client (CRM mini)
/reseller/clients/new    ← Tambah client baru
/reseller/clients/:id    ← Detail client + riwayat order
/reseller/products       ← Katalog produk + harga reseller (tier)
/reseller/earnings       ← Laporan komisi/margin
/reseller/catalog        ← Preview & pengaturan katalog publik
/reseller/profile        ← Profil toko, WA, slug, template WA
```

### 12.3 Halaman Katalog Publik (Frontend Customer Reseller)

Ini adalah halaman yang dilihat oleh **client** reseller. Diakses melalui URL:
`happybouquet.com/r/{slug}` atau `{slug}.happybouquet.com`

```
Katalog Publik — fitur yang perlu ada:
├── Header: Nama toko, logo, bio, announcement banner
├── Produk grid: foto, nama, harga publik
├── Filter: kategori (jika ada)
├── Tombol "Pesan via WhatsApp" per produk
│     └── Generate WA link otomatis dengan template pesan
├── Modal detail produk (popup)
│     ├── Foto produk
│     ├── Deskripsi
│     ├── Harga
│     └── Tombol Pesan via WhatsApp
└── Footer: info toko, jam operasional
```

**Implementasi WA Link:**

```typescript
// utils/whatsapp.helper.ts
export const generateWALink = (
  resellerPhone: string,
  template: string,
  variables: { product_name: string; price: string; shop_name: string },
): string => {
  const message = template
    .replace("{product_name}", variables.product_name)
    .replace("{price}", variables.price)
    .replace("{shop_name}", variables.shop_name);

  const encoded = encodeURIComponent(message);
  return `https://wa.me/${resellerPhone}?text=${encoded}`;
};
```

### 12.4 Komponen Khusus Panel Reseller

```
src/components/reseller-panel/
├── ResellerSidebar.vue          ← Sidebar navigasi reseller
├── ResellerHeader.vue           ← Header dengan tier badge + notif
├── OrderCreateForm.vue          ← Form buat order ke admin
│     ├── Pilih produk dari katalog reseller
│     ├── Pilih/input data client
│     ├── Input catatan ke admin
│     └── Preview total harga (harga reseller)
├── ClientForm.vue               ← Form tambah/edit client
├── ClientList.vue               ← Tabel daftar client dengan search
├── EarningCard.vue              ← Card info margin per order
├── EarningSummary.vue           ← Summary total earning per bulan
├── CatalogPreview.vue           ← Preview katalog dari sisi reseller
└── WaTemplateEditor.vue         ← Editor template pesan WA dengan preview
```

---

## 13. RENCANA IMPLEMENTASI

### Sprint 1 — Security & Architecture Fix (1 minggu)

| Tugas                                               | File                         | Estimasi |
| --------------------------------------------------- | ---------------------------- | -------- |
| Buat `src/lib/axios.ts` terpusat + interceptors     | `src/lib/axios.ts`           | 4 jam    |
| Perbaiki route guard + tambah `/api/auth/me` verify | `router/guards.ts`           | 3 jam    |
| Install Pinia + buat `auth.store.ts`                | `src/stores/auth.store.ts`   | 3 jam    |
| Pindah token dari localStorage ke Pinia + cookie    | `auth.store.ts`, `Login.vue` | 4 jam    |
| Buat `usePermission.ts` untuk multi-role check      | `composables/auth/`          | 2 jam    |
| Tambah endpoint `GET /api/auth/me` di backend       | Backend                      | 2 jam    |
| Tambah `POST /api/auth/logout` di backend           | Backend                      | 1 jam    |
| Fix Socket.io: disconnect di onUnmounted            | `AnalyticsView.vue`          | 1 jam    |
| Reorganisasi struktur folder (rename + pindah file) | Semua                        | 4 jam    |

### Sprint 2 — Core Missing Features (2 minggu)

| Tugas                                                             | Estimasi |
| ----------------------------------------------------------------- | -------- |
| Buat semua service files yang hilang (10 file)                    | 2 hari   |
| Buat `OrderListView.vue` + `useOrders.ts`                         | 2 hari   |
| Buat `OrderDetailView.vue` (lengkap) + `useOrderDetail.ts`        | 2 hari   |
| Buat komponen `AppTable.vue`, `AppBadge.vue`, `AppPagination.vue` | 1 hari   |
| Buat `notification.store.ts` + `NotificationBell.vue`             | 1 hari   |
| Buat `InvoiceView.vue` + `useInvoice.ts`                          | 1 hari   |
| Buat `utils/` (currency, date, image, order helpers)              | 1 hari   |

### Sprint 3 — Reseller Admin Panel (2-3 minggu)

| Tugas                                                | Estimasi |
| ---------------------------------------------------- | -------- |
| Backend: semua endpoint reseller yang hilang         | 3 hari   |
| `ResellerListView.vue` + filter + quick actions      | 2 hari   |
| `ResellerDetailView.vue` + approve/reject/suspend UI | 2 hari   |
| `ResellerTierPriceView.vue` (tabel edit inline)      | 2 hari   |
| `ResellerApprovalView.vue` (dashboard pending)       | 1 hari   |

### Sprint 4 — Reseller Panel (Reseller's POV) (2-3 minggu)

| Tugas                                          | Estimasi |
| ---------------------------------------------- | -------- |
| Setup routing reseller (`/reseller/*`) + guard | 1 hari   |
| Layout reseller (sidebar, header berbeda)      | 1 hari   |
| Dashboard reseller                             | 1 hari   |
| Order create form (pilih produk + client)      | 2 hari   |
| Client management (CRM mini)                   | 2 hari   |
| Earning report                                 | 1 hari   |
| Catalog settings + WA template editor          | 2 hari   |

### Sprint 5 — Katalog Publik Reseller (1-2 minggu)

| Tugas                                          | Estimasi |
| ---------------------------------------------- | -------- |
| Setup halaman katalog publik `/r/:slug`        | 1 hari   |
| Grid produk + detail modal                     | 2 hari   |
| WA link generator + integration                | 1 hari   |
| Catalog settings (warna, banner, announcement) | 1 hari   |
| Responsif mobile (kritis untuk katalog publik) | 1 hari   |

---

## 14. KESIMPULAN

### Strengths

- Stack pilihan (Vue 3 + TypeScript + Vite + Tailwind) sudah modern dan tepat
- Pemisahan composables dari views adalah pola yang benar
- `resolveImagePath` menunjukkan awareness terhadap masalah URL relatif
- Chart.js + Socket.io integration untuk analytics real-time adalah fitur premium
- Pola penamaan PascalCase untuk komponen dan View sudah benar

### Top 5 Perbaikan Wajib (Sebelum Production)

| #   | Perbaikan                                                                        | Dampak                |
| --- | -------------------------------------------------------------------------------- | --------------------- |
| 1   | **Perbaiki token storage** — pindah dari localStorage ke Pinia + httpOnly cookie | Security critical     |
| 2   | **Perbaiki route guard** — verifikasi ke server via `/api/auth/me`               | Security critical     |
| 3   | **Buat semua service files** — 10+ service yang hilang                           | Architecture critical |
| 4   | **Buat halaman order lengkap** — core bisnis belum ada UI-nya                    | Business critical     |
| 5   | **Standardisasi response format API** — snake_case, consistent structure         | Integration critical  |

### Estimasi Effort Keseluruhan

| Fase                        | Durasi          | Output                          |
| --------------------------- | --------------- | ------------------------------- |
| Security & Architecture Fix | 1 minggu        | Panel aman & terstruktur        |
| Core Missing Features       | 2 minggu        | Panel fungsional penuh          |
| Reseller Admin Panel        | 2-3 minggu      | Admin bisa kelola reseller      |
| Reseller Panel              | 2-3 minggu      | Reseller punya panel sendiri    |
| Katalog Publik              | 1-2 minggu      | Client bisa pesan via WA        |
| **Total**                   | **8-11 minggu** | **Platform e-commerce lengkap** |

---

> **Dokumen ini** adalah laporan audit ketiga, fokus pada admin panel frontend dan API routes.  
> Baca bersama dengan: `AUDIT_LAPORAN_HappyBouquet_API.md` dan `AUDIT_ADDENDUM_Fitur_Profesional_&_Sistem_Reseller.md`  
> untuk gambaran lengkap keseluruhan sistem.
