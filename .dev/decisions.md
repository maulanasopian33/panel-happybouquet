# Log Keputusan Arsitektur (Decisions)

## 2026-06-11 — Penggunaan Redis & Socket.io untuk Realtime Analytics
Keputusan : Menggunakan Redis (Pub/Sub & TimeSeries) dipadukan dengan Socket.io untuk broadcast data.
Alasan    : Menghindari beban berat pada database SQL utama dan mencegah polling HTTP yang tidak efisien.
Alternatif: WebSockets native (ditolak karena kurang support fallback dan room management) dan PostgreSQL murni (ditolak karena isu performa IOPS).
