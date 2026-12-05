# Chạy web bản production trên chính máy này (Windows + Docker Desktop) và đưa ra Internet qua Cloudflare Tunnel.
#   powershell -ExecutionPolicy Bypass -File deploy\local-tunnel.ps1            # bật (build lần đầu nếu chưa có)
#   powershell -ExecutionPolicy Bypass -File deploy\local-tunnel.ps1 -Rebuild   # build lại sau khi sửa code
#   powershell -ExecutionPolicy Bypass -File deploy\local-tunnel.ps1 -Stop      # tắt
# Dữ liệu production (database, ảnh, nhạc) nằm ở thư mục data\, tách riêng khỏi bản dev.
param([switch]$Rebuild, [switch]$Stop)

# "Continue": Windows PowerShell 5.1 coi mọi dòng stderr của docker là lỗi khi "Stop"; lỗi thật được bắt qua $LASTEXITCODE
$ErrorActionPreference = "Continue"
Set-Location (Join-Path $PSScriptRoot "..")
$EnvFile = "deploy/prod.env"
$C = @("compose", "--env-file", $EnvFile, "-f", "docker-compose.prod.yml", "-f", "deploy/tunnel.override.yml")

function Invoke-Docker {
  & docker @C @args
  if ($LASTEXITCODE -ne 0) { throw "Lệnh docker $($args -join ' ') bị lỗi (mã $LASTEXITCODE)" }
}

function New-Secret([int]$Bytes) {
  $b = New-Object byte[] $Bytes
  [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
  return (($b | ForEach-Object { $_.ToString("x2") }) -join "")
}

function Set-EnvLine([string]$Key, [string]$Value) {
  $lines = @(Get-Content $EnvFile | Where-Object { $_ -notmatch "^$Key=" })
  $lines += "$Key=$Value"
  # ASCII, không BOM: docker compose đọc được
  Set-Content -Path $EnvFile -Value $lines -Encoding ascii
}

if ($Stop) {
  Invoke-Docker down
  Write-Host "Đã tắt web production trên máy này." -ForegroundColor Yellow
  exit 0
}

if (-not (Test-Path $EnvFile)) {
  Write-Host "==> Tạo $EnvFile (mật khẩu database và khóa phiên ngẫu nhiên)"
  Set-Content -Path $EnvFile -Encoding ascii -Value @(
    "# Bản production chạy trên máy cá nhân qua Cloudflare Tunnel. KHÔNG đưa file này lên git.",
    "DOMAIN=localhost",
    "SITE_URL=http://localhost",
    "POSTGRES_PASSWORD=$(New-Secret 24)",
    "SESSION_SECRET=$(New-Secret 32)"
  )
}
New-Item -ItemType Directory -Force -Path data/storage, data/postgres, data/backups | Out-Null

Write-Host "==> Database"
Invoke-Docker up -d --wait db

Write-Host "==> Tạo/cập nhật bảng"
Invoke-Docker run --rm --build migrate

& docker image inspect thiepcuoi-app *> $null
if ($Rebuild -or $LASTEXITCODE -ne 0) {
  Write-Host "==> Build app (vài phút)"
  Invoke-Docker build app
}

Write-Host "==> Chạy app + Cloudflare Tunnel"
Invoke-Docker up -d app tunnel

$named = (Get-Content $EnvFile | Where-Object { $_ -match "^TUNNEL_TOKEN=." }).Count -gt 0
if (-not $named) {
  # Link tạm đổi mỗi lần tunnel khởi động: đọc link mới từ log rồi báo cho app (dùng cho link/QR gửi khách)
  Write-Host "==> Chờ Cloudflare cấp link"
  $url = $null
  for ($i = 0; $i -lt 60 -and -not $url; $i++) {
    Start-Sleep -Seconds 2
    $log = (& docker @C logs tunnel 2>&1 | Out-String)
    $m = [regex]::Matches($log, "https://[a-z0-9-]+\.trycloudflare\.com")
    if ($m.Count -gt 0) { $url = $m[$m.Count - 1].Value }
  }
  if (-not $url) { throw "Không lấy được link từ Cloudflare. Xem log: docker $($C -join ' ') logs tunnel" }
  $current = (Get-Content $EnvFile | Where-Object { $_ -match "^SITE_URL=" }) -replace "^SITE_URL=", ""
  if ($current -ne $url) {
    Set-EnvLine "SITE_URL" $url
    Invoke-Docker up -d app
  }
} else {
  $url = (Get-Content $EnvFile | Where-Object { $_ -match "^SITE_URL=" }) -replace "^SITE_URL=", ""
}

Write-Host ""
Write-Host "Web đang chạy tại: $url" -ForegroundColor Green
if (-not $named) {
  Write-Host "Lưu ý: link tạm này đổi mỗi khi máy hoặc Docker khởi động lại. Chạy lại script này để lấy link mới." -ForegroundColor Yellow
}
