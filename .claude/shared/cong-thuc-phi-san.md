# Công thức phí sàn TikTok Shop + Shopee (đo trên đơn thật)

**Đo ngày 23/12/2026** bởi Claude theo yêu cầu chủ shop ("các loại phí sàn trong
file Chi phí & Lợi nhuận theo SKU đã đúng chưa, xây dựng công thức chuẩn").
**Trạng thái: số đo thật, CHƯA được chủ shop chốt áp vào Google Sheet.**

Nguồn đo:
- File tài chính tháng 11/2026 của 2 sàn (4.720 đơn TikTok + 761 đơn Shopee
  không hoàn/huỷ).
- Đơn tháng 12/2026 xem trực tiếp trên Seller Center: TikTok đơn tạo 18/12 quyết
  toán 22/12; Shopee 3 đơn đặt 20–21/12.
- Kết quả chạy thử công thức dưới đây trên toàn bộ đơn tháng 11: Shopee khớp
  761/761 đơn (lệch ≤ 5đ/đơn); TikTok khớp 4.587/4.720 đơn (97,2%), tổng lệch 0,04%.

Trước khi sửa công thức phí trong `calc.js` vẫn phải đọc
[bay-phi-san.md](../skills/thang-moi/references/bay-phi-san.md).

## Ký hiệu

- `P` = giá bán 1 sản phẩm sau khi shop tự giảm giá (giá khách thấy trên sàn).
- `V` = phần mã giảm giá **do shop chịu** trên đơn (voucher shop, mã đồng tài trợ).
- `N = P − V` = **cơ sở tính phí** của cả 2 sàn. Trợ giá của sàn KHÔNG làm giảm N.
- `Sk` = phí ship khách tự trả (thường 0).

## TikTok Shop

| Khoản | Công thức | Ghi chú |
|---|---|---|
| Hoa hồng nền tảng | `h × N` | h = **15%** ngành "Quần" (gần hết sản phẩm); **14%** ngành Bộ ngủ, Quần nam, Dép lê. Trước 07/2026 là 13,5%. |
| Phí giao dịch | `g × (khách thanh toán + trợ giá của sàn)` ≈ `g × (N + Sk)` | g chuẩn **6%**. Shop đang được dòng "Phí giao dịch GMV Max tiết kiệm được" nên thực trả **5,3%** (đơn 18/12/2026). Mức thực tế từng đoạn: 5,0% (tới 20/10) → 5,5% → 5,3% (1–10/11) → 5,5% (11–19/11) → 6,0% (20–30/11) → 5,3% (12/2026). Mức giảm đi theo tỷ lệ chi quảng cáo 30 ngày của shop — xem bảng bậc ở mục "Tài liệu chính thức của TikTok Shop". |
| Phí xử lý đơn hàng | **3.000đ/đơn** | Theo đơn, không theo sản phẩm. T11/2026: 1,12 sp/đơn. |
| Thuế sàn khấu trừ | `1,5% × N` | GTGT 1% + TNCN 0,5%. |
| Hoa hồng liên kết (KOC) | `a × N`, chỉ đơn có KOC | a thường 9% (có 10%). Từ 12/2026 sàn tạm giữ "Tiền cọc hoa hồng liên kết" 10% rồi hoàn phần chênh ở một giao dịch riêng. |
| Hoa hồng liên kết Quảng cáo cửa hàng | `3% × N`, chỉ đơn dính | ~11% số đơn T11. |
| SFR, Voucher Xtra | 0 | Shop không đăng ký (xác nhận lại trên file T11: cả 2 cột = 0). |

Bình quân toàn bộ đơn T11/2026 (dùng khi tính giá theo SKU): hoa hồng liên kết
6,46% N + QC liên kết 0,33% N; 85% số đơn có ít nhất một trong hai khoản.

Đơn hoàn/huỷ/giao thất bại: sàn trả lại phí, shop còn chịu chủ yếu phí ship —
T11/2026 tổng âm 10,1tr = **1,14%** doanh thu đơn thành công.

## Shopee

| Khoản | Công thức | Ghi chú |
|---|---|---|
| Phí cố định | `c × N` | c = **16,5%**; **15,5%** với 3 mã sản phẩm caro (26358231763, 26591111472, 57653535526). Không có trần (đơn 4,76tr vẫn 16,5%). |
| Phí xử lý giao dịch | `6% × (N + Sk)` | Đúng 6,00% ở 761/761 đơn, mọi phương thức thanh toán. |
| Phí dịch vụ (hạ tầng) | **3.000đ/đơn** | T11/2026: 1,40 sp/đơn. |
| Thuế | `1,5% × N` | GTGT 1% + TNCN 0,5%. |
| Hoa hồng tiếp thị liên kết | chỉ đơn qua link | 27% số đơn; bình quân **1,36% N** trên toàn bộ đơn (đơn có: ~4,7%). |
| Mã ưu đãi đồng tài trợ do người bán chịu | chính là `V` | 58% số đơn, 3–10% giá; bình quân **4,25% giá** trên toàn bộ đơn. |
| PiShip, Voucher Xtra | 0 | Đã huỷ từ 29/08/2026. |

Đơn hoàn/giao thất bại: phí ship trả hàng T11/2026 = **0,62%** doanh thu đơn thành công.

### Mã giảm giá của sàn: shop chịu 40% (chủ shop nêu 24/12/2026, đã đo lại)

Chủ shop nhắc 24/12/2026: "1 số đơn ở Shopee nếu khách có mã giảm thì shop phải
chịu 40%". Đo trên 426 đơn T11/2026 có mã đồng tài trợ (ghép file Income với
file Order, cột "Mã giảm giá của Shop" + "Mã giảm giá của Shopee"):

