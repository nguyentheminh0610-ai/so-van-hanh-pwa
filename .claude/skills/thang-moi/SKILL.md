---
name: thang-moi
description: Tải bộ file báo cáo tháng từ Shopee Seller + TikTok Shop Seller, kiểm file, upload lên Sổ Vận Hành (so-van-hanh-pwa.vercel.app), tính toán và lưu vào lịch sử, rồi báo cáo chủ shop qua Telegram -- dùng khi chủ shop nói "chốt tháng", "tải file tháng", "làm số liệu tháng X", "cập nhật sổ vận hành", hoặc khi tới kỳ chạy hằng tháng (sau ngày 20). Bao gồm cả việc kiểm tra bộ file có bị tải quá sớm không (lỗi làm lãi tụt giả tạo), điền chi phí vận hành, và đối chiếu chéo số của sổ với số hiển thị trên seller center. KHÔNG dùng cho báo cáo kho hằng ngày (xem daily-warehouse-report).
---

# Chốt số liệu tháng cho Sổ Vận Hành

## Việc này để làm gì

Mỗi tháng Sổ Vận Hành cần 6 file bắt buộc + 5 file tuỳ chọn tải từ 2 seller center. Skill này làm trọn: tải → kiểm → upload → tính → lưu → báo cáo. Mục tiêu của chủ shop là **mỗi tháng chỉ việc vào xem dashboard**, không phải đụng tay.

## ⚠ TỪ 18/11/2026 — TỰ ĐỘNG NGÀY 1 + NGÀY 15, KHÔNG CẦN CHẠY SKILL NÀY
Máy PC tự tải/upload/Lưu vào **ngày 1** (số tạm) và **ngày 15** (cập nhật đơn hoàn thành, ghi đè cùng
nhãn kỳ). Chi tiết ở [reference_tai_file_tu_dong.md](../../shared/reference_tai_file_tu_dong.md). Quy tắc
"chỉ chạy sau ngày 20" bên dưới **chỉ còn áp cho bản làm tay qua Claude** và cho việc "chốt hẳn" số.

## CÓ BẢN TỰ ĐỘNG 0 TOKEN (chốt 31/10/2026)

Bộ file tháng giờ có thể **tải + xếp Drive + upload + Tính + tự Lưu** hoàn toàn
tự động trên PC trực, xem [reference_tai_file_tu_dong.md](../../shared/reference_tai_file_tu_dong.md)
(`tools/chay_tai_file.py --lich thang`). Nó dùng CHÍNH `check_month_files.py` +
`calc.js` của sổ nên không lệch số, và có 3 lớp chặn (qua ngày 20 + kiểm file +
quét cảnh báo) mới tự Lưu. Skill này (chạy qua Claude) vẫn dùng khi: cần làm tay,
cần đọc/giải thích cảnh báo, hoặc bản tự động báo Telegram có cảnh báo cần soi.
File gốc lưu Drive theo `Dashboard Vận Hành - Data/Tháng {M}-{YYYY}/{sàn}/`.

## CHẠY KHI NÀO — quan trọng, đừng bỏ qua

**Chỉ chạy sau ngày 20 của tháng kế tiếp.** Đây không phải quy ước cho đẹp mà là lỗi đã đo được thật:

Doanh thu trong sổ chỉ tính đơn **đã hoàn thành**, nhưng phí sàn lấy từ file tài chính là **mọi đơn quyết toán trong kỳ**. TikTok cần khoảng 3 tuần sau đơn cuối cùng mới chốt "Đã hoàn tất". Tải sớm → đơn tuần cuối tháng chưa hoàn thành → doanh thu hụt mà phí sàn vẫn đủ → **lãi tụt giả tạo**.

Số thật tháng 8/2026: tải ngày 13-14/09 (tưởng là đủ 2 tuần) thì vẫn còn **64 đơn TikTok (26,3%) + 17 đơn Shopee (11,4%)** chưa hoàn thành → biên lãi báo 10,5% thay vì ~22%. Tra Sapo thì 15/15 đơn mẫu sau đó đều đóng thành công — tiền là thật, chỉ là chưa kịp ghi nhận.

Nếu buộc phải chạy sớm: vẫn làm được, nhưng **phải nói rõ với chủ shop là số lãi chưa chốt** và hẹn chạy lại sau ngày 20.

