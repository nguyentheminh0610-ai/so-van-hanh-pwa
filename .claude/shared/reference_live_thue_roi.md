# Hiệu quả thuê nhân viên live — tab "Live" trong Sổ Vận Hành (chốt 29/12/2026, bố cục mới 30/12/2026)

## Chốt 30/12/2026 (thay cho bố cục "chọn từng tháng" của bản 29/12)
Chủ shop xem bản đầu rồi yêu cầu sửa:
- **Sàn làm gốc, sheet chỉ để xác minh.** Tiền thuê = giờ live SÀN × 100k + 1% × GMV SÀN. Số bạn
  ấy khai chỉ hiện ở dòng nhỏ "Xác minh" dưới mỗi tháng: khai thừa/thiếu bao nhiêu giờ, GMV, tiền.
- Giờ sàn lấy từ **file "Danh sách LIVE"** (chủ shop chọn, 30/12). Tháng chưa có file → tạm dùng giờ
  khai, đánh dấu "tạm theo khai"; GMV tháng chưa chốt tạm theo khai tương tự.
- **Mọi buổi LIVE trên sometime.official từ T10/2026 đều do bạn ấy live** (chủ shop xác nhận) →
  không cần tách người live.
- Trên cùng: **số tổng toàn thời gian thuê** (từ T10/2026 tới tháng hiện tại, `LV_BAT_DAU`):
  ROI tổng = ROI đã gồm QC, 2 số nhỏ chưa QC / đã QC; GMV tổng (nhỏ: giờ live, GMV/giờ); chi phí
  tổng (nhỏ: tiền thuê, tiền QC). Tổng nhiều tháng = Σ lãi ÷ Σ chi phí.
- Dưới: bảng chi tiết từng tháng (+ dòng xác minh + nút "Xem từng ngày"), rồi 6 biểu đồ cột
  **theo tháng** (GMV, giờ, GMV/giờ, chi phí, ROI chưa QC, ROI đã QC). Chủ shop chọn theo tháng
  thay vì tuần "cho chắc" (QC chỉ có tổng tháng).
- 1% hoa hồng hiện nay tính trên GMV bạn ấy chụp lúc kết thúc live = GMV phòng live, khớp với đơn
  kênh LIVE trong file đơn hàng (chủ shop giải thích 30/12).