- **336 đơn: shop chịu đúng 40%** giá trị mã, Shopee chịu 60% (mã SVIP…, …SWALL…,
  VIDEO-…, LIVE-…, RWSP…, IMS…, SHPSPL…).
- **70 đơn: shop chịu 30%** (mã OPCBOMSW…, DYNAMICPDP… và các mã ký tự ngẫu nhiên).
- 20 đơn còn lại 11–38%: đơn lớn chạm trần tiền của từng mã (vd shop chỉ chịu
  tối đa 50.000đ).
- **Trần chính thức: 50.000đ/sản phẩm** (xem mục "Tài liệu chính thức của Shopee"
  bên dưới). Trên đơn T11 phần shop chịu chưa bao giờ vượt 10% giá bán, nhưng đó
  chỉ là vì mã lớn nhất gặp phải là 25% (40% × 25% = 10%), không phải quy định.
- Mã trung bình 18% giá bán → shop chịu trung bình 6,5% giá trên đơn có mã; 66%
  doanh thu T11 có mã → bình quân 4,29% giá trên toàn bộ đơn.
- Còn 159 đơn chỉ có mã do Shopee chịu hết (shop 0đ).

Phần shop chịu làm giảm `N`, nên các phí % cũng giảm theo. Ví dụ đơn 169.000đ,
mã 33.800đ: shop chịu 13.520 → N = 155.480 → tiền về 115.165 (đơn không mã: 125.440).

### Khoản bật/tắt (đo trên tháng còn dùng, để làm công tắc trong máy tính lãi lỗ)

| Khoản | Mức đo được | Nguồn |
|---|---|---|
| Shopee Voucher Xtra | **5,5% × N** mỗi đơn | T6, T7, T8/2026: 481/481 đơn (1 đơn 7,3%) |
| Shopee PiShip | **2.700đ/đơn** | T6–T8/2026: mọi đơn; tắt từ đơn đặt 30/08/2026 |
| TikTok SFR, Voucher Xtra | chưa từng phát sinh | File T3, T6, T8, T10, T11/2026 không có dòng nào → không có số thật của shop, muốn bật phải tự nhập mức sàn công bố |
| TikTok giảm phí giao dịch GMV Max | 6% → 5,3% (đơn 18/12/2026) | Xem bảng TikTok ở trên |

### Tài liệu chính thức của Shopee (đọc 24/12/2026 trên banhang.shopee.vn/edu)

Chủ shop yêu cầu "check lại thêm trên tài liệu của Shopee". Kết quả: mọi mức đo
trên đơn thật đều trùng số Shopee công bố.

