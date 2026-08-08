# Integrasi Inventory KB & Photo Upload

## Tujuan
Menyelaraskan fitur antarmuka Inventory di Panel (`InventoryView.vue`) dengan logika yang tertulis pada Inventory Knowledge Base, secara spesifik: mengintegrasikan fitur unggah dan pratinjau foto material.

## Scope
- ✅ Menambahkan input file foto pada modal tambah/edit.
- ✅ Menyediakan pratinjau foto (*Image Preview*) pada form.
- ✅ Menampilkan foto material di dalam grid list.
- ✅ Menyimpan dokumen KB ke dalam referensi lokal jika diperlukan.

## Depends On
- Tidak ada

## Sub-Tasks
- [x] Sesuaikan komponen `InventoryView.vue` form untuk mendukung unggah `photo`.
- [x] Ubah struktur card material di `InventoryView.vue` agar menampilkan foto/placeholder.
- [x] Buat utilitas fungsi untuk me-*resolve* absolute URL foto dari backend.

## Rollback Plan
Jika gagal: `git checkout src/views/InventoryView.vue`

## Status
done
