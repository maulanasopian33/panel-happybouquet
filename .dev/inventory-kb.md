# HappyBouquet: Inventory Knowledge Base (KB)

Dokumen ini berisi basis pengetahuan (Knowledge Base) lengkap mengenai arsitektur, integrasi, dan cara kerja fitur **Inventory (Manajemen Material)** pada aplikasi HappyBouquet (Panel Frontend & Backend API).

---

## 1. Konsep Utama (Domain Logic)
Fitur Inventory pada HappyBouquet dikhususkan untuk melacak stok **Material** mentah (bahan baku) yang digunakan untuk menyusun sebuah produk (*bouquet*). 

Entitas utama dalam fitur ini adalah `Material` yang menyimpan informasi stok, harga modal, tipe satuan, batas aman stok, serta foto referensi barang.

### 1.1 Struktur Data (Model Material)
```typescript
interface MaterialInput {
  name: string;
  category: string;
  unit: string;
  pricePerUnit: number;
  stock: number;
  minStock: number;
  photo?: File;
}
```

- `stock`: Jumlah ketersediaan barang saat ini di gudang.
- `minStock`: Batas minimum peringatan stok menipis. Jika `stock <= minStock`, material akan masuk ke dalam daftar kritis (Low Stock).
- `pricePerUnit`: Harga beli modal per satuan barang (untuk perhitungan estimasi profit margin).
- `photo`: Gambar pendukung material (Opsional, diunggah via FormData).

---

## 2. Backend API Integration
Backend (Node.js/Express) menyediakan arsitektur REST API murni untuk operasi CRUD pada *Materials*.

### 2.1 Endpoint List
Semua endpoint berawalan `/api/v1/materials` dan membutuhkan autentikasi Bearer Token (JWT).

| Method | Endpoint | Deskripsi | Format Payload |
|---|---|---|---|
| **GET** | `/materials` | Mengambil seluruh data material. | - |
| **POST** | `/materials` | Menambahkan material baru. | `multipart/form-data` |
| **PUT** | `/materials/:id` | Mengubah data material yang ada. | `multipart/form-data` / `application/json` |
| **DELETE** | `/materials/:id` | Menghapus material dari database. | - |

> [!NOTE] 
> Saat mengirim foto (photo), payload **harus** menggunakan tipe `multipart/form-data`. Jika hanya melakukan update field string/number tanpa merubah foto, payload menggunakan format `application/json` murni untuk efisiensi HTTP.

---

## 3. Frontend Architecture (Panel Vue 3)
Pada antarmuka admin (PanelHappyBouquet), logika Inventory dienkapsulasi secara terpusat di dalam Composable Pattern: `src/composables/useInventory.ts`.

### 3.1 Fungsi & Properti (`useInventory`)
Composable ini mereturn object reaktif untuk digunakan oleh Views (`InventoryView.vue`).

* **State**:
  * `materials (Ref<Material[]>)`: Array reaktif yang menyimpan data seluruh material.
  * `loading (Ref<boolean>)`: Indikator pemrosesan asinkronus (untuk state spinner/disabled button).
  * `error (Ref<string | null>)`: Menampung pesan error dari Exception/HTTP response yang gagal.
* **Getters (Computed)**:
  * `lowStockMaterials`: Memfilter otomatis daftar material yang jumlah `stock` nya sudah mencapai atau di bawah `minStock`. Sangat berguna untuk memberikan peringatan cepat kepada Admin di Dashboard.
* **Actions**:
  * `fetchMaterials()`: Melakukan GET HTTP request ke server untuk me-refresh data `materials`.
  * `getMaterial(id)`: Mencari material spesifik dari state lokal.
  * `addMaterial(input)`: Melakukan konversi data input ke `FormData` secara otomatis dan melakukan HTTP POST request.
  * `updateMaterial(id, input)`: Melakukan pengecekan pintar. Jika `input.photo` ada, akan dikirim via FormData. Jika tidak, akan dikirimkan via JSON biasa.
  * `deleteMaterial(id)`: Melakukan operasi DELETE lalu me-refresh ulang list.

### 3.2 Tampilan Antarmuka (`InventoryView.vue`)
Komponen antarmuka yang mengkonsumsi composable `useInventory` memiliki beberapa tanggung jawab visual utama:
1. **Tabel Data**: Menampilkan daftar inventory dengan kolom: Foto, Nama Material, Kategori, Stok (dilengkapi indikator warna peringatan), Satuan, dan Harga Modal.
2. **Form Modal (Add/Edit)**: Sebuah antarmuka pop-up (*modal*) untuk menginput/memodifikasi `MaterialInput` beserta pratinjau (*preview*) foto uploader.
3. **Peringatan Otomatis**: Mengambil `lowStockMaterials` untuk memunculkan _Alert Banner_ di bagian atas layar bagi barang yang butuh segera dibeli (*restock*).

---

## 4. Troubleshooting & Best Practices

> [!TIP]
> **Sinkronisasi Stok saat Penjualan**: Saat ini, `useInventory.ts` berjalan independen. Di tahap berikutnya dari pengembangan sistem E-commerce, pembuatan *Order* produk seharusnya secara otomatis mengurangi (decrement) state `stock` dari `materials` (Sistem Resep / Bill of Materials) untuk sinkronisasi otomatis.

> [!WARNING]
> **Isu Koneksi Gambar**: Path file foto material yang tersimpan ke database biasanya berupa _relative URL_ (misal: `/uploads/materials/abc.png`). Di Frontend, pastikan setiap `img src` dikombinasikan dengan konstanta `API_URL` atau proxy Vite `/uploads` berjalan benar agar gambar tidak *broken*.

> [!CAUTION]
> **Validasi File Upload**: Backend harus menjamin pembatasan jenis file (hanya image/png, image/jpeg) dan membatasi ukuran maksimal payload (misal: 2MB) pada endpoint `/materials` menggunakan librari seperti Multer untuk mencegah Memory Overload.
