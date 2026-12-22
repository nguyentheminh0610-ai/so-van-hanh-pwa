# CAI DAT MOT LAN tren PC truc: 5 phut/lan, 8h sang - 2h dem (doi 22/12/2026, truoc la 15 phut, 8h-20h), dem don chua giao tren 2 san (doc Sapo) cho dau trang So Kho.
# Khong ton token AI. Chot 19/12/2026. Chay: powershell -ExecutionPolicy Bypass -File scripts\setup-don-tren-san-task.ps1
# Chay thu: Start-ScheduledTask -TaskName "Claude - Don tren san"
# Go bo:    Unregister-ScheduledTask -TaskName "Claude - Don tren san" -Confirm:$false
$ErrorActionPreference = "Stop"
$RepoDir  = Split-Path -Parent $PSScriptRoot
$RunFile  = Join-Path $PSScriptRoot "run-don-tren-san.ps1"
$Hidden   = Join-Path $PSScriptRoot "run-hidden.vbs"
$TaskName = "Claude - Don tren san"
$action = New-ScheduledTaskAction -Execute "wscript.exe" -Argument "//B //Nologo `"$Hidden`" `"$RunFile`"" -WorkingDirectory $RepoDir
$trigger = New-ScheduledTaskTrigger -Daily -At 8:00AM
$trigger.Repetition = (New-ScheduledTaskTrigger -Once -At 8:00AM -RepetitionInterval (New-TimeSpan -Minutes 5) -RepetitionDuration (New-TimeSpan -Hours 18 -Minutes 2)).Repetition
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 10) -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings `
    -Description "5 phut/lan 8h-2h dem: dem don chua giao Shopee + TikTok (doc Sapo) -> dau trang So Kho. 0 token. Xem tools/sync_live_orders.py." -Force | Out-Null
Get-ScheduledTask -TaskName $TaskName | Select-Object TaskName, State | Format-Table -AutoSize