- Ô "QC GMV Max LIVE (chưa VAT)" ở Tham số chỉ áp cho THÁNG HIỆN TẠI; các tháng cũ lấy file.
- **Số tổng phải cùng kỳ** (chủ shop nhắc 30/12: "GMV lấy đến thời gian nào, tiền thuê đến thời
  gian nào, 2 cái phải khớp kỳ chứ"). Mỗi ô ghi rõ kỳ. ROI chưa QC + GMV + tiền thuê tính tới ngày
  có số mới nhất (sheet ghi tới đâu / file sàn phủ tới đâu). **ROI đã gồm QC chỉ tính trên các
  tháng đã có tiền QC** (tháng chưa có QC bị loại khỏi cả tử lẫn mẫu) — trước đó cộng GMV 3 tháng
  với QC 2 tháng nên ROI tổng sai. Lúc 30/12: ROI đã QC kỳ 01/10→30/11 = 0,56×; chưa QC kỳ
  01/10→28/12 = 5,0×.


**Lý do có tab này:** chủ shop hỏi 29/12/2026 "không biết hiệu quả của việc thuê
livestream ra sao, đang thuê 100k/giờ + 1% doanh thu phiên live, cần nhìn chỉ số ROI của
bạn đó", và bổ sung ngay sau: **"phần đó là do bạn đó ghi, tìm cách xác minh đúng trên sàn
số giờ bạn đó live"**. Code: `live.js` (tab), `tools/sync_daily.py` → `doc_luong_live()`.

## Cách trả lương đang áp (từ T10/2026)
- 100.000đ / ca 1 giờ, ca lẻ 30' = nửa ca; + 1% tổng GMV (Shopee + TikTok) của các phiên.
- Bạn live **tự điền** Google Sheet lương live (đã mở công khai 21/10/2026, ID
  `1WWdKB3_LNFBR4V_emevCKAOYXunH25d11o9jkRmJSTI`, mỗi tháng 1 tab gid 500001…500006):
  cột Ngày · Thứ · Ca 1 Tiếng · Lẻ 30' · Shopee · Tiktok · Ghi chú; cuối tab là khối
  "BẢNG TÍNH LƯƠNG". Sheet đếm ca bằng **số ô không rỗng** (ô gõ nhầm "21H" vẫn = 1 ca).
- `tools/sync_daily.py` (Mac chạy mỗi sáng qua launchd ở `~/sovanhanh-sync`) ghi
  `payroll-live.json`: `byMonth` (tổng lương, dùng cho ô "Lương nhân viên live" ở Lãi lỗ)
  + từ 29/12/2026 thêm `chiTiet[tháng]` = đơn giá ca, % hoa hồng, tổng sheet, **từng ngày**.
  Chạy nhanh không cần Sapo: `python3 tools/sync_daily.py --chi-luong-live`.

## 3 nguồn số tab Live ghép lại
| Nguồn | Cho biết | Giới hạn |
|---|---|---|
| `payroll-live.json` (sheet bạn live khai) | ca, GMV, ghi chú từng ngày | tự khai, không kiểm được giờ |
| File "Tất cả đơn hàng" TikTok của tháng (Storage, có khi chốt tháng) | **GMV sàn ghi** từng ngày + **khung giờ có đơn LIVE** (đơn đầu → đơn cuối, tách phiên khi cách > 60') | khung giờ là **cận dưới** của giờ live; chỉ có sau khi chốt tháng — tháng đang dở thì kéo file xuất tay vào tab |
| File "Danh sách LIVE" của shop (Seller Center → Dữ liệu → LIVE → xuất) | **thời lượng thật** từng buổi, GMV, đơn, người xem | **CHƯA chốt cách tải tự động** — kéo tay vào tab; sổ nhận cột theo từ khoá và lưu `monthly-files/live-shop/<YYYY-MM>.json` |

Đơn LIVE của shop = `Order Channel` chứa LIVE + `Creator Handle` ∈ `TIKTOK_SHOP_HANDLES`
(`sometime.official`), đã thanh toán hoặc COD, Order Amount > 0 — y hệt `computeKenhTikTok`
(calc.js) nên tổng tháng khớp 100% ô "LIVE của shop" ở Dashboard (T11/2026: 443 đơn /
80.958.967đ). Shopee không có cột kênh → chỉ có số khai.

## Công thức
```
GMV tính        = GMV LIVE TikTok sàn ghi (không có thì số khai) + Shopee khai
Doanh thu thực  = GMV tính × tỷ lệ hoàn thành TikTok của tháng (doanh thu ÷ GMV đặt)
Lãi gộp ước     = Doanh thu thực × biên gộp TikTok ((DT − giá vốn − phí sàn) ÷ DT)
Tiền thuê       = 100k × ca KHAI + 1% × GMV KHAI          (đúng cách sheet đang trả)
Lãi sau thuê    = Lãi gộp ước − Tiền thuê
ROI bạn live    = Lãi sau thuê ÷ Tiền thuê                 (CẬN TRÊN — gán hết GMV live cho bạn ấy)
GMV hoà vốn/giờ = 100k ÷ (tỷ lệ HT × biên − 1%)            (≈ 300k/giờ với biên 35%, HT 92%)
QC LIVE         = "Chi phí ròng" file Live campaign data × (1 + VAT 10%)   (quy ước tiền QC của sổ)
ROI đã gồm QC   = (Lãi gộp ước − Tiền thuê − QC LIVE) ÷ (Tiền thuê + QC LIVE)
GMV hoà vốn/giờ gồm QC = 100k ÷ (tỷ lệ HT × biên − 1% − QC LIVE ÷ GMV LIVE)
```
**Chủ shop chốt 29/12/2026 (bổ sung ngay sau bản đầu): "cộng cả tiền quảng cáo, 2 chỉ số:
chưa bao gồm QC và đã bao gồm QC".** Tab hiện song song 2 ROI ở KPI, ở từng ngày và ở bảng
tháng. Nguồn tiền QC LIVE theo thứ tự: file `live-shop/<tháng>.ads.json` trên Storage (do kéo
file "Live campaign data" vào tab) → `data.tiktok.ads.live.chiPhiRong` của tháng đã chốt → số
gõ tay ở Tham số (ô "QC GMV Max LIVE tháng (chưa VAT)"). File QC chỉ có TỔNG theo kỳ, không có
theo ngày → tiền QC từng ngày là **phân bổ theo GMV LIVE TikTok của ngày** (ghi chú * dưới bảng).
Tháng đang dở: Seller Center → Quảng cáo → GMV Max → "LIVE GMV Max" → kỳ 1 → hôm nay → Xuất →
kéo file vào tab (tên file có "YYYY-MM-DD - YYYY-MM-DD" nên sổ tự biết tháng). ads.tiktok.com
trả 403 cho Chrome robot (17/12/2026) nên chưa tự tải được, vẫn phải xuất tay.
Biên gộp + tỷ lệ HT lấy từ bản ghi tháng đã lưu; tháng chưa chốt mượn tháng gần nhất và
ghi rõ trên màn hình. 4 tham số sửa tay được để thử kịch bản (localStorage `svh_live_v1`).

## Cờ đối chiếu từng ngày
- ⚠️ khai có ca nhưng sàn không có đơn LIVE nào của shop (file đã phủ ngày đó).
- ⚠️ GMV khai CAO hơn sàn > 20% và > 300k (khai thấp hơn chỉ ℹ️).
- 🔴 **chỉ khi có file Danh sách LIVE:** giờ sàn < ca khai − 15'. Live nhiều hơn khai → ℹ️.
- ℹ️ không có file LIVE mà đơn rải quá ca khai + 1 giờ → "có thể người khác live thêm".
- ℹ️ sàn có đơn LIVE nhưng không khai ca (chủ shop tự live).

## Số thực tế lúc làm (29/12/2026)
- GMV khai khớp sàn: T10 khai 29,76tr / sàn 29,50tr; T11 khai 77,96tr / sàn 80,96tr.
  Ngày lệch đáng kể duy nhất: 24/11 khai 1,5tr, sàn 816k.
- Nhiều ngày khai **1 ca** nhưng ghi chú "live 3 tiếng" và đơn LIVE rải 3–3,6 giờ (9–11/11,
  20/11): hoặc bạn ấy live quá ca mà không khai thêm, hoặc chủ shop live thêm — **chưa biết,
  phải có file Danh sách LIVE mới kết luận**. Không được coi đây là gian lận.
- Bố cục mới 30/12 (giờ tạm theo khai vì chưa có file Danh sách LIVE): tổng 3 tháng GMV 142,2tr,
  61,5 giờ, thuê 7,57tr, QC 17,19tr (T12 chưa có) → ROI chưa QC 5,0×, ROI tổng (đã QC) 0,85×.
  Theo tháng: T10 1,9× / −0,05×; T11 8,6× / 0,99×; T12 4,7× / chưa có QC.
- (bản 29/12) ROI chưa gồm QC: T10 ≈ 2,4×, T11 ≈ 8,7×, T12 (tới 28/12) ≈ 4,7× theo biên T11.
- Đã gồm QC LIVE (chi phí ròng × 1,1): T10 QC 6,4tr → ROI ≈ 0,1×; T11 QC 10,8tr (13,4% GMV LIVE)
  → ROI ≈ 1,0×, lãi còn 13,5tr; GMV hoà vốn/giờ tăng từ ~314k lên ~542k. GMV Max LIVE T11 tự
  nhận 86,9tr doanh thu > cả GMV LIVE thật 81,0tr → không dùng ROI của TikTok.

## Việc còn mở
1. **Chốt cách tải file "Danh sách LIVE" của shop** (trang nào trong Seller Center, cột tên
   gì) rồi thêm vào `tools/registry_tai_file.json` để PC tự tải hằng tháng như các file khác.
   Khi có cột thật, kiểm `lvDocFileLive()` nhận đúng; nhận sai thì sửa các regex `RE_*`.
2. Nếu chủ shop muốn tự động hơn: PC chạy script đọc trang LIVE analytics hằng ngày và ghi
   thẳng `live-shop/<tháng>.json` (cùng cấu trúc `{ sessions: [{key, d, phut, gio, gmv, don, xem}] }`).
