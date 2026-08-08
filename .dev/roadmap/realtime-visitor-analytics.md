# Realtime Visitor Analytics

## Tujuan
Memberikan visibilitas instan kepada tim bisnis mengenai perilaku pengunjung di website e-commerce secara realtime untuk mengukur efektivitas campaign, memantau tren produk, dan mengambil keputusan berbasis data secara cepat.

## Scope
- ✅ Pelacakan jumlah pengunjung aktif secara realtime (metrik diperbarui per 5 detik).
- ✅ Pelacakan halaman yang sedang dibuka (URL Path) dan asal rujukan (Referrer).
- ✅ Pelacakan UTM Parameters (utm_source, utm_medium, utm_campaign).
- ✅ Pelacakan Geospatial Lite (Kota/Negara via IP Address menggunakan GeoLite2).
- ✅ Pelacakan Engagement Dasar (Scroll Depth & Time on Page).
- ✅ Dashboard visualisasi admin (Grafik tren, counter, top produk, sumber traffic).
- ✅ Penggunaan Redis Pub/Sub & TimeSeries untuk buffering.
- ✅ Penggunaan Socket.io untuk komunikasi realtime dan auto-reconnect.
- ❌ Pelacakan data sensitif user (Nama, email, PII dilarang).
- ❌ Laporan finansial mendalam atau ROI.
- ❌ Fitur Session Replay.

## Depends On
- [Infrastruktur Redis] — status: done
- [Autentikasi Admin] — status: done

## Sub-Tasks
### Backend
- `[x]` Setup Redis Pub/Sub, Redis TimeSeries, dan Socket.io Server.
- `[x]` Buat endpoint `POST /api/v1/analytics/collect` dengan rate limiting ketat.
- `[x]` Implementasi User-Agent, UTM, dan GeoIP Parser.
- `[x]` Buat worker script (cron job) pemindahan data dari Redis ke Database SQL.

### Frontend
- `[x]` Buat `useVisitorTracker.ts` (Event navigator.sendBeacon untuk pageview, scroll, exit).
- `[x]` Buat Dashboard Analitik Admin (`/admin/analytics`).
- `[x]` Integrasikan `LiveCounter`, `TopProductsRealtime`, dan grafik distribusi traffic dengan Socket.io.

### Testing
- `[x]` Unit Test: Parser (User-Agent, UTM, GeoIP).
- `[ ]` Mock Socket.io Dashboard Test (Manual/Automated). `/collect` (simulasi 1000 req/sec).

## Rollback Plan
Jika terjadi kegagalan sistem atau lonjakan beban server saat perilisan:
1. Matikan fitur tracking dari sisi client secara remote menggunakan Feature Flag `ENABLE_TRACKING=false` di config server.
2. Revert commit menggunakan `git revert [Commit_SHA_Fitur_Analisis]`.
3. Jalankan command `FLUSHDB` khusus pada database index analisis Redis (index 1).

## Status
planned

## Catatan
Data akan diretensi secara realtime di Redis (TTL 24 jam) dan diagregasi ke database permanen setiap jam. Memerlukan library `geoip-lite` dan `socket.io`.
