# Runner cho task "Claude - Don tren san" (cai bang scripts\setup-don-tren-san-task.ps1). Log: logs\don-tren-san.log
$Repo = Split-Path -Parent $PSScriptRoot
Set-Location $Repo
$env:PYTHONUTF8 = "1"
$py = (Get-Command python -ErrorAction SilentlyContinue)
if (-not $py) { $py = (Get-Command py -ErrorAction SilentlyContinue) }
if (-not $py) { exit 1 }
$LogDir = Join-Path $Repo "logs"
if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Force $LogDir | Out-Null }
$Log = Join-Path $LogDir "don-tren-san.log"
if ((Test-Path $Log) -and (Get-Item $Log).Length -gt 1MB) { Move-Item -Force $Log "$Log.cu" }
cmd /c "`"$($py.Source)`" tools\sync_live_orders.py --ghi-so >> `"$Log`" 2>&1"
$ma = $LASTEXITCODE
# Chot 22/12/2026: cung luot 5 phut, cap nhat phieu tra hang Sapo vua doi (the "Hang ve kho" tren So Kho). ~1 giay, 0 token.
# Chu shop 23/12/2026: the "Hang ve kho" chi can moi ~2 tieng/lan va kho chi dung toi 18h -> luot nhanh chi chay 8h-18h, 30 phut/lan
# (task "Claude - Dong bo hoan ve" van dong bo day du moi gio).
$gio = Get-Date
if ($gio.Hour -ge 8 -and $gio.Hour -lt 18 -and ($gio.Minute % 30) -lt 5) {
cmd /c "`"$($py.Source)`" -W ignore scripts\sync_returns_feed.py --nhanh >> `"$Log`" 2>&1"
}
exit $ma
