# CAI DAT MOT LAN tren PC truc: Task Scheduler chay 2 NGAY/LAN luc 07:30, dem don Sapo da xuat kho theo so SP
# moi don (1 / 2 / 3 / tu 4 SP) roi ghi vao So Kho, de tab 7. Vat tu tru tui dong hang theo so dem that.
# Khong ton token AI. Chu shop chot 23/12/2026. Xem tools/sync_vat_tu_don.py.
#
# Chay 1 lan:   powershell -ExecutionPolicy Bypass -File scripts\setup-vat-tu-don-task.ps1
# Chay thu:     Start-ScheduledTask -TaskName "Claude - Vat tu dem don"
# Go bo:        Unregister-ScheduledTask -TaskName "Claude - Vat tu dem don" -Confirm:$false

$ErrorActionPreference = "Stop"
$RepoDir  = Split-Path -Parent $PSScriptRoot
$RunFile  = Join-Path $PSScriptRoot "run-vat-tu-don.ps1"
$TaskName = "Claude - Vat tu dem don"
if (-not (Test-Path $RunFile)) { Write-Host "[LOI] Khong thay $RunFile"; exit 1 }

$action = New-ScheduledTaskAction -Execute "wscript.exe" `
    -Argument "//B //Nologo `"$(Join-Path $PSScriptRoot 'run-hidden.vbs')`" `"$RunFile`"" -WorkingDirectory $RepoDir
$trigger = New-ScheduledTaskTrigger -Daily -DaysInterval 2 -At "07:30"
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 15) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings `
    -Description "2 ngay/lan: dem don Sapo da xuat kho theo so SP, ghi vao So Kho cho tab Vat tu. 0 token. Xem tools/sync_vat_tu_don.py." -Force | Out-Null
Write-Host "[XONG] Da tao task:"
Get-ScheduledTask -TaskName $TaskName | Select-Object TaskName, State | Format-Table -AutoSize
