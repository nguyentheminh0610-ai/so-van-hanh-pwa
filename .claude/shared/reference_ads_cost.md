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

### ⚠️ Từ 29/12/2026: tiền quảng cáo TikTok của sổ = Chi phí ròng + VAT 10% (thay cho "lấy Chi phí ròng làm tiền thật")

Chủ shop chốt 29/12/2026: **"tính cả VAT vào vì a phải trả VAT"**. "Chi phí ròng" trong file GMV Max
là số CHƯA thuế; tiền ví bị trừ thật cao hơn ~10% ở các tháng chi đều (T5 1,093 · T8 1,090 ·
T10+T11 gộp 1,109) — phần lệch này trước đây bị giải thích nhầm là "lệch kỳ" hết.

- `calc.js`: `TT_ADS_VAT = 0.10`; `tiktok.ads.chiPhi` = ròng × 1,1 (đi vào Chi phí + Lãi lỗ),
  kèm `chiPhiChuaVat`, `vat`. Dòng con (video/LIVE/KOC/shop) và **ROI vẫn là số chưa VAT** để
  khớp màn hình TikTok. Tháng thiếu file dùng số cấn ví thì KHÔNG nhân thêm (cấn ví đã gồm VAT).
- Mức 10% là suy từ số cấn ví, chưa đối chiếu hoá đơn VAT của TikTok — có hoá đơn khác mức này
  thì đổi đúng 1 hằng số rồi "Cập nhật lại lịch sử".
- T11/2026: 44.211.867 + VAT 4.421.187 = **48.633.054đ**. Bảng số ở mục này và mục 5 là số CHƯA VAT.
- **Quảng cáo Shopee cũng cộng VAT 8% (chủ shop chốt 29/12/2026, bấm "Cộng VAT Shopee"; thay cho
  ghi chú cũ "Shopee chưa cộng VAT, chờ chốt").** Lý do giống TikTok: file Dịch vụ Hiển thị và mệnh
  giá nạp ví là số CHƯA thuế, tiền shop trả thật là mệnh giá + 8% ("Tổng thanh toán" ở trang nạp).
  - `calc.js`: `SP_ADS_VAT = 0.08`; `shopee.ads.chiPhi` = chi phí trong file × 1,08, kèm
    `chiPhiChuaVat`, `vat`, `vatTyLe`. `chiTiet` từng chiến dịch và **ROAS vẫn là số chưa VAT** để
    khớp trang quảng cáo Shopee. `combineShopeeAds` cộng `vat` các tháng, ROAS chia `chiPhiFileChuaVat`.
  - Tháng có file: `chiPhiVanHanh.adsKhac` = `shopee.ads.chiPhi` làm tròn (web tự điền, đã gồm VAT).
  - Tháng theo tiền nạp (T1, T2, T4/2026, cờ `adsKhacTheoNap`): Claude đã nhân sẵn 1,08 vào
    `adsKhac` ngày 29/12/2026, ghi kèm `adsKhacChuaVat` (số gốc) và `adsKhacVat` (tiền thuế).
    **Có 2 trường này rồi thì KHÔNG nhân lần nữa.** Sau này nhập tháng theo tiền nạp thì lấy luôn
    "Tổng thanh toán" (đã cộng 8%), hoặc mệnh giá × 1,08 và ghi đủ 2 trường trên.
  - Số nhập tay thuần (không cờ) thì giữ nguyên, coi như chủ shop đã nhập số thật trả.
  - T11/2026: 10.056.598 + VAT 804.528 = **10.861.126đ**. Bảng số ở mục 5 là số CHƯA VAT.
  - Mức 8% là thuế suất giảm đang áp dụng; khi về 10% thì đổi hằng số — nhưng tháng cũ đã trả 8%
    nên đừng "Cập nhật lại lịch sử" các tháng cũ bằng mức mới (cần thì thêm mốc ngày vào code).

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

### 2b. Tự tải hằng tháng qua Chrome Shopee (chủ shop chốt 17/12/2026, thay cho "chủ shop tự tải")