## Trình duyệt nào dùng được — ĐÃ KIỂM THẬT 22/10/2026

**Dùng Browser 1 (Chrome trên máy Mac, deviceId `af1ae8fc-...`).** Lý do quyết định: file tải về nằm **ngay trên máy Mac** nên mới chạy được script kiểm và `file_upload` lên Sổ Vận Hành. Chrome trên máy Windows tải về máy Windows → phiên chạy ở Mac KHÔNG đọc được file, coi như tải xong cũng vô dụng.

Mac Chrome đã đăng nhập sẵn **cả TikTok Seller lẫn Shopee** (sometime_official) — đã xác minh.

Luôn `select_browser` trước khi mở trang. Nếu nhóm tab cũ bị treo (navigate xong vẫn ra màn đăng nhập), gọi `tabs_context_mcp` với `createIfEmpty: true` để mở nhóm tab mới rồi thử lại — đừng vội kết luận "chưa đăng nhập".

**Chế độ quyền của cuộc chat:** nếu `navigate` báo `Navigation to this domain is not allowed` cho MỌI tên miền lạ (kể cả google.com) thì cuộc chat đang kẹt ở chế độ quyền hạn chế (`chromePermissionMode: follow_a_plan`, thường do trước đó vào chế độ Plan). Nhờ chủ shop mở menu Mode → chọn lại **Auto**. Không phải lỗi quyền trong Chrome, chỉnh `chrome://extensions` vô ích.

**Shopee chặn bằng mật khẩu:** vào mục Tài Chính → Doanh Thu, Shopee bật hộp "nhập mật khẩu Shopee của bạn". **Claude KHÔNG được nhập mật khẩu** — dừng lại, nhờ chủ shop tự nhập rồi báo xong, sau đó mới tải tiếp file Income.

## Bước 1 — Tải file

Tải vào một thư mục riêng cho tháng đó, ví dụ `~/Downloads/so-van-hanh-2026-09/`.

**Shopee** (`banhang.shopee.vn`) — chọn đúng khoảng 01 → hết tháng:

| Vai trò | Tên file mẫu các kỳ trước | Bắt buộc |
|---|---|---|
| Tài chính | `Income.đã phát hành.vn.20260901_20260930.xlsx` | ✅ |
| Đơn hàng | `Order.all.20260901_20260930.xlsx` | ✅ |
| Trả/hoàn | `Order.return_refund.20260901_20261001_part_1_of_1.xls` | ✅ |
| Giao thất bại | `Order.failed_delivery.20260901_20261001_part_1_of_1.xlsx` | — |
| Shop Stats | `sometime_official.shopee-shop-stats.20260901-20260930.xlsx` | — |

**Shop Stats tải thế nào** (chốt 15/12/2026 — trước đó không có luồng nên bị bỏ
quên, T4/T5/T7/T10/T11/2026 mất hẳn mục Voucher extra + Doanh thu theo kênh):
Phân Tích Bán Hàng → Tổng quan (`/datacenter/dashboard`) → đổi **"Loại Đơn Hàng"
sang "Đơn Đã Thanh Toán"** (mặc định là "Đơn hàng đã đặt") → "Khung Thời Gian" →
rê chuột vào **"Theo tháng"** → bấm đúng tháng → **"Tải dữ liệu"**. File tải
THẲNG về máy, không qua lịch sử xuất. Shopee **chặn 1 lần xuất/phút** — bấm sớm
hơn chỉ hiện toast, không ra file. Đã viết luồng tự động `sp_shop_stats` trong
`tools/tai_file_san.py` nên từ kỳ sau PC tự tải.

**TikTok** (`seller-vn.tiktok.com`):

| Vai trò | Tên file mẫu | Bắt buộc |
|---|---|---|
| Đơn hàng | `Tất cả đơn hàng-....xlsx` (có sheet `OrderSKUList`) | ✅ |
| Trả hàng | `Đơn trả hàng_hoàn tiền-....xlsx` | ✅ |
| Tài chính | `income_20260914001237(UTC+7).xlsx` (sheet `Chi tiết đơn hàng`, có cột `Tổng số tiền quyết toán`) | ✅ |
| Creator List | `Transaction_Analysis_Creator_List_20260901-20260930.xlsx` | — |
| Shop Performance (kênh bán + traffic, thêm 11/12/2026) | `Shop_Performance_<ngày xuất>.xlsx` — Phân tích cửa hàng → Số liệu chính → icon tải; kỳ ở ô A1 | — |
| QC GMV Max — video (thêm 15/12/2026) | `Product campaign data 2026-11-01 - 2026-11-30.xlsx` | — |
| QC GMV Max — LIVE | `Live campaign data ....xlsx` | — |
| QC GMV Max — từng video (tách KOC/shop) | `Creative data ....xlsx` | — |

