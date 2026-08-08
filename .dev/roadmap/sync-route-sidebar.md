# Sync Route & Sidebar

## Tujuan
Menyelaraskan struktur routing aplikasi (Vue Router) dengan navigasi sidebar agar konsisten, rapi, dan profesional.

## Scope
- ✅ Menyinkronkan item navigasi di Sidebar (`DefaultLayout.vue`) dengan rute yang tersedia di `router/index.ts`.
- ✅ Mengatur urutan dan pengelompokan (grouping) menu yang lebih logis.
- ✅ Memastikan perlindungan meta tag (requiresAdmin) sinkron dengan adminOnly di sidebar.

## Depends On
- Tidak ada

## Sub-Tasks
- [x] Analisis rute saat ini dan sidebar.
- [x] Rapikan pengelompokan di `router/index.ts` berdasarkan modul.
- [x] Update `navItems` di `DefaultLayout.vue` agar mencakup rute-rute yang terlupakan (misal TikTok settings).
- [x] Tambahkan meta `requiresAdmin` pada rute yang dilindungi di router.

## Rollback Plan
Jika gagal: `git checkout src/router/index.ts src/layouts/DefaultLayout.vue`

## Status
done

## Catatan
Ditemukan celah keamanan: beberapa menu memiliki `adminOnly: true` di Sidebar tetapi rutenya sendiri di Vue Router tidak dilengkapi proteksi `meta: { requiresAdmin: true }`. Ini akan diperbaiki bersamaan.