Task theo lịch `tai-ads-shopee-hang-thang`, đêm ngày 1–6 và 15–20 khoảng 02:35 (trước TikTok 03:20 và
robot 05:30). Xong lượt nào đánh dấu lượt đó, các đêm sau thoát ngay; hỏng thì đêm sau tự thử lại.

⚠️ Trang quảng cáo chạy bằng tiền thật. **CHỈ bấm:** "Tải dữ liệu", "Số liệu thống kê chung".
**KHÔNG bấm** Bật/Tắt, Nạp tiền, Tạo chiến dịch, Chỉnh sửa, Áp dụng, Tăng cường, Tự động nạp.

0. `py tools\nap_file_ads.py --san shopee --can-tai`. In `KHONG_CAN` → **kết thúc luôn, không mở Chrome**.
   In `CAN_TAI` → dùng đúng link nó in ra, không tự tính ngày.
1. `powershell -ExecutionPolicy Bypass -File scripts\mo-cua-so-chrome.ps1` (cửa sổ thu nhỏ thì không bấm được).
2. `select_browser` `14db4f42-cf48-4668-9bbb-633ede2a6d7f`, **gọi riêng ngay trước MỖI lượt
   browser_batch** (nó hay tự nhảy về Chrome kia, báo "Tab … is not in Claude's tab group"). Mở tab mới: link bước 0, đợi 8 giây.
3. Chụp màn hình: ô ngày đúng tháng. Ghi lại **"Chi phí"** của kỳ, phải đủ từng chữ số
   (màn hình rút gọn kiểu "10,1tr" thì rê chuột hoặc cộng cột Chi phí trong danh sách).
4. Cuộn tới danh sách dịch vụ → "Tải dữ liệu" → "Số liệu thống kê chung" → đợi khoảng 20 giây →
   bảng "Báo cáo mới nhất" → nút đỏ "Tải dữ liệu" ở **hàng đầu**. File CSV rơi vào Downloads.
5. `py tools\nap_file_ads.py --san shopee --tong <Chi phí ở bước 3>`. Máy kiểm đúng loại, đúng kỳ, khớp
   màn hình (lệch < 2%) rồi mới chép lên Drive; kỳ đã lên sổ thì tính lại. Báo sai thì tải lại **một lần**.
6. Đóng tab vừa mở.
7. Không tải được (đăng xuất, CAPTCHA, Chrome không kết nối, tải lại 1 lần vẫn sai):
   `py tools\nap_file_ads.py --san shopee --bao-loi "<lý do ngắn>"` rồi dừng.

Lên sổ mà vẫn thiếu file này thì `chay_tai_file.py` nhắc Telegram: lãi đang cao hơn thật.

**Lỗi đã sửa 17/12/2026 (`onSaveHistory`):** kỳ có file ads Shopee mà lưu lại thì sổ chỉ giữ `adsKhac`,
xoá mất lương kho/live/vật tư nhập tay. Nay gộp từng ô với bản cũ; không đọc được bản cũ thì không ghi.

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

> **⚠️ Cập nhật 17/12/2026 — 3 file GMV Max TikTok phải TẢI TAY (thay cho "robot tự tải" bên dưới).**
> Chạy thật ngày 16–17/12: trang Seller mở được, chọn kỳ được, bấm Xuất → Tổng hợp được, nhưng file
> nằm ở `ads.tiktok.com` và máy chủ này trả **403** cho Chrome của robot (cả file tĩnh), không ghi
> lý do. Đây là phía TikTok chặn → **không tìm cách lách** (không giả trình duyệt, không gọi thẳng
> link). Registry đã đặt `thu_cong: true` cho 3 mục.
>
> **Hằng tháng (chủ shop chốt 17/12/2026: Claude tự tải; tối 17/12 TikTok chuyển sang Chrome vàng `14db4f42…`, nhắc lại 24/12/2026):** task theo lịch
> `tai-ads-tiktok-hang-thang`, đêm ngày 1–6 và 15–20 khoảng 03:20, làm theo mục 4b.
> Xong lượt nào đánh dấu lượt đó, các đêm sau thoát ngay; hỏng thì đêm sau tự thử lại. Thiếu file thì sau khi
> lên sổ máy nhắc qua Telegram.
>
> **Lên sổ không còn làm mất phần tách KOC/shop:** lên sổ là ghi đè cả kỳ, trước đây chỉ dùng file
> vừa tải nên thiếu file ads là mất luôn số đã có. `bo_sung_file_tuy_chon()` trong
> `tools/chay_tai_file.py` giờ bù mọi file tuỳ chọn còn thiếu: lấy từ Drive, không có thì lấy từ
> kho file của sổ.
>
> **Kiểm số 17/12/2026:** trong Creative data, tài khoản SOME.TIME nằm gọn ở nhóm "Tài khoản chính
> thức", không lẫn sang KOC. Tiền LIVE GMV Max là của **shop**: doanh thu QC LIVE T11 86,9tr sát
> doanh số LIVE của shop trên dashboard (89,1tr), còn LIVE của KOC là 224,9tr.
> Khoảng 10% tiền (13,8tr/133,3tr chi phí gộp T1–T11) TikTok không gắn với mẫu QC nào → không
> biết thuộc KOC hay shop, đừng tự chia.


