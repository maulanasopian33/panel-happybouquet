# Known Issues & Tech Debt

- [ ] Fitur persiapan SPT membutuhkan migrasi API 000005 dan konfigurasi ENCRYPTION_KEY. OCR adalah saran browser (akurasi harus diperiksa), sementara ringkasan/ekspor bukan SPT final atau e-filing.
- [RESOLVED] Rate Limit di `app.ts` (Backend) masih dinonaktifkan. (Sudah diaktifkan kembali di `app.ts` dengan trust proxy).
- [RESOLVED] Belum ada file `.env.example` di backend maupun frontend. (Sudah dibuat).
- [ ] UI Realtime Analytics di Panel (Dashboard) mungkin kehilangan state ketika admin refresh halaman dan WebSocket sedang reconnecting (delay sesaat).
- [ ] Halaman & modul Reseller (Register, Order, Client CRM, Settings) belum terimplementasi di frontend `PanelHappyBouquet` (baru ada di backend API).
- [ ] Storefront Nuxt `happybouquet` belum terintegrasi dengan tracking script `/collect`, sehingga analytics admin masih mengandalkan mock data.
- [ ] Sync worker `syncAnalyticsToDB` di backend masih berupa placeholder TODO dan belum menyimpan logs ke database SQL secara permanen.
- [ ] Invoice PDF order online dan histori perubahan status order belum didukung API. Panel hanya menyediakan invoice untuk order reguler yang sudah lunas dan menampilkan status/tanggal pembaruan tanpa membuat timeline palsu.
