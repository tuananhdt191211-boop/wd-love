#!/usr/bin/env bash
# Chạy MỘT LẦN trên máy chủ Oracle (Ubuntu) mới tạo: cài Docker, mở cổng 80/443 trong tường lửa của máy.
#   bash deploy/setup-server.sh
set -euo pipefail

echo "==> Cập nhật hệ thống"
sudo apt-get update -y
sudo DEBIAN_FRONTEND=noninteractive apt-get upgrade -y
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y git curl ca-certificates iptables-persistent

if ! command -v docker >/dev/null; then
  echo "==> Cài Docker"
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

# Ảnh Ubuntu của Oracle chặn mọi cổng trừ 22 bằng iptables: mở 80 (HTTP) và 443 (HTTPS, cả UDP cho HTTP/3)
echo "==> Mở cổng 80/443"
open_port() {
  local proto=$1 port=$2
  if ! sudo iptables -C INPUT -p "$proto" --dport "$port" -j ACCEPT 2>/dev/null; then
    # Chèn trước luật REJECT mặc định của Oracle
    sudo iptables -I INPUT 5 -p "$proto" -m state --state NEW --dport "$port" -j ACCEPT
  fi
}
open_port tcp 80
open_port tcp 443
open_port udp 443
sudo netfilter-persistent save

# Tự cập nhật bản vá bảo mật
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y unattended-upgrades
sudo dpkg-reconfigure -f noninteractive unattended-upgrades

echo
echo "Xong. Hãy THOÁT SSH rồi đăng nhập lại (để dùng được lệnh docker), sau đó làm tiếp theo DEPLOY.md."
