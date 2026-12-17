# Kênh bán TikTok: KOC hay shop tự bán (video / LIVE / thẻ sản phẩm) + traffic

**Chốt 11/12/2026** (thay cho bản 03/11/2026: bản đó chỉ đề xuất 1 file "Shop Analytics
Key Metrics" và dán tay 5 ô; nay đã có trên sổ, tự tải hằng tháng).

Chủ shop yêu cầu: trên Sổ Vận Hành thấy **số đơn + doanh số** chia theo **KOC** (video /
LIVE, tỷ trọng) và **shop tự bán** (LIVE / video / thẻ sản phẩm), kèm **traffic**.
Hiển thị ở khu **"TT · Kênh bán TikTok"** trên Dashboard (`app.js` → `buildKenhTikTokHtml`).

## 2 nguồn số (dùng cả hai, vì mỗi file thiếu một nửa)

### Nguồn 1 — file "Tất cả đơn hàng" (đã tự tải sẵn từ trước) → SỐ ĐƠN + GMV + doanh thu
Sheet `OrderSKUList` có 2 cột đủ để chia kênh:
- `Order Channel`: `Videos` / `LIVE` / `Product cards`
- `Creator Handle`: `sometime.official` = **tài khoản của shop**; handle khác = **KOC**;
  thẻ sản phẩm thì không có handle.

Quy tắc (`calc.js` → `computeKenhTikTok`):
- Video/LIVE + handle shop → Shop LIVE / Shop video. Video/LIVE + handle khác → KOC.
  Video/LIVE không có handle → "không rõ tài khoản" (khoảng 18 đơn/tháng).
- **Đơn hợp lệ = (có Paid Time HOẶC thanh toán khi giao hàng) VÀ Order Amount > 0**.
  GMV = tổng `Order Amount` theo đơn (chỉ lấy 1 lần dù đơn có nhiều dòng SKU).
  → Khớp **tuyệt đối** "Đơn hàng"/"GMV" của dashboard TikTok: T10/2026 1.951 đơn /
  351.690.573đ; T11/2026 6.538 đơn / 1.207.268.822đ.
- Bỏ các đơn 0đ (hàng mẫu KOC, khoảng 75 đơn/tháng).
- Thêm "Đơn hoàn thành" + "Doanh thu hàng" cho từng kênh (cùng định nghĩa P&L của sổ).
- Thêm tài khoản shop mới thì thêm handle vào `TIKTOK_SHOP_HANDLES` trong `calc.js`.
- File tháng cũ không có 2 cột này → khu hiện "chưa có dữ liệu kênh", không lỗi.

### Nguồn 2 — file "Shop Performance" (mới, tự tải từ 11/12/2026) → GMV kiểu dashboard + traffic
- Lấy ở đâu: Seller Center → Số liệu phân tích → Phân tích cửa hàng
  (`/compass/data-overview`) → khối "Số liệu chính" → chọn kỳ → icon tải
  (`data-testid="export-button"`). Tên file: `Shop_Performance_<ngày XUẤT>.xlsx`
  (đuôi tên là ngày xuất, KHÔNG phải kỳ). Kỳ thật nằm ở ô A1: "Ngày phân tích: 01/11/2026-30/11/2026".
- Dòng 3 là tiêu đề, dòng "Tổng giá trị" là số cả kỳ, các dòng sau là từng ngày.
- Cột theo kênh: "GMV nhờ video/buổi LIVE của **nhà sáng tạo**" = KOC; "… của **tài khoản
  kết nối**" = shop; "GMV thẻ sản phẩm"; ngoài ra có "GMV video/LIVE của người bán/nhà
  sáng tạo" (phần trực tiếp).
- Traffic: Lượt xem trang, Khách truy cập, Tỷ lệ chuyển đổi (= khách mua / khách truy
  cập), Lượt hiển thị/nhấp sản phẩm, AOV, Hoàn tiền.
- **KHÔNG có số đơn theo kênh**, và thẻ SP chỉ có 1 cột gộp (của KOC + của shop).

### Vì sao 2 nguồn lệch nhau ở thẻ SP (đừng "sửa" cho khớp)
"GMV nhờ …" của dashboard **cộng cả GMV gián tiếp** (khách xem video/LIVE rồi sau đó mua
qua thẻ SP). File đơn hàng tính theo **nơi đặt đơn**. T11/2026: thẻ SP theo file đơn 287,7tr
so với dashboard 101,7tr; phần chênh ≈ GMV gián tiếp. Các kênh video/LIVE trực tiếp lệch
dưới 2,2% so với cột "trực tiếp" của dashboard — chấp nhận được.

**Chốt 17/12/2026 (thay cho "sổ hiện 2 bảng riêng" của bản 11/12):** chủ shop xem xong
bảo **giữ bảng 1 (theo nơi đặt đơn), xoá bảng 2 (GMV kiểu dashboard)** vì 2 bảng cùng
nói về GMV theo kênh dễ rối. Sổ giờ chỉ hiện bảng 1. File Shop Performance **vẫn tải
hằng tháng** vì còn dùng cho khối traffic và cho tile KOC/shop khi file đơn hàng tháng cũ
chưa có cột kênh. Số GMV kiểu dashboard vẫn nằm trong `kenhTikTok.dashboard` của dữ liệu
đã lưu, chỉ không vẽ ra nữa — muốn xem lại thì bật lại ở `buildKenhTikTokHtml`.

Mốc T11/2026 (file đơn hàng): Video KOC 3.249 đơn/597,2tr · LIVE KOC 1.124/201,6tr ·
LIVE shop 442/80,6tr · Video shop 197/37,0tr · Thẻ SP 1.508/287,7tr → KOC 66,2% · shop 33,6%.
Traffic: 266.378 khách truy cập, chuyển đổi 2,23%.

## Nguồn khác TikTok có (đã xem, CHƯA dùng)
- Trang **Liên kết** (affiliate-transaction-analysis): bật **CAPTCHA kéo ghép hình** khi
  mở bằng script (11/12/2026) → KHÔNG tự động hoá được, không giải CAPTCHA.
- Tab **Thẻ sản phẩm** (`/compass/product-card-analytics`): nguồn traffic thẻ SP (Đề xuất,
  Tìm kiếm, Trang trưng bày, Cửa hàng…), có nút Xuất — làm sau nếu chủ shop cần.

## Code liên quan
- `calc.js`: `parseTiktokShopPerformance`, `computeKenhTikTok`, `combineKenhTikTok` (gộp nhiều tháng).
- Role `tiktokShopPerformance` (file tuỳ chọn): `calc.js` ROLE_META, `init.js`
  classifyFileName, `check_month_files.py` ROLES + classify, `tools/xlsx_to_aoa.py`.
- Tự tải: `tools/registry_tai_file.json` mục `tiktok_shop_performance_thang`,
  `tools/tai_file_san.py` → `tt_shop_performance` (tự đọc A1 để chặn tải nhầm kỳ).
- File sai kỳ → sổ bỏ file đó, cảnh báo, KHÔNG chặn lưu cả tháng (file tuỳ chọn).