`tools/registry_tai_file.json`: 3 mục `tiktok_ads_*_thang` (`kieu: tt_ads_gmvmax`, có thêm
`ads_tab` = product|live và `ads_cap` = chien_dich|mau_quang_cao) + `shopee_ads_thang`
(`thu_cong: true` — Claude tải qua Chrome theo mục 2b, robot lấy từ Drive).
Luồng Playwright: `tools/tai_file_san.py` → `tt_ads_gmvmax()`.
Cả 4 file đều **tuỳ chọn**: thiếu thì sổ vẫn lên số, chỉ mất phần tách.

### 4b. Các bước tải (chạy thật 17/12/2026 trên Chrome Minh, ra đúng số T11; từ tối 17/12 làm trên Chrome vàng)

⚠️ Đây là trang chạy quảng cáo bằng tiền thật. **CHỈ bấm:** Product/LIVE GMV Max, Chiến dịch, Mẫu
quảng cáo, Xuất, Tổng hợp. **KHÔNG bấm** nút Bật/Tắt, Chỉnh sửa, Tăng cường, Áp dụng, Tạo quảng cáo.

0. **Chạy trước tiên:** `py tools\nap_file_ads.py --can-tai`. In `KHONG_CAN` → **kết thúc luôn, không
   mở Chrome**. In `CAN_TAI` → dùng đúng link nó in ra (đã tính sẵn ngày), không tự tính ngày.
1. `select_browser` `40800ac7-074b-4077-be62-257ed7e08ef7` (gọi riêng) → mở tab mới:
   link ở bước 0. Đợi 8 giây. Ghi lại số **"Chi phí"** ở khối Tổng quan.
2. Cuộn tới "Danh sách chiến dịch", **chụp màn hình kiểm ô ngày của khối này đúng tháng**.
3. Product GMV Max + tab Chiến dịch → Xuất → **Tổng hợp** → đợi 20 giây. File **tự rơi vào
   Downloads**, không cần bấm trong Lịch sử xuất.
4. Tab **Mẫu quảng cáo** → Xuất → Tổng hợp → đợi 20–60 giây.
5. **LIVE GMV Max** (tab Chiến dịch) → Xuất → Tổng hợp → đợi 20 giây.
6. `py tools\nap_file_ads.py --tong <số Chi phí ở bước 1>` — kiểm đủ 3 file đúng kỳ, chép lên Drive, kỳ nào đã lên sổ thì tính lại.
   Báo thiếu file nào thì xuất lại đúng file đó **một lần**.
7. Đóng tab vừa mở.
8. Không tải được (đăng xuất, CAPTCHA, Chrome không kết nối, thử lại 1 lần vẫn thiếu):
   `py tools\nap_file_ads.py --bao-loi "<lý do ngắn>"` rồi dừng. Đêm sau task tự chạy lại.

