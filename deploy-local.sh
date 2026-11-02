#!/usr/bin/env bash
# Deploy panel (SPA statis) via SSH:
# - Build pakai node_modules lokal (vue-tsc typecheck + vite build -> dist/).
# - Kemas dist/ + .htaccess (SPA catch-all) ke deploy.tar.gz.
# - Upload + ekstrak ke $REMOTE_DIR; assets lama dibersihkan dulu
#   (nama file hash berubah tiap build, kalau tidak dibersihkan menumpuk).
# - Tanpa npm ci & tanpa restart Passenger: server hanya menyajikan
#   file statis (Apache), tidak ada runtime Node di server.
# Jalankan dari Git Bash di root repo panel:
#   bash deploy-local.sh
set -euo pipefail
cd "$(dirname "$0")"

SSH_HOST="happybouquet"   # alias di ~/.ssh/config (host, port, user, key)
REMOTE_DIR="happy-bouquet/panel"
TOTAL=6
STEP=0

step() { STEP=$((STEP + 1)); printf '\n[%d/%d] %s\n' "$STEP" "$TOTAL" "$1"; }

# tampilkan detik berjalan selama perintah dikerjakan
with_progress() {
  local label="$1" start=$SECONDS pid rc=0
  shift
  "$@" &
  pid=$!
  while kill -0 "$pid" 2>/dev/null; do
    printf '\r   %s... %ds   ' "$label" "$((SECONDS - start))"
    sleep 1
  done
  wait "$pid" || rc=$?
  printf '\r   %s... selesai (%ds)\n' "$label" "$((SECONDS - start))"
  return $rc
}

step "Cek koneksi SSH (host key ditanya sekali di sini)"
ssh "$SSH_HOST" true

step "Build (vue-tsc typecheck + vite build)"
npm run build

step "Kemas dist/ + .htaccess ke deploy/"
rm -rf deploy
mkdir deploy
cp -r dist/. deploy/
cp .htaccess deploy/

step "Kompres deploy.tar.gz"
rm -f deploy.tar.gz
with_progress "Mengemas" tar -czf deploy.tar.gz -C deploy .
echo "   Ukuran: $(du -h deploy.tar.gz | cut -f1)"

step "Upload (scp menampilkan bar %)"
ssh "$SSH_HOST" "mkdir -p '$REMOTE_DIR'"
scp deploy.tar.gz "$SSH_HOST:$REMOTE_DIR/"

step "Ekstrak ke server (tanpa restart — file statis)"
with_progress "Mengekstrak" ssh "$SSH_HOST" \
  "rm -rf '$REMOTE_DIR/assets' && tar -xzf '$REMOTE_DIR/deploy.tar.gz' -C '$REMOTE_DIR' && rm '$REMOTE_DIR/deploy.tar.gz'"

rm -f deploy.tar.gz
echo
echo "Selesai: panel terupload ke $REMOTE_DIR."