| Khoản | Shopee công bố (người bán không thuộc Mall) | Bài |
|---|---|---|
| Phí cố định thời trang | 13,5%–16,5% từ 23/05/2026 (trước đó 12,5%–13,5%), tính trên giá trị mỗi sản phẩm | article/27540, 2139 |
| Phí xử lý giao dịch | 6% mọi phương thức thanh toán. Công thức: (giá sản phẩm trước Shopee trợ giá + phí ship người mua trả − khuyến mãi người bán đã áp dụng − khuyến mãi ngân hàng) × mức phí | article/2150 |
| Phí hạ tầng | 3.000đ/đơn | article/29056 |
| PiShip | 2.700đ/đơn từ 23/05/2026 (trước 1.620đ) | article/27540 |
| Voucher Xtra | 5,5% giá trị mỗi sản phẩm, tối đa 50.000đ/sản phẩm, từ 23/05/2026 (trước 4%) | article/27540 |
| Mã đồng tài trợ | Người bán **40%**, Shopee 60% từ 23/05/2026 (trước 30/70). Người bán chịu = 40% × giá trị mã, **tối đa 50.000đ/sản phẩm** | article/26053 |

Chi tiết chính sách đồng tài trợ (article/26053):
- Áp dụng **mặc định**, không cần đăng ký, không có nút tắt.
- Chỉ tính với mã do Shopee phát hành. KHÔNG tính: mã hoàn xu, mã quà tặng, mã
  miễn phí vận chuyển, mã hợp tác với đối tác (ngân hàng…), mã của người bán →
  giải thích 159 đơn T11 có mã Shopee mà shop chịu 0đ.
- Đơn hoàn tiền toàn bộ: shop không phải chịu. Hoàn một phần: chịu theo tỷ lệ
  tiền giữ lại.
- Mức 30% đo được ở 70 đơn T11 **không có trong tài liệu** (30% là mức cũ trước
  23/05/2026; tài liệu chỉ ghi "một số chương trình có thể áp dụng khác"). Khi
  tính cứ lấy 40%, đơn 30% thì shop lợi hơn dự tính.

**⚠️ Từ 01/01/2027 phí Shopee tăng** vì thuế GTGT trên phí về lại 10% (bài
article/29056, đăng 23/12/2026). Áp cho đơn **hoàn thành** từ 01/01/2027, kể cả
đơn đặt trước đó:

| Khoản | Tới 31/12/2026 | Từ 01/01/2027 |
|---|---|---|
| Phí xử lý giao dịch | 6% | **6,11%** |
| Phí hạ tầng | 3.000đ/đơn | **3.056đ/đơn** |
| PiShip | 2.700đ/đơn | 2.750đ/đơn |
| Voucher Xtra | 5,5% | 5,6% (trần vẫn 50.000đ/sp) |
| Phí cố định | 16,5% / 15,5% | **16,81% / 15,79%** — đã mở PDF "Shopee non-Mall - Phí Cố Định - 01.01.2027" ngày 29/12/2026 (chủ shop cho phép), xem bảng ngành ngay dưới |