**Các chốt chống sai số (17/12/2026, đã thử giả lập 12 tình huống + chạy `computeAll` thật):**
- Máy chỉ nhận đủ cả 3 file, đúng kỳ trên tên file, tổng khớp màn hình (lệch < 2%).
- File tháng khác lạc vào thư mục Drive: robot bỏ qua. Thả tay lên sổ: sổ bỏ file đó và báo rõ.
- Thiếu file Product mà có LIVE: trước đây sổ tính tiền video = 0 (lãi cao giả) → nay dùng số cấn ví.
- Gộp kỳ có tháng thiếu file: trước đây mất hết phần tách → nay vẫn hiện, phần thiếu thành dòng riêng.
- Thả 3 file ads vào tab "Tải file & lịch sử": sổ tự gợi ý tháng và điền các file còn lại. Trước đây
  không gợi ý khi thả nhiều file, và T1–T7/2026 bị gợi ý nhầm sang tháng sau.
- Khối "Quảng cáo 2 sàn" có dòng "File quảng cáo TikTok của tháng: ✓/✗" cho từng file.

### 4c. Muốn máy tắt vẫn chạy → API chính thức của TikTok (chưa làm, chờ chủ shop đăng ký)

Chủ shop hỏi 17/12/2026: cần ổn định, PC tắt vẫn chạy. Cách qua Chrome không làm được (cần PC bật,
app Claude mở, TikTok còn đăng nhập mà phiên chỉ sống 7 ngày). Đã đọc tài liệu chính thức:

- `GET https://business-api.tiktok.com/open_api/v1.3/gmv_max/report/get/`, kỳ tối đa 365 ngày nếu
  không chia theo ngày. Có `cost`, `net_cost`, `orders`, `gross_revenue`, `roi`.
- Cấp mẫu quảng cáo có `tt_account_authorization_type`: **`TTS_TT` = shop, `AFFILIATE` = KOC**;
  `shop_content_type`: `VIDEO` / `PRODUCT_CARD`. Đủ để dựng lại bảng trên sổ.
- Mã truy cập dài hạn **không hết hạn** (trừ khi chủ shop huỷ quyền).
- Chủ shop phải tự làm: đăng ký nhà phát triển ở business-api.tiktok.com (hồ sơ phải được duyệt
  trước), tạo app xin quyền đọc báo cáo (TikTok ghi duyệt 2–3 ngày làm việc), bấm cho phép.
- Chưa kiểm: TikTok có duyệt app của shop không; `tt_account_name` có thể trả 0/-1 với KOC nếu mã
  không có quyền với tài khoản đó → bảng "Top KOC" có thể mất tên.
- Mã truy cập TUYỆT ĐỐI không để trong repo (repo public).

---

## 5. Đã nạp lịch sử T1–T11/2026 (làm ngày 15/12/2026)

33 file GMV Max (11 tháng × Product/Live/Creative) đã tải từ seller center và đẩy thẳng
vào **kho file của sổ** (Supabase Storage, bucket `monthly-files`, path
`<slug-thang>/<role>__<ten-file>.xlsx`), khai báo vào cột `files` của `monthly_reports`,
rồi tính lại từng tháng bằng `computeAll()` chạy trong trình duyệt. Kết quả:

| Tháng | QC TikTok thật | video KOC | video shop | thẻ SP | LIVE | QC Shopee | ROI TikTok |
|---|---|---|---|---|---|---|---|
| T1 | 21.745.303 | 16.653.105 | 1.501.103 | 1.158.833 | 0 | 22.500.000 (nạp) | 23,58 |
| T2 | 7.494.479 | 5.561.245 | 415.235 | 431.045 | 0 | 15.500.000 (nạp) | 18,95 |
| T3 | 0 | 0 | 0 | 0 | 0 | — | — |
| T4 | 2.432.976 | 1.594.163 | 25 | 432.872 | 0 | 3.000.000 (nạp) | 18,19 |
| T5 | 2.738.491 | 2.196.259 | 92 | 251.605 | 0 | 4.520.808 | 14,10 |
| T6 | 4.345.060 | 3.585.860 | 0 | 333.586 | 0 | 4.526.104 | 11,40 |
| T7 | 5.252.623 | 4.662.832 | 1 | 317.143 | 0 | 5.650.826 | 12,06 |
| T8 | 5.505.883 | 4.968.030 | 81 | 315.170 | 0 | 5.146.310 | 9,60 |
| T9 | 9.699.150 | 8.818.187 | 315 | 569.002 | 0 | 5.476.047 | 13,68 |
| T10 | 26.032.591 | 15.452.335 | 167.236 | 1.239.637 | 5.789.238 | 8.425.015 | 10,32 |
| T11 | 44.211.867 | 31.311.405 | 476.655 | 1.380.583 | 9.834.235 | 10.056.598 | 14,95 |
| **Tổng** | **129.458.423** | **94.803.421** | **2.560.743** | **6.429.476** | **15.623.473** | **84.801.708** | — |

