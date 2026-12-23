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
| Phí giao dịch | `g × (khách thanh toán + trợ giá của sàn)` ≈ `g × (N + Sk)` | g chuẩn **6%**. Shop đang được dòng "Phí giao dịch GMV Max tiết kiệm được" nên thực trả **5,3%** (đơn 18/12/2026). Mức thực tế từng đoạn: 5,0% (tới 20/10) → 5,5% → 5,3% (1–10/11) → 5,5% (11–19/11) → 6,0% (20–30/11) → 5,3% (12/2026). |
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
- **Trần: phần shop chịu không vượt 10% giá bán** (đơn mã 25% → shop chịu đúng 10%).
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

## Máy tính lãi lỗ (chủ shop yêu cầu 24/12/2026 — đang ở bước phương án)

Chủ shop muốn 1 khu trong Sổ Vận Hành để tính lãi lỗ linh hoạt: SKU hiện có +
sản phẩm mới (chỉ cần giá nhập, giá bán), bật/tắt được PiShip, voucher, và sửa
được mức phí theo hiện hành. **Chưa xây — chờ chủ shop duyệt phương án.**

Cách tính 1 sản phẩm đã chạy thử trên đơn thật T11/2026:

```
P  = giá bán (sau giảm giá của shop)
V  = mã shop chịu; Shopee: min(40% × mã của sàn, 10% × P)
N  = P − V
phí % = (phí sàn + phí giao dịch + thuế 1,5% + Voucher Xtra nếu bật
         + tỷ lệ đơn có KOC × mức KOC + tỷ lệ đơn có QC liên kết × 3%) × N
phí theo đơn = (3.000 + PiShip nếu bật + SFR nếu bật) ÷ số sp mỗi đơn
tiền về = N − phí % − phí theo đơn
lãi = tiền về − giá vốn − đóng gói − quảng cáo − dự phòng hoàn
```

3 kịch bản: đơn đẹp nhất (không KOC, không mã), bình quân (nhân theo tỷ lệ đơn),
đơn xấu nhất (có KOC; Shopee thêm mã chạm trần 10%).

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

- Sàn thông báo đổi biểu phí (lần gần nhất: Shopee 23/05/2026, TikTok 03/07/2026).
- Mức giảm phí giao dịch GMV Max của TikTok đổi theo từng đợt — mở chi tiết 1 đơn
  mới quyết toán, xem dòng "Phí giao dịch trước khi giảm" và "GMV Max tiết kiệm được".
- Đăng sản phẩm ở ngành hàng mới (mức hoa hồng / phí cố định theo ngành cấp 3).
