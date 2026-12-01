# Chrome RIÊNG cho script tự động trên PC trực (chốt 17/11/2026)

PC trực có 1 Chrome riêng dành cho **script chạy ngầm** (Playwright, 0 token),
tách hẳn khỏi Chrome "Minh" (TikTok/Sapo) và Chrome vàng (Shopee) mà Claude in
Chrome điều khiển. Chủ shop đã đăng nhập TikTok Affiliate vào đây 1 lần.

- **Profile:** `C:\Users\Admin\koc-chrome-profile` (biến `KOC_PROFILE_DIR` đổi được).
- **Chạy bằng Google Chrome cài sẵn** (`channel="chrome"` trong `tools/koc_auto_sync.py`).
  Chromium do Playwright tải về KHÔNG khởi động được trên PC này (`spawn UNKNOWN`,
  nghi diệt virus chặn) — đừng quay lại dùng nó.
- **Đăng nhập / đăng nhập lại (chốt 1/12/2026, thay cho `dang-nhap-koc.bat` cũ):**
  bấm đúp `scripts\dang-nhap-tai-file.bat` — mở Chrome riêng với **3 tab** (TikTok
  Seller, Shopee, TikTok Affiliate), đăng nhập xong **đóng cửa sổ Chrome**; file .bat
  tự kiểm lại (`tai_file_san.py --kiem-phien`) rồi **tự chạy bù** 2 task "Tai file
  thang" → "Dong bo KOC". `dang-nhap-koc.bat` giờ chỉ gọi sang file này. Chủ shop
  dùng PC bằng chuột, không có terminal — luôn đưa file `.bat` bấm đúp thay vì bắt
  gõ lệnh.
- **Kiểm phiên MỖI SÁNG 05:30** (chốt 1/12/2026): task "Tai file thang" chạy hằng
  ngày, ngày thường giờ không thoát ngay nữa mà mở Chrome ẩn ~30s xem 3 trang còn
  đăng nhập không; mất là Telegram ngay hôm đó (1 tin, nói rõ "Chrome RIÊNG, không
  phải Chrome thường" + tên file .bat). Lý do: sự cố 1/12 — profile hết phiên cả 2
  sàn từ lúc nào không ai biết, tới đúng sáng mùng 1 tải file + KOC cùng hỏng, và
  chủ shop mở Chrome thường thấy vẫn đăng nhập nên tưởng tin báo sai.
- **Nhận biết "chưa đăng nhập" phải kiểm cả URL lẫn form mật khẩu trên trang:**
  TikTok Affiliate có lúc hiện form login ngay tại URL cũ (không chuyển hướng) →
  bản cũ của `koc_auto_sync.py` chỉ nhìn URL nên báo nhầm "TikTok đổi API" (1/12).
- **Đừng đăng nhập tài khoản Google vào Chrome này** (tránh đồng bộ kéo thêm tiện
  ích/mật khẩu vào profile chạy ngầm). Hộp "Bật đồng bộ" → chọn Không.
- **Việc sau này cần script lấy data sàn** (xem [reference_auto_data_pull_pattern.md](reference_auto_data_pull_pattern.md))
  cứ dùng chung profile này; cần sàn khác thì đăng nhập sàn đó vào đây 1 lần.
  Hai script không chạy CÙNG LÚC (Chrome khoá profile), nên xếp lịch lệch giờ.
- Mất phiên (vài tuần/lần): script dừng và báo Telegram. Đã đặt 2 biến môi trường
  `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` ở cấp User trên PC (17/11/2026, giá trị
  thật chỉ ở PC/memory, KHÔNG commit). Script mới nào cần báo Telegram cứ đọc 2 biến này.
- Task đang dùng: `Claude - Dong bo KOC`, 2 ngày/lần lúc 9:00.