Nhận xét đáng chú ý: **94,8tr/129,5tr (73%) tiền quảng cáo TikTok đổ vào video của KOC**,
video của shop chỉ 2,56tr (2%). LIVE GMV Max mới bật từ T10.

Số QC TikTok sau khi tính lại **thấp hơn** số cũ (lấy từ ví) ở hầu hết các tháng → lãi của
11 tháng cộng lại tăng khoảng 14,6tr. Riêng T9 ngược lại: số cũ 6,81tr, số thật 9,70tr
(lãi T9 giảm 2,89tr) vì tháng đó ví bị cấn chậm.

### Cách lấy nhanh nhiều tháng bằng trình duyệt (đã chạy thật 15/12/2026)

Trang có thể đặt kỳ **thẳng trong URL**:
`?mpa=1&type=product|live&list_start_date=<ms>&list_end_date=<ms>`
(`reporting_level=3` KHÔNG tự chọn tab Mẫu quảng cáo — vẫn phải click tab đó).
Lịch sử xuất **lọc theo tab đang xem** (ở tab LIVE chỉ thấy "Live campaign data"), giữ
nhiều mục, nên cách nhanh nhất là: xuất hết 11 tháng của MỘT loại → mở lịch sử một lần →
bấm tải lần lượt. Tên hàng Creative **không có ngoặc đơn** (`Creative data 2026-11-01 - 2026-11-30`),
khác 2 loại kia (`Product campaign data (2026-11-01 - 2026-11-30)`) — dò bằng regex chung sẽ trượt.
Link tải nằm ở domain `ads.tiktok.com` nên phải fetch từ chính domain đó (CORS).

### Shopee T1–T11/2026: đã đủ số (làm ngày 17/12/2026, thay cho mục "còn thiếu T1–T4, T10, T11")

Chủ shop yêu cầu 17/12/2026: đủ số và file ads cả 2 sàn T1–T11.

- **T5–T11: có file gốc** trên Drive và trong sổ. T5–T7 trước đó là số nhập tay, khớp từng đồng với file.
- **T1, T2, T4: số theo TIỀN NẠP ví quảng cáo**, không có báo cáo gốc. Shopee chỉ giữ báo cáo
  quảng cáo khoảng 6 tháng, các tháng này hiện trống. T3 không có lượt nạp nào.
  Sổ ghi vào `chiPhiVanHanh.adsKhac` kèm cờ `adsKhacTheoNap: 1` để hiện đúng nguồn.
  Drive có `Bang-ke-nap-tien-ads-Shopee-2026-MM.csv` (Claude chép lại, KHÔNG phải báo cáo Shopee).
- Nguồn tiền nạp: `https://banhang.shopee.vn/portal/value-add/ads/order/list/completed?supplierId=1`.
  Lấy **mệnh giá** (chưa thuế), không lấy "Tổng thanh toán" (đã cộng 8%). Danh sách không hiện ngày,
  phải mở chi tiết đơn.
- Độ tin cậy, so tiền nạp với báo cáo thật: T5 4,5/4,52 · T6 4,5/4,53 · T7 5,5/5,65 · T8 5,0/5,15 ·
  T9 5,5/5,48 · T10 8,5/8,43 · T11 10,0/10,06 triệu → lệch dưới 3% mỗi tháng.
  Riêng T1 kém chắc hơn: tháng 12/2025 nạp các gói lớn, số dư chuyển sang T1 thì không biết.
