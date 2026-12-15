@echo off
rem Chep 33 file quang cao (GMV Max TikTok) tu kho cua So Van Hanh ve Drive.
rem Chot 15/12/2026 - chi can bam dup 1 lan, khong tốn token.
setlocal
cd /d "%~dp0.."
echo === Dang chep file quang cao ve Drive... ===
python tools\dong_bo_ads_drive.py
echo.
pause
