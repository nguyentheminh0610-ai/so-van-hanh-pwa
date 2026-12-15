# Chi phí quảng cáo 2 sàn — nguồn số & cách sổ tính (chốt 15/12/2026)

Chủ shop yêu cầu 15/12/2026: **nhìn được chi phí ads cả 2 sàn, riêng TikTok phải
tách rõ quảng cáo cho VIDEO bao nhiêu / LIVE bao nhiêu, và trong video thì video
của KOC (affiliate) bao nhiêu / video của shop bao nhiêu**, kèm chỉ số từng phần
và tổng 2 sàn, cập nhật sống hàng tháng.

Trước 15/12/2026 sổ chỉ có **1 con số** cho TikTok ("GMV thanh toán cho Quảng cáo
TikTok" trong file tài chính = tiền ví bị cấn) và 1 con số cho Shopee, không tách
được gì.

---

## 1. TikTok — 3 file "GMV Max" (role `tiktokAdsProduct` / `tiktokAdsLive` / `tiktokAdsCreative`)

Trang: Trung tâm nhà bán hàng → **Marketing → Quảng cáo cửa hàng** → "Bảng thông
tin quảng cáo" (`https://seller-vn.tiktok.com/ads-creation/dashboard?mpa=1`).
URL nhận sẵn tham số kỳ: `&type=product|live&list_start_date=<ms>&list_end_date=<ms>`
(xác minh thật 15/12/2026 — đổi được kỳ bằng URL, nhưng 2 ô ngày vẫn là cách chắc nhất).

Thao tác thật đã chạy được (15/12/2026, qua Chrome PC):

1. Chọn kỳ bằng 2 ô `Ngày bắt đầu` / `Ngày kết thúc` (gõ `YYYY-MM-DD`). **Bẫy:** gõ
   xong ô kết thúc phải Enter **và** bấm đúng ngày trong bộ lịch, không thì kỳ không áp dụng.
2. Khối "Danh sách chiến dịch" → bấm **Product GMV Max** hoặc **LIVE GMV Max**.
3. Tab cấp báo cáo: **Chiến dịch** (ra file campaign data) hoặc **Mẫu quảng cáo**
   (ra Creative data, URL thêm `&reporting_level=3`).
4. Bấm **Xuất** → chọn **Tổng hợp** (còn "Theo ngày" = chia theo ngày, sổ không dùng).
5. Mở lại **Xuất** → mục **Lịch sử xuất** → bấm icon tải ở đúng hàng
   `Product campaign data (2026-11-01 - 2026-11-30)` (hoặc `Live campaign data` / `Creative data`).
   **File chỉ xuất hiện trong lịch sử sau 10–60 giây**, Creative data lâu nhất (vài nghìn dòng).
   Link tải nằm ở domain `ads.tiktok.com` (khác domain trang seller).

| File | Tên khi tải về | Cho biết |
|---|---|---|
| Product campaign data | `Product campaign data 2026-11-01 - 2026-11-30.xlsx` | tiền quảng cáo VIDEO + thẻ SP (Product GMV Max), theo chiến dịch |
| Live campaign data | `Live campaign data ....xlsx` | tiền quảng cáo LIVE (LIVE GMV Max) |
| Creative data | `Creative data ....xlsx` | từng video/mẫu QC — **cột tách KOC với shop** |

### Cột quan trọng

- **`Chi phí`** = tiền quảng cáo gộp. **`Chi phí ròng`** = sau trừ ưu đãi/phiếu giảm giá
  → **sổ lấy "Chi phí ròng" làm tiền thật đã chi**.
- **`Doanh thu gộp`** = doanh thu quảng cáo mang về; **`ROI`** = gộp/chi.
- ⚠️ **`Chi phí (liên kết)` KHÔNG phải tiền quảng cáo** — tooltip TikTok: "hoa hồng liên kết
  **ước tính** phải trả cho các đơn hàng được báo cáo, gồm hoa hồng tiêu chuẩn và hoa hồng
  Quảng cáo cửa hàng". Khoản này đã nằm trong "Hoa hồng affiliate" của file tài chính.
  **Cộng nó vào chi phí quảng cáo là tính 2 lần.** T11/2026 khoản này 48,1tr — cộng nhầm là
  thổi chi phí lên gấp đôi.
- Creative data: **`Loại ủy quyền`** `Ủy quyền hàng loạt affiliate` = video KOC ·
  `Tài khoản chính thức của TikTok Shop` = video của shop · `N/A` = thẻ sản phẩm (xem thêm
  **`Loại nội dung sáng tạo`**: `Video` / `Thẻ sản phẩm` / `Hình ảnh`). Cột `Tài khoản TikTok`
  = tên KOC → sổ dựng bảng "Top KOC được bơm quảng cáo".

### Số thật tháng 11/2026 (mốc đối chiếu)

| Khoản | Tiền | Doanh thu QC | ROI |
|---|---|---|---|
| Video (Product GMV Max) | 34.377.632 | 574.255.656 | 16,70 |
| ↳ video KOC/affiliate | 31.354.538 | 490.058.962 | 15,63 |
| ↳ video của shop | 476.655 | 22.111.948 | 46,39 |
| ↳ thẻ sản phẩm | 1.380.583 | 55.956.591 | 40,53 |
| LIVE GMV Max | 9.834.235 | 86.888.052 | 8,84 |
| **TikTok tổng** | **44.211.867** | 661.143.708 | **14,95** |

Khớp đúng con số "Chi phí 44.211.867 VND / ROI 14.95" mà dashboard TikTok hiện cho kỳ 01–30/11.

### ⚠️ Vì sao số này KHÁC dòng "GMV thanh toán cho Quảng cáo TikTok" trong file tài chính

File tài chính T11 ghi cấn ví **49.776.062đ**, lệch **5,56tr** so với 44,21tr chi thật.
Lý do: ví bị trừ theo **ngày quyết toán đơn**, còn chi phí quảng cáo tính theo **ngày chạy
quảng cáo** → luôn lệch kỳ vài triệu. **Sổ ưu tiên số từ 3 file GMV Max**; không có file thì
mới lùi về số cấn ví và ghi rõ "tạm". Lệch vài triệu là bình thường, lệch lớn mới phải soi.

Tổng Creative data (33,2tr) cũng thấp hơn Product campaign (34,38tr) chừng 1,2tr — danh sách
mẫu QC không phủ hết chi phí chiến dịch. Sổ chỉ cảnh báo khi lệch quá 8% hoặc 2tr.

---

## 2. Shopee — báo cáo Dịch vụ Hiển thị (role `shopeeAds`, đã có từ 23/10/2026)

File CSV, Kênh Marketing → Quảng cáo Shopee → **Tải dữ liệu → "Số liệu thống kê chung"**.
⚠️ Phải lấy bản **"Báo cáo Dịch vụ Hiển thị trả theo CPC"** (đủ mọi chiến dịch). Bản
**"Chiến dịch nhóm - Shopee"** THIẾU chiến dịch lẻ — sổ đọc được nhưng sẽ cảnh báo thiếu tiền.
Tiền quảng cáo Shopee **không có đồng nào trong file Income** (đã kiểm) nên thiếu file này là
thiếu hẳn chi phí.

Từ 15/12/2026 file CSV này đi được cả đường ống tự động (trước đó bị lọc bỏ vì chỉ nhận .xlsx/.xls).

---

## 3. Sổ Vận Hành đọc và hiện ở đâu

- `calc.js`: `parseTiktokAdsCampaign` / `parseTiktokAdsCreative` / `computeTiktokAds`
  → `res.tiktok.ads` (có `video`, `live`, `noiDung.nhom.{videoAff,videoShop,theSP,khac}`, `topKoc`),
  `res.shopee.ads`, `res.tong.quangCao`, `res.pnl.quangCaoGmvMax` (= tiền QC TikTok thật),
  `res.pnl.quangCaoTikTokTuVi` (số cấn ví để đối chiếu), `res.pnl.quangCao2San`.
- Gộp nhiều tháng: `combineTiktokAds` / `combineShopeeAds` (trước 15/12 gộp kỳ là **mất** khối ads).
- `app.js`: `buildQuangCaoHtml` — khối "📣 Quảng cáo 2 sàn" trong zone 2 (Chi phí), kèm
  thanh tỷ trọng, bảng từng khoản + ROI, và bảng xổ "Top KOC được bơm quảng cáo".
- Lãi lỗ: dòng "− Quảng cáo TikTok (GMV Max)" nay là **tiền thật**, không còn là số cấn ví.

## 4. Robot PC tự tải

`tools/registry_tai_file.json`: 3 mục `tiktok_ads_*_thang` (`kieu: tt_ads_gmvmax`, có thêm
`ads_tab` = product|live và `ads_cap` = chien_dich|mau_quang_cao) + `shopee_ads_thang`
(`thu_cong: true` — chủ shop tự tải, robot lấy từ Drive).
Luồng Playwright: `tools/tai_file_san.py` → `tt_ads_gmvmax()`.
Cả 4 file đều **tuỳ chọn**: thiếu thì sổ vẫn lên số, chỉ mất phần tách.