Khu "Kênh bán TikTok" (KOC/shop tự bán, video/LIVE/thẻ SP, traffic): xem [reference_tiktok_channel_breakdown.md](../../shared/reference_tiktok_channel_breakdown.md).

**BẪY:** file tài chính TikTok lọc theo **ngày quyết toán**, không phải ngày đặt đơn — phải chọn đúng kỳ, đừng để mặc định.

**Quảng cáo (chốt 15/12/2026 — thay cho ghi chú cũ "QC TikTok không cần tải"):** tải cả 4 file
quảng cáo, cách bấm nút + bẫy đọc ở [reference_ads_cost.md](../../shared/reference_ads_cost.md).

- **TikTok**: Marketing → Quảng cáo cửa hàng → "Bảng thông tin quảng cáo" → chọn kỳ → Xuất →
  **Tổng hợp** → mở lại Xuất → **Lịch sử xuất** → tải. Làm 3 lần: Product GMV Max (tab Chiến dịch),
  LIVE GMV Max (tab Chiến dịch), Product GMV Max (tab **Mẫu quảng cáo** → Creative data).
  Dòng "GMV thanh toán cho Quảng cáo TikTok" trong file tài chính **chỉ là tiền ví bị cấn theo
  ngày quyết toán**, lệch vài triệu so với chi thật (T11/2026 lệch 5,56tr) — có 3 file GMV Max thì
  sổ tự dùng số thật và bỏ số cấn ví.
- **Shopee**: Kênh Marketing → Quảng cáo Shopee → Tải dữ liệu → "Số liệu thống kê chung"
  (ví quảng cáo Shopee KHÔNG nằm trong file Income — đã kiểm, không có đồng nào).

## Bước 2 — Kiểm file TRƯỚC khi upload

```bash
python3 .claude/skills/thang-moi/scripts/check_month_files.py ~/Downloads/so-van-hanh-2026-09
```

Script nhận diện file theo **nội dung** (tên sheet + tiêu đề cột) nên đổi tên file thoải mái. Nó báo: đủ/thiếu từng vai trò, khoảng ngày thật trong file (bắt lỗi tải nhầm tháng), 2 sàn có cùng tháng không, và **tỷ lệ đơn chưa hoàn thành** của từng sàn.

**TUYỆT ĐỐI không nhận diện file bằng "file mới nhất trong Downloads"** — đúng tinh thần mục 5 của `.claude/shared/notice_naming.md`. Đã dính thật 22/10: bấm nhầm dòng trong danh sách báo cáo Shopee nên tải về file tháng 10 trong khi tưởng là tháng 9. Mỗi file tải xong phải mở ra kiểm **role + khoảng ngày thật bên trong**, rồi mới xếp vào thư mục tháng.

Thoát mã 0 = dùng được. Mã 1 = còn vấn đề, đọc phần "CẦN XỬ LÝ" rồi sửa trước khi đi tiếp. **Nếu nó báo "TẢI QUÁ SỚM" thì đừng upload** — đợi qua ngày 20 rồi tải lại, nếu không sẽ phải làm lại từ đầu.

2 bẫy kỹ thuật script đã xử sẵn (đừng viết lại cho mệt): file `.xls` của Shopee thực ra là xlsx đặt sai đuôi; file sàn khai sai `<dimension>` nên không được mở bằng `read_only=True` kẻo chỉ đọc ra 1 cột.

## Quy ước lưu file (chốt 22/10/2026)

- Mỗi kỳ một thư mục riêng: `~/Downloads/svh-YYYY-MM/` (vd `svh-2026-09`).
- **Giữ nguyên tên file gốc do sàn đặt** — không đổi tên. Web nhận diện bằng nội dung, còn tên gốc giữ được dấu vết kỳ/giờ xuất để đối chiếu về sau. Trùng tên thì bỏ hậu tố ` (1)` do trình duyệt thêm.
- Không để lẫn 2 tháng trong cùng thư mục; file tải nhầm thì xoá ngay, đừng để lại.

