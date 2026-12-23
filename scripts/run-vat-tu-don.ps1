# Runner cho task "Claude - Vat tu dem don" (cai bang scripts\setup-vat-tu-don-task.ps1). Log: logs\vat-tu-don.log
$Repo = Split-Path -Parent $PSScriptRoot
Set-Location $Repo
$env:PYTHONUTF8 = "1"
$py = (Get-Command python -ErrorAction SilentlyContinue)
if (-not $py) { $py = (Get-Command py -ErrorAction SilentlyContinue) }
if (-not $py) { exit 1 }
$LogDir = Join-Path $Repo "logs"
if (-not (Test-Path $LogDir)) { New-Item -ItemType Directory -Force $LogDir | Out-Null }
$Log = Join-Path $LogDir "vat-tu-don.log"
if ((Test-Path $Log) -and (Get-Item $Log).Length -gt 1MB) { Move-Item -Force $Log "$Log.cu" }
$pyExe = $py.Source
cmd /c "echo ===== $(Get-Date -Format 'yyyy-MM-dd HH:mm') ===== >> `"$Log`" & `"$pyExe`" -W ignore tools\sync_vat_tu_don.py --ghi-so >> `"$Log`" 2>&1"
exit $LASTEXITCODE
