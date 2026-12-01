@echo off
chcp 65001 >nul
cd /d C:\sokho\so-van-hanh-pwa
echo ============================================================
echo  DANG NHAP LAI CHROME RIENG CUA SCRIPT (khong phai Chrome thuong)
echo ============================================================
echo 1) Cua so Chrome rieng se hien ra voi 3 tab:
echo      Tab 1: TikTok Shop Seller     Tab 2: Shopee Kenh Nguoi Ban
echo      Tab 3: TikTok Affiliate (KOC)
echo    Dang nhap tung tab. (Shopee hoi mat khau muc Tai Chinh thi tu nhap giup.)
echo 2) Dang nhap xong thi DONG cua so Chrome do. Quay lai day, may tu lam tiep.
echo.
py tools\tai_file_san.py --login ca-hai
echo.
echo Dang kiem lai phien dang nhap (Chrome an, ~30 giay)...
py tools\tai_file_san.py --kiem-phien --khong-telegram
if errorlevel 1 (
  echo.
  echo [CHUA XONG] Van con trang chua dang nhap (xem dong "MAT PHIEN" o tren).
  echo Bam dup file nay chay lai va dang nhap not trang do.
  pause
  exit /b 1
)
echo.
echo [OK] Ca 3 trang da dang nhap. Dang tu chay bu (chot 1/12/2026):
echo      1. Tai file thang  (cho task chay xong, ~5-10 phut)
echo      2. Dong bo KOC
echo Ket qua se bao qua Telegram. Cua so nay tu dong, KHONG can bam gi.
powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-ScheduledTask -TaskName 'Claude - Tai file thang'; Start-Sleep 8; while ((Get-ScheduledTask -TaskName 'Claude - Tai file thang').State -eq 'Running') { Start-Sleep 10 }; Start-ScheduledTask -TaskName 'Claude - Dong bo KOC'; Write-Host 'Da goi xong 2 task.'"
echo.
echo Xong. Co the dong cua so nay.
pause