## Bước 3 — Upload và tính

Mở `https://so-van-hanh-pwa.vercel.app`, kéo cả thư mục file vào khu upload. Web tự nhận diện; dòng nào hiện ⚠ thì chọn tay loại file ở ô select của dòng đó.

Bấm **Tính toán** → **Lưu vào lịch sử**, nhãn kỳ đặt đúng dạng `01/09/2026 – 30/09/2026`.

File đã upload được đẩy lên Supabase Storage (bucket `monthly-files`, công khai đọc) nên phiên khác lấy lại được mà không cần chuyển file giữa 2 máy.

## Bước 4 — Đọc cảnh báo của sổ

Sau khi tính, đọc hết khối "⚠ Cần chủ shop xác nhận thêm". Ba cảnh báo phải xử lý chứ không được lướt qua:

- **"LỆCH KỲ — số lãi tháng này đang THẤP GIẢ TẠO"** → file tải sớm, xem lại Bước 1.
- **"Lãi đang CAO hơn thật khoảng X đồng"** → có mã chưa có giá vốn. Ghi lại danh sách mã để báo chủ shop bổ sung vào sheet GiaCong.
- **"THIẾU CỘT ..."** → sàn đã đổi tên cột, số liên quan đang bị tính bằng 0. Phải báo ngay và sửa `calc.js`, đừng lưu đè số sai.
- **"CHƯA KHỚP — các khoản đã biết vượt tổng"** (bảng phí sàn TikTok) → có khoản đang bị cộng 2 lần hoặc sàn đổi cột. Phải soi, đừng bỏ qua.

### Dọn cảnh báo đỏ — chốt 15/12/2026 (55 dòng → 15)

Chủ shop yêu cầu "giảm tối thiểu nhất có thể phần báo đỏ". Đã sửa engine + tính
lại cả 14 tháng đã lưu (doanh thu KHÔNG đổi tháng nào). Những gì đã thành quy tắc:

- **Cột ship TikTok đổi tên:** từ file T8/2026 trở đi, "TikTok Shop giảm phí vận
  chuyển cho khách hàng" → **"Chiết khấu phí vận chuyển của nền tảng"**. `calc.js`
  nhận cả 2 tên. Hậu quả hồi chưa vá: Tlove T8–T11 chỉ còn 0,04–0,10 (thật là
  0,57–0,63) vì thiếu hẳn phần sàn trợ ship.
- **Mã NGỪNG BÁN không cần giá vốn:** danh sách ở `cost-catalog.json` → `ngungBan`
  (25 mã gốc: DO01, HONG, DEN03/04, XANHTHAN, SCR-*, B02, B03, J01, V01, X01,
  QN02, PK03, QD08 — chủ shop chốt 15/12/2026 "không bán nữa, không nhập nữa").
  Sổ vẫn để giá vốn = thiếu nhưng không báo đỏ, chỉ ghi "N sp mã ngừng bán không
  tính giá vốn" ở dòng giá vốn. Mã MỚI thiếu giá vốn vẫn báo đỏ như cũ.
- **Mã combo Sapo đã xoá vẫn phải giữ:** Sapo dọn CBHH1-4, CBKRM, CBKT, CBLH,
  CBVX… tháng 10/2026 nhưng file đơn tháng cũ vẫn ghi mã đó. `build_sku_catalog.py`
  nay **giữ lại mã cũ** (đánh dấu `retired`) thay vì bỏ. Nếu lỡ bỏ: T1/2026 nhảy
  từ 238 lên 754 sp "thiếu giá vốn" và lãi gộp sai hẳn.
- **Mã sàn lệch mã Sapo** (alias trong `calc.js`): `DO03BANCAOCAP`→`DO03BANNANGCAP`,
  `SCR-XANH-X`→`SCR-XANH-XL`; combo Shopee viết tắt kiểu `CB-CL12CL11-ML` tự dò ra
  `CB-CL11CL12-M-L` (đảo cặp mã con + tách 2 size dính liền).
- Cảnh báo "trả hàng nhiều dòng Completed" đã bỏ (engine gộp đúng theo Order ID,
  chỉ còn log ở Console).

### 2 chỉ số thuế (chốt 15/12/2026)

