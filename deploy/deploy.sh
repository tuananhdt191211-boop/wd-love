#!/usr/bin/env bash
# Triển khai / cập nhật bản mới nhất trên máy chủ:
#   ./deploy/deploy.sh
# Thứ tự: lấy code mới → bật database → tạo/cập nhật bảng → build app → chạy (app cũ chạy tiếp cho tới khi bản mới sẵn sàng).
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f deploy/prod.env ]; then
  echo "Thiếu deploy/prod.env: chép từ deploy/prod.env.example rồi điền (xem DEPLOY.md)." >&2
  exit 1
fi

C="docker compose --env-file deploy/prod.env -f docker-compose.prod.yml"

echo "==> Lấy code mới"
git pull --ff-only

echo "==> Thư mục dữ liệu"
mkdir -p data/storage data/postgres data/backups data/caddy
# App chạy bằng user "node" (uid 1000) trong container: cần quyền ghi ảnh/nhạc
sudo chown -R 1000:1000 data/storage

echo "==> Database"
$C up -d --wait db

echo "==> Tạo/cập nhật bảng"
$C run --rm --build migrate

echo "==> Build app (vài phút)"
$C build app

echo "==> Chạy"
$C up -d --remove-orphans app caddy

docker image prune -f >/dev/null
echo
$C ps
echo
echo "Xong: $(grep '^SITE_URL=' deploy/prod.env | cut -d= -f2-)"
