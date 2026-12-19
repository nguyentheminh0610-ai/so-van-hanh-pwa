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
exit $LASTEXITCODE