Thẻ "Thuế qua sàn" dưới Điểm hoà vốn, **chỉ để biết, không trừ thêm vào lãi**
(thuế đã nằm ngoài phí sàn từ trước):

- **Thuế đã nộp** = Σ "Thuế GTGT" + "Thuế TNCN" sàn khấu trừ, lấy thẳng từ file
  tài chính TikTok + file Income Shopee, tách theo từng sàn.
- **Doanh thu tính thuế** = thuế đã nộp ÷ **1,5%** (GTGT 1% + TNCN 0,5% — chủ shop
  chốt tỷ lệ này 15/12/2026). Đo thật trên file: 1,48–1,60% nên khớp.
  Số này theo **kỳ sàn quyết toán** nên lệch nhẹ doanh thu hàng của sổ (T10/2026
  +6,4%) — lệch đó là bình thường, không phải lỗi.
- **Hiện ở đâu (chốt 17/12/2026):** chủ shop không thấy thẻ dưới Điểm hoà vốn ("số
  liệu doanh thu tính thuế và số thuế ước tính đâu?") → thêm **2 tile to ở zone 1
  Tổng quan**: "Doanh thu tính thuế" và "Thuế ước tính (1,5%)" (`app.js` →
  `z1ThueHtml`). Thẻ chi tiết dưới Lãi lỗ vẫn giữ. Tháng **chưa có file tài chính**
  thì tile ghi rõ "tạm = doanh thu hàng × 1,5%" để chủ shop biết là số tạm.

**TRƯỚC KHI SỬA BẤT KỲ CÔNG THỨC PHÍ SÀN NÀO**, đọc
[references/bay-phi-san.md](references/bay-phi-san.md). Trong đó có 8 bẫy đã làm
sai số tiền thật (cộng trùng 39,29tr, lấy trị tuyệt đối làm hoàn phí thành phải
trả, Shopee đổi tên cột 3 lần, thứ tự cột TikTok khác nhau giữa các tháng...) và
**quy tắc số 1: tỷ lệ phí phải lấy mẫu số nằm trong cùng file với tử số** — chia
phí sàn cho doanh thu của sổ là sai, đã khiến kết luận sai 2 lần.

## Bước 5 — Điền chi phí vận hành

Ở zone "💰 Lãi lỗ", form "Chi phí vận hành tháng":

- **Lương nhân viên kho** và **lương nhân viên live**: bấm nút ⟳, web tự lấy.
- **Quảng cáo Shopee**: có file "Dịch vụ Hiển thị" thì web tự điền; không thì gõ tay từ ví quảng cáo.
  (Quảng cáo TikTok không cần gõ — sổ tự lấy từ 3 file GMV Max, xem khối "📣 Quảng cáo 2 sàn".)
- **Vật tư đóng gói** và **chi phí khác**: hỏi chủ shop.

Bấm "Lưu chi phí vào tháng này".

## Bước 6 — Đối chiếu chéo

Trước khi báo cáo, so 2 con số của sổ với số hiển thị trên chính seller center:

- TikTok: Tài chính → Thu nhập → lọc kỳ → ô **"Đã quyết toán"** phải khớp "Thực nhận TikTok" trong sổ.
- Shopee: Tài chính → Số dư tài khoản → **Doanh thu đơn hàng** phải khớp "Thực nhận Shopee" (trước điều chỉnh).

Lệch quá 1% thì **dừng lại, báo chủ shop**, đừng tự kết luận.

## Bước 7 — Báo cáo Telegram

Gửi qua bot (xem [reference_telegram_bot](../daily-warehouse-report/references/reference_telegram_bot.md)), gồm: kỳ vừa chốt; doanh thu hàng và thực nhận 2 sàn; lãi ròng và biên; số đơn và tỷ lệ huỷ/hoàn; các cảnh báo còn treo; và việc cần chủ shop làm (mã thiếu giá vốn, chi phí chưa điền).

## Không được làm

Không nhập mật khẩu hay tạo tài khoản ở bất kỳ đâu. Không sửa/xoá số liệu tháng đã lưu mà chưa hỏi chủ shop — thêm tháng mới thì cứ làm. Không tự kết luận "sàn tăng phí" khi thấy tỷ lệ phí sàn tăng: kiểm tỷ lệ đơn chưa hoàn thành trước, vì lệch kỳ gây ra đúng hiện tượng đó (tháng 8/2026 đã dính).