- Gộp nhiều tháng: `combineShopeeAds` cộng cả tháng nhập tay (trước 17/12 chỉ cộng tháng có file → hụt 41tr).

Cách tải: mục 2b. ⚠️ Phải tải mỗi tháng, để quá khoảng 6 tháng là mất báo cáo.

### Bản lưu trên Drive

- Bảng tổng hợp 11 tháng: Google Sheet **"Chi phí quảng cáo 2 sàn 2026 (T1-T11)"** trong
  thư mục `Dashboard Vận Hành - Data`.
- 33 file gốc: chạy `scripts/chep-file-quang-cao-len-drive.bat` trên PC (gọi
  `tools/dong_bo_ads_drive.py`) để chép từ kho của sổ về `Tháng {M}-2026/TikTok Shop`.
  File Creative ~420KB/tháng nên không đẩy qua connector Drive được, phải để PC chép.

## Tab "Quảng cáo" trong Sổ Vận Hành (chủ shop duyệt 29/12/2026)

Lý do: khối "Quảng cáo 2 sàn" ở Dashboard khó đọc và không ra kết luận; ROI không dùng để quyết
được vì GMV Max tự nhận 73–130% doanh thu TikTok thật. Tab mới (`ads.js`) trả lời 4 việc: tăng/giảm
tiền, KOC nào book tiếp, video nào làm thêm, LIVE có đáng chạy.

- **Mức trần:** quảng cáo ăn dưới 25% lãi của sàn = xanh, 25–40% = vàng, trên 40% = đỏ.
  Lãi = doanh thu − giá vốn − phí sàn, chưa trừ lương và vật tư. Số do Claude đề xuất, chủ shop cho
  đưa vào sổ và không yêu cầu đổi.
- **Tên gọi (chủ shop đặt 30/12/2026):** "% ads/Lợi nhuận" (thay cho "phần lãi bị quảng cáo ăn") và thêm
  "% ads/DT" = tiền quảng cáo ÷ doanh thu sàn. Màu vẫn chấm theo % ads/Lợi nhuận. Cả 2 chỉ có sau khi
  chốt tháng (task `thang-moi` tải file → `monthly_reports`), nên không kịp để chỉnh trong tháng.
- **So KOC/video bằng (tiền quảng cáo + hoa hồng ước tính) ÷ doanh thu, không so bằng ROI.** Từ 20 đơn
  mới xét; rẻ hơn trung bình KOC tháng đó ít nhất 1 điểm % = nên book thêm, đắt hơn từ 2 điểm = đang đắt.
- **LIVE phải cộng lương live, video phải cộng hoa hồng** rồi mới so giá mỗi đơn. Chỉ so tiền quảng cáo
  thì tưởng LIVE đắt gấp đôi, trong khi T11/2026 LIVE 27.100đ, video 26.200đ mỗi đơn (đã gồm VAT 10%).
- Chi tiết KOC/video lưu ở `data.tiktok.ads.noiDung.chiTietQc`, tự có khi tính tháng với file Creative data.
- KHÔNG làm tin Telegram cảnh báo quảng cáo (chủ shop chốt 29/12/2026: "k cần làm báo tin tele").

### Số quảng cáo theo tuần (chủ shop chốt 29/12/2026: "Làm số tuần")

Nút **Theo tháng / Theo tuần** ở đầu tab. Tuần = thứ 2 → chủ nhật. Nạp bằng `tools/nap_ads_tuan.py`, lưu
riêng ở kho file `monthly-files/ads-tuan/ads-tuan.json`, **không đụng `monthly_reports`** nên không ảnh
hưởng lãi lỗ tháng. JSON giữ số **chưa VAT**, web tự cộng (TikTok 10%, Shopee 8%).

