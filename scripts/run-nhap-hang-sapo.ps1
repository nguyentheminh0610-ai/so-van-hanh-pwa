# Runner cho task "Claude - Nhap hang Sapo" (goi boi scripts\setup-nhap-hang-sapo-task.ps1).
# Chi DOC Sapo -> tong don nhap "Dang giao dich" theo nha cung cap -> ghi vao So Kho (tab 8. Nhap hang).
# Khong ton token AI. Khong commit/push. Log: logs\nhap-hang-sapo.log
$ErrorActionPreference = "Continue"
$Repo = Split-Path -Parent $PSScriptRoot
Set-Location $Repo
$env:PYTHONUTF8 = "1"
$py = (Get-Command python -ErrorAction SilentlyContinue)
if (-not $py) { $py = (Get-Command py -ErrorAction SilentlyContinue) }
if (-not $py) { Write-Host "[LOI] Khong tim thay Python (python/py)."; exit 1 }
$LogDir = Join-Path $Repo "logs"
if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Force $LogDir | Out-Null }
$Log = Join-Path $LogDir "nhap-hang-sapo.log"
$pyExe = $py.Source
cmd /c "echo ===== $(Get-Date -Format 'yyyy-MM-dd HH:mm') ===== >> `"$Log`" & `"$pyExe`" tools\sync_nhap_hang_sapo.py --ghi-so >> `"$Log`" 2>&1"
