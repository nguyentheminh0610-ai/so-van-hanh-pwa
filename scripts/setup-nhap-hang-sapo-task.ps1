# CAI DAT MOT LAN tren PC truc: tao Task Scheduler chay 15 PHUT/LAN, doc Sapo lay tong don nhap
# "Dang giao dich" (= chua thanh toan) theo nha cung cap roi ghi vao So Kho (tab 8. Nhap hang),
# de So Kho soan san tin nhan Zalo gui nha cung cap. Khong ton token AI. Chot 23/12/2026.
#
# Dieu kien: ~/.config/sapo/credentials.json + ~/.config/sapo/sokho-sync.json da co tren PC,
#   va da chay sokho-luong-moi/08-nhap-hang.sql tren Supabase.
#
# Chay 1 lan:
#   powershell -ExecutionPolicy Bypass -File scripts\setup-nhap-hang-sapo-task.ps1
# Chay thu ngay:
#   Start-ScheduledTask -TaskName "Claude - Nhap hang Sapo"
# Go bo:
#   Unregister-ScheduledTask -TaskName "Claude - Nhap hang Sapo" -Confirm:$false

$ErrorActionPreference = "Stop"

$RepoDir  = Split-Path -Parent $PSScriptRoot
$RunFile  = Join-Path $PSScriptRoot "run-nhap-hang-sapo.ps1"
$TaskName = "Claude - Nhap hang Sapo"

if (-not (Test-Path $RunFile)) { Write-Host "[LOI] Khong thay $RunFile"; exit 1 }
foreach ($f in "credentials.json", "sokho-sync.json") {
    $p = Join-Path $HOME ".config\sapo\$f"
    if (-not (Test-Path $p)) { Write-Host "[CANH BAO] Chua thay $p - task se loi khi chay." }
}

$action = New-ScheduledTaskAction `
    -Execute "wscript.exe" `
    -Argument "//B //Nologo `"$(Join-Path $PSScriptRoot 'run-hidden.vbs')`" `"$RunFile`"" `
    -WorkingDirectory $RepoDir

$trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) `
    -RepetitionInterval (New-TimeSpan -Minutes 15) `
    -RepetitionDuration (New-TimeSpan -Days 3650)

$settings = New-ScheduledTaskSettingsSet `
    -StartWhenAvailable `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 5) `
    -MultipleInstances IgnoreNew

Register-ScheduledTask `
    -TaskName $TaskName `
    -Action $action `
    -Trigger $trigger `
    -Settings $settings `
    -Description "15 phut/lan: doc Sapo, ghi tong don nhap Dang giao dich theo nha cung cap vao So Kho. 0 token. Xem tools/sync_nhap_hang_sapo.py." `
    -Force | Out-Null

Write-Host "[XONG] Da tao task:"
Get-ScheduledTask -TaskName $TaskName | Select-Object TaskName, State | Format-Table -AutoSize
