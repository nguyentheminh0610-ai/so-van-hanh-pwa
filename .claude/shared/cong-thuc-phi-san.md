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
