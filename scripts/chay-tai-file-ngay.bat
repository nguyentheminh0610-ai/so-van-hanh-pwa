@echo off
rem Chay ngay lan tai file thang (khong cho tới 05:30 sang mai) + chep log len Drive.
rem Chot 4/12/2026: them vi T10/2026 dung im nhieu ngay ma tu Mac khong soi duoc log.
rem Chu shop chi can bam dup file nay, khong phai go lenh.
setlocal
cd /d "%~dp0.."
echo === Dang chay tai file thang... (co the mat vai phut, dung tat cua so) ===
powershell -ExecutionPolicy Bypass -File "scripts\run-tai-file.ps1"
echo.
echo === 40 dong cuoi cua log ===
powershell -ExecutionPolicy Bypass -Command "Get-Content 'logs\tai-file.log' -Tail 40"
echo.
echo Log day du da duoc chep len Drive: 'Dashboard Van Hanh - Data\_nhat-ky\tai-file-moi-nhat.log'
pause