- **% ads/Lợi nhuận và % ads/DT ước tính theo tuần, chấm xanh/vàng/đỏ (chủ shop chốt 30/12/2026, "Làm
  luôn"; thay cho quy tắc 29/12 "không chấm màu theo lãi").** Lý do: số tháng chỉ có sau khi chốt, không
  kịp chỉnh. Tiền ads mỗi đơn cũng không đủ để báo: tháng 12 mỗi đơn vẫn ~20.000đ mà % ads/Lợi nhuận
  TikTok đã từ 15% (T11) lên khoảng 38%.
  - Cách ước: tiền đơn ĐẶT trong tuần trên Sapo (trừ đơn huỷ) × (lợi nhuận, doanh thu ÷ tiền đơn đặt của
    tháng chuẩn). T11: TikTok 0,318 và 0,894; Shopee 0,306 và 0,853.
  - Tháng chuẩn = tháng gần nhất đã chốt lại (`daChotLai`, hoặc từ ngày 20 tháng sau). Không lấy lần chốt
    đầu tháng vì còn nhiều đơn chưa giao xong, tỷ lệ thấp giả. Đổi tháng chuẩn thì số tuần cũ nhích theo.
  - Nguồn: khoá `doanhSo` trong `ads-tuan.json`, do `py tools\nap_ads_tuan.py --doanh-so` ghi (chỉ đọc
    Sapo, không cần Chrome; mỗi lần lấy lại từ đầu tháng trước để cập nhật đơn huỷ muộn).
  - Độ lệch khi thử lại bằng tỷ lệ tháng liền trước: TikTok T8–T11 lệch 1–9 điểm %; Shopee T11 dưới 1,
    các tháng ít đơn trước đó 5–34 điểm. Trên web luôn ghi "ước tính".
- Tiền quảng cáo mỗi đơn: so với tuần trước, lệch quá 15% mới gọi là đắt lên / rẻ đi; dưới 20 đơn thì ghi "Còn ít đơn".
- Số này chưa gồm hoa hồng KOC và lương live → không so video với LIVE ở đây, muốn so thì xem theo tháng.
- KOC và video vẫn theo luật của tháng (quảng cáo + hoa hồng, từ 20 đơn).
- Không nhắn Telegram, kể cả khi tải lỗi. Tuần thiếu file thì web ghi "Chưa có số".

**Các bước tải** (task `tai-ads-hang-tuan`, sáng thứ 2, lỗi thì sáng thứ 3, thứ 4 tự thử lại; chạy thật
29/12/2026 cho 4 tuần 30/11–27/12, khớp màn hình cả 4). Nút được bấm / cấm bấm y như mục 2b và 4b.

0. `py -W ignore tools\nap_ads_tuan.py --doanh-so` (1–3 phút). Lỗi thì chạy lại một lần rồi vẫn làm tiếp.
1. `py tools\nap_ads_tuan.py --san tiktok --can-tai` và `--san shopee --can-tai`. `KHONG_CAN` thì bỏ sàn đó.
2. TikTok (Chrome vàng `14db4f42-cf48-4668-9bbb-633ede2a6d7f`): mở link vừa in, ghi "Chi phí" ở Tổng quan,
   rồi xuất 3 file đúng như bước 2–5 mục 4b. Mỗi file phải đợi xong mới bấm sang mục khác.
   Lưu: `py tools\nap_ads_tuan.py --san tiktok --tong <Chi phí>`.
3. Shopee (cùng Chrome): mở link, ghi "Chi phí Dịch vụ Hiển thị", tải file như bước 3–4 mục 2b.
   Lưu: `py tools\nap_ads_tuan.py --san shopee --tong <Chi phí>`.
4. Máy báo ✗ thì tải lại đúng file đó **một lần**. Đóng tab đã mở.

⚠️ Shopee hay hiện liền 2–3 hộp quảng cáo khi mở trang (Ads Assistant, "Phần Thưởng Độc Quyền" mời bật
**Nạp Tiền Tự Động**, "Nhiệm vụ Phần thưởng"). **Chỉ bấm dấu X ở góc hộp**, không bấm "Bật ngay", "Thiết
lập", "Xem nhiệm vụ". Đóng hết rồi chụp lại màn hình mới bấm "Tải dữ liệu".

⚠️ Báo "Tab … is not in Claude's tab group" = phiên khác vừa đổi Chrome: `select_browser` lại rồi làm tiếp.