Ngành hàng của shop trong PDF Shopee 01/01/2027 (1.438 dòng, cột "đã bao gồm thuế
GTGT 10%"):

| Ngành cấp 1 › cấp 2 | Từ 01/01/2027 | Tới 31/12/2026 |
|---|---|---|
| Thời Trang Nữ › Đồ ngủ (Pyjama, Váy ngủ, Khác), Quần (Quần dài, Khác), Quần đùi, Sets | **16,81%** | 16,5% |
| Thời Trang Nam › Đồ ngủ, Quần dài, Sets | **15,79%** | 15,5% |
| Thời Trang Nam › Quần đùi | 16,81% | 16,5% |
| Giày Dép Nữ › Dép đi trong nhà | 16,81% | 16,5% |
| Giày Dép Nam › Dép đi trong nhà | 15,79% | 15,5% |

3 mã caro đang 15,5% khớp với nhóm Thời Trang Nam (Đồ ngủ / Quần dài). Cùng một
loại hàng, đăng ngành Nam rẻ hơn ngành Nữ 1 điểm phần trăm — chỉ là số liệu, đăng
ngành nào phải đúng sản phẩm theo quy định sàn, chủ shop quyết.

Mã đồng tài trợ 40% không phải phí dịch vụ nên không đổi theo thuế. TikTok
không đổi theo đợt này — xem mục ngay dưới.

### Tài liệu chính thức của TikTok Shop (đọc 24/12/2026 trên seller-vn.tiktok.com/university)

Chủ shop yêu cầu kiểm 24/12/2026 sau khi thấy Shopee tăng phí từ 01/01/2027.
**Kết quả: TikTok chưa có thông báo đổi phí nào cho 2027**, và lý do khiến
Shopee tăng (thuế GTGT trên phí 8% → 10%) không áp dụng cho TikTok: phí TikTok
**đã gồm GTGT 10% + TNDN 5% từ 01/07/2025** (TikTok Pte. Ltd. là nhà cung cấp
nước ngoài, Luật 48/2024/QH15). Tìm "2027" trên Học viện chỉ ra bài lịch xử lý
đơn Tết Dương lịch. Chưa kiểm hộp thông báo trong Seller Center.

| Khoản | TikTok công bố | Bài (knowledge_id), ngày cập nhật | Đo trên đơn thật |
|---|---|---|---|
| Phí giao dịch | **6%** từ 09/05/2026; = (khách thanh toán + chiết khấu nền tảng − hoàn tiền) × 6%, có tính cả phí ship khách trả | 753295858337537, 13/10/2026 | khớp |
| Phí xử lý đơn hàng | **3.000đ/đơn** giao thành công (đã gồm thuế), từ 27/10/2025 | 8858869405370113, 04/08/2026 | khớp |
| Hoa hồng nền tảng | = (giá gốc − chiết khấu của shop) × phí suất theo ngành cấp 3. Mặc định shop thường **14%**, Mall 16% (từ 03/08/2026). Bảng ngành nằm trong PDF "Phí suất từ ngày 20 tháng 10 năm 2026" — đã mở 29/12/2026, xem bảng ngành ngay dưới | 3396736626312961, 30/09/2026 | 14% (Bộ ngủ, Quần nam, Dép) và 15% (ngành Quần) — **khớp PDF** |
| Thuế trên phí | GTGT 10% + TNDN 5%, đã nằm trong phí | 6837804173133569, 30/09/2026 | — |

Ngành hàng của shop trong PDF TikTok (20 trang; cột "Nhà bán hàng tiêu chuẩn" vẫn
là mức từ 03/07/2026, đợt 20/10/2026 chỉ đổi cột Mall):

| Ngành (nhóm Thời trang) | Shop thường | Mall |
|---|---|---|
| Trang phục nữ › Quần nữ › Quần dài, Quần short | **15%** | 17,1% |
| Trang phục nữ › Đồ ngủ & đồ mặc nhà cho nữ › Bộ ngủ, Váy ngủ | **15%** | 17,1% |
| Trang phục nam › Quần nam › Quần dài | **14%** | 16,1% |
| Trang phục nam › Quần nam › Quần short | 15% | 17,1% |
| Trang phục nam › Đồ ngủ & đồ mặc nhà cho nam › Bộ ngủ, Áo ngủ | **14%** | 16,1% |
| Giày nữ › Dép lê | 15% | 17,1% |
| Giày nam › Dép lê | **14%** | 16% |

Vậy các mã đang chịu 14% (Bộ ngủ, Quần nam, Dép lê) là hàng đăng ở ngành Nam; mã
15% là ngành Quần nữ. Giống Shopee: ngành Nam thấp hơn ngành Nữ 1 điểm phần trăm.

**Giảm phí giao dịch theo tỷ lệ chi quảng cáo (từ 21/10/2026)** — đây chính là
dòng "Phí giao dịch GMV Max tiết kiệm được". Mức giảm tính theo tỷ lệ chi quảng
cáo 30 ngày gần nhất của cả shop, cập nhật 7h sáng mỗi ngày, không cộng dồn:

| Tỷ lệ chi quảng cáo 30 ngày | Giảm | Phí giao dịch thực trả |
|---|---|---|
| dưới 4% | 0 | 6,0% |
| 4% – dưới 7% | 0,5% | 5,5% |
| 7% – dưới 10% | 0,7% | 5,3% |
| 10% – dưới 15% | 1,0% | 5,0% |
| 15% – dưới 20% | 1,2% | 4,8% |
| từ 20% | 1,5% | 4,5% |

Bảng này giải thích đúng các mức đo được ở bảng TikTok phía trên (5,5% → 5,3% →
5,5% → 6,0% → 5,3%): mức giảm lên xuống theo chi quảng cáo của shop, không phải
TikTok đổi phí. Trong máy tính lãi lỗ: cho nhập tỷ lệ chi quảng cáo rồi tự ra
mức giảm, thay vì gõ tay 5,3%. Sàn có quyền dừng/đổi chương trình bất cứ lúc nào.

## Máy tính lãi lỗ — tab "Tính lãi lỗ" trong Sổ Vận Hành (xây 29/12/2026)

Chủ shop yêu cầu 24/12/2026, duyệt xây 29/12/2026 kèm điều kiện: "phải xây theo
hướng linh hoạt, để sau này chính sách sàn thay đổi a có thể sửa ngay trên đó,
tham khảo thêm link gg sheet của a trước khi xây".

**Nằm ở đâu:** file `lailo.js` (tab "Tính lãi lỗ", nạp trong `index.html`, gắn
tab trong `init.js`).

**Linh hoạt thế nào (đừng phá khi sửa code):**
- Không mức phí nào nằm cứng trong công thức. Mỗi khoản là 1 dòng trong
  `LL_MAC_DINH` (kiểu % / đ mỗi đơn / đ mỗi sản phẩm, bật-tắt, tỷ lệ đơn có khoản
  đó, trần). Trên màn hình mục "Biểu phí và giả định" chủ shop sửa được mọi số,
  bật/tắt (PiShip, SFR, Voucher Xtra có nút ngay đầu trang), thêm khoản mới,
  thêm ngành mới, đưa về mức gốc.
- Số chủ shop sửa tay lưu ở `localStorage` khoá `svh_lailo_v1` — **theo từng
  máy/trình duyệt**, chưa đồng bộ giữa PC, Mac, điện thoại (muốn đồng bộ phải tạo
  thêm bảng Supabase, chưa làm, chưa hỏi chủ shop).
- Mức đổi theo ngày đã biết khai ở `lich` của từng dòng (Shopee 01/01/2027); ô
  "Tính theo biểu phí ngày" cho xem trước. Dòng nào chủ shop đã sửa tay thì số
  sửa tay thắng lịch (màn hình ghi rõ "Anh đã sửa tay — mức gốc ...").
- Khi sàn đổi phí: chủ shop sửa ngay trên màn hình là đủ; nếu nhờ Claude thì sửa
  `LL_MAC_DINH` (thêm 1 mục `lich` có ngày hiệu lực, đừng ghi đè mức cũ) + cập
  nhật file này.
- Giá vốn, giá bán đọc thẳng Google Sheet của shop (sheet TikTok + Shopee, cột
  A:C, qua đường xuất CSV công khai) mỗi lần mở tab; lỗi thì dùng bản chụp
  29/12/2026 trong code. Bố cục bám theo Sheet: giá vốn, giá bán, từng khoản
  phí, lợi nhuận, giá hoà vốn, ô bật/tắt gói ship và Voucher Xtra. Sheet vẫn là
  nơi nhập giá vốn; **công thức phí trong Sheet chưa sửa** (TikTok vẫn ghi 13,5%).
- Sản phẩm mới: nút "Thêm sản phẩm mới" → gõ tên, giá nhập, giá bán.

**Mặc định Claude tự chọn, chủ shop chưa chốt (sửa được trên màn hình):**
- Quảng cáo = thực tế T11/2026 trong Sổ Vận Hành: TikTok 4,9%, Shopee 5,5% doanh
  thu (Sheet cũ để 15%; các tháng 7–10/2026 thực tế 6–12% TikTok, 15–19% Shopee).
  Tab tự hiện số thực tế tháng mới nhất cạnh dòng Quảng cáo, có nút "dùng số này".
- Dự phòng hoàn huỷ 2%, đóng gói 1.500đ/sp (theo Sheet).
- Phí giao dịch TikTok 5,3% (bậc chi quảng cáo 7–10%); có ô chọn bậc.
- Ngành mặc định = Nữ cho mọi mã, riêng dép lê trên TikTok = Nam. Quần caro
  đang nằm ở 2 bài đăng khác ngành: TikTok 5/22 đơn T11 chịu mức Nam; Shopee bài
  26358231763 mức Nam (≈ nửa doanh thu caro), bài 1368627997 mức Nữ.

**Kiểm chứng bản JavaScript (29/12/2026)** trên đơn thật T11/2026, cho biết phí
ship khách trả và hoa hồng liên kết của từng đơn: TikTok 3.374/3.588 đơn khớp
±10đ (14 đơn lệch trên 1%, tổng lệch −0,03%); Shopee 639/728 đơn khớp ±10đ
(72 đơn lệch trên 1% vì thực tế shop chịu ít hơn 40% mã, tổng lệch −0,54%) —
trùng kết quả bản thử Python. Số bình quân theo mã hàng thì chưa chạy lại bằng JS.

Cách tính 1 sản phẩm đã chạy thử trên đơn thật T11/2026:

```
P  = giá bán (sau giảm giá của shop)
V  = mã shop chịu; Shopee: min(40% × mã của sàn, 50.000đ mỗi sản phẩm)
N  = P − V
phí % = (phí sàn + phí giao dịch + thuế 1,5% + Voucher Xtra nếu bật
         + tỷ lệ đơn có KOC × mức KOC + tỷ lệ đơn có QC liên kết × 3%) × N
phí theo đơn = (3.000 + PiShip nếu bật + SFR nếu bật) ÷ số sp mỗi đơn
tiền về = N − phí % − phí theo đơn
lãi = tiền về − giá vốn − đóng gói − quảng cáo − dự phòng hoàn
```

3 kịch bản: đơn đẹp nhất (không KOC, không mã), bình quân (nhân theo tỷ lệ đơn),
đơn xấu nhất (có KOC; Shopee thêm mã lớn nhất từng gặp 25% → shop chịu 10% giá).
Phí theo đơn chia cho số sp mỗi đơn ở kịch bản bình quân; đơn đẹp và đơn xấu tính 1 sp/đơn.

Tham số bình quân đo T11/2026:
- TikTok: 74,8% doanh thu có KOC, mức 8,94%; 11,2% có QC liên kết 3%; 1,115 sp/đơn.
- Shopee: 28,8% doanh thu có affiliate, mức 4,70%; 66,3% có mã, mã 18,0% giá,
  shop chịu bình quân 35,8% của mã; 1,419 sp/đơn.

Kết quả chạy thử:
- Tính từng đơn: Shopee 639/728 đơn khớp ±10đ khi chỉ biết tổng mã và áp cứng
  40% (đơn lệch là đơn 30% hoặc chạm trần tiền); TikTok 3.374/3.588 đơn khớp
  ±10đ, 15 đơn lệch trên 1% (đơn được giảm phí giao dịch bất thường).
- Tính bình quân theo mã hàng: 14 mã TikTok bán chạy nhất lệch từ −0,9% tới
  +1,2% so với tiền về thật; 16 mã Shopee lệch từ −1,0% tới +2,2%.

Dữ liệu sẵn có trong repo để dùng lại: giá vốn `cost-catalog.json`, 4 mức giá bán
`price-export-data.json`.

## Tiền về 1 đơn thành công

```
TikTok : N − h×N − g×(N+Sk) − 3.000 − 1,5%×N − hoa hồng liên kết (nếu có)
Shopee : N − c×N − 6%×(N+Sk) − 3.000 − 1,5%×N − hoa hồng liên kết (nếu có)
```

## Khi nào phải đo lại

- Sàn thông báo đổi biểu phí (lần gần nhất: Shopee 23/05/2026, TikTok 03/07/2026; Shopee đổi tiếp 01/01/2027 do thuế GTGT).
- Mức giảm phí giao dịch GMV Max của TikTok đổi theo từng đợt — mở chi tiết 1 đơn
  mới quyết toán, xem dòng "Phí giao dịch trước khi giảm" và "GMV Max tiết kiệm được".
- Đăng sản phẩm ở ngành hàng mới (mức hoa hồng / phí cố định theo ngành cấp 3).
