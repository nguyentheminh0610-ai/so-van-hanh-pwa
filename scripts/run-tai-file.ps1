# Runner cho task "Claude - Tai file thang" (goi boi scripts\setup-tai-file-task.ps1).
# Chot 18/11/2026: tu tai bo file THANG TRUOC tu TikTok + Shopee -> Drive -> So Van Hanh.
# Chay HANG NGAY; chay_tai_file.py tu quyet dinh: tu ngay 1 = lan 1 (so tam), tu ngay 15 = lan 2
# (cap nhat don hoan thanh, ghi de cung nhan ky). Moi lan chi lam dung 1 luot nho marker.
# 0 token. Log: logs\tai-file.log
$ErrorActionPreference = "Continue"
$Repo = Split-Path -Parent $PSScriptRoot
Set-Location $Repo
$env:PYTHONUTF8 = "1"

$py = (Get-Command python -ErrorAction SilentlyContinue)
if (-not $py) { $py = (Get-Command py -ErrorAction SilentlyContinue) }
if (-not $py) { Write-Host "[LOI] Khong tim thay Python (python/py)."; exit 1 }

$LogDir = Join-Path $Repo "logs"
if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Force $LogDir | Out-Null }
$Log = Join-Path $LogDir "tai-file.log"

$pyExe = $py.Source
cmd /c "echo ===== $(Get-Date -Format 'yyyy-MM-dd HH:mm') ===== >> `"$Log`" & `"$pyExe`" tools\chay_tai_file.py --lich thang >> `"$Log`" 2>&1"

# Chot 4/12/2026: chep duoi log len Drive. Ly do: log nam tren PC (logs/ bi gitignore)
# nen tu Mac khong soi duoc vi sao mot ky dung im (da mat may ngay doan mo voi T10/2026).
# Drive for Desktop tu day len cloud -> doc duoc tu may khac, 0 token.
try {
  $DriveRoot = $env:SVH_DRIVE_ROOT; if (-not $DriveRoot) { $DriveRoot = "G:\My Drive" }
  $Dest = Join-Path $DriveRoot "Dashboard Vận Hành - Data\_nhat-ky"
  if (-not (Test-Path $Dest)) { New-Item -ItemType Directory -Force $Dest | Out-Null }
  Get-Content $Log -Tail 400 -Encoding UTF8 |
    Set-Content (Join-Path $Dest "tai-file-moi-nhat.log") -Encoding UTF8
} catch { Write-Host "[CANH BAO] Khong chep duoc log len Drive: $_" }
