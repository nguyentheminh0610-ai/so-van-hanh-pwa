# Bẫy khi tính phí sàn 2 sàn — đọc trước khi sửa calc.js

Chốt **28/10/2026**, sau khi rà soát lại toàn bộ 12 tháng và vá 4 lỗi làm sai số
tiền thật. Mọi con số dưới đây là đo thật trên file gốc, không phải suy luận.

---

## 1. Quy tắc số 1: LUÔN lấy mẫu số nằm TRONG CÙNG FILE với tử số

Đây là bẫy đã làm Claude **kết luận sai 2 lần** trong cùng một ngày.

Phí sàn lấy từ **file tài chính** = các đơn **quyết toán trong kỳ**.
Doanh thu lấy từ **file đơn hàng** = các đơn **đặt trong kỳ** và đã hoàn thành.
Hai tập đơn **khác nhau**. Chia tử của tập này cho mẫu của tập kia ra con số
**nhảy ±4 điểm % mà không có nghĩa gì**.

Đo thật — phí cố định Shopee:

| Kỳ | tỷ lệ THẬT (phí ÷ "Giá sản phẩm" cùng file) | tỷ lệ nếu chia cho doanh thu của sổ |
|---|---|---|
| 02/2026 | 12,86% | 17,30% |
| 03/2026 | 13,25% | 17,86% |
| 04/2026 | 13,06% | 13,78% |
| 08/2026 | 15,56% | 17,83% |
| 09/2026 | 14,91% | 13,80% |

Cột trái đi lên mượt theo thời gian. Cột phải nhảy loạn. Nhìn cột phải thì tưởng
tháng 8 bị tăng phí rồi tháng 9 lại giảm — **sai hoàn toàn**.

→ `calc.js` đã có `shopee.phiSanTyLeThat` / `tiktok.phiSanTyLeThat` và
`phiSanMauSo`. **Dùng 2 trường này khi muốn so phí giữa các tháng.** Chỉ số
"% doanh thu" chỉ dùng cho câu hỏi lãi lỗ của riêng tháng đó.

Mẫu số đúng của từng sàn (đã thử cả 2 phương án, chọn cái cho tỷ lệ ổn định):
- **Shopee**: cột `Giá sản phẩm` trong sheet "Doanh thu" của file Income. Xác
  minh đây đúng là cơ sở Shopee thu phí: **115/156 đơn T8 và 86/171 đơn T9 có
  phí cố định bằng ĐÚNG 16,5%** cột này (số còn lại 15,5%).
- **TikTok**: cột `Tổng phụ sau giảm giá của người bán`. Cho tỷ lệ ổn định
  19–23% (T7/T8/T9 = 20,07% / 22,57% / 20,99%). Cột `Tổng phụ trước giảm giá`
  nhảy 12–21% → **không dùng**.

## 2. Shopee: "Phí dịch vụ" là TIÊU ĐỀ GỘP, không phải một khoản phí

Sheet **"Service Fee Details"** dùng **tiêu đề 2 tầng**: dòng 1 ô C ghi
"Phí Dịch Vụ" trải ngang nhiều cột, dòng 2 mới là tên các cột con.

→ **Phí dịch vụ = Phí Hạ Tầng + Voucher Xtra** (+ thành phần khác ở tháng cũ).

Cộng cả cột tổng (sheet "Doanh thu") LẪN các cột con (sheet này) là **đếm 2 lần**.
Đã dính: phí sàn Shopee thừa **39.294.669đ** trong 12 tháng, nặng nhất T1/2026
thừa 14.006.400đ. Kiểm chứng: 8/12 tháng có `Hạ tầng + Voucher Xtra = Phí dịch
vụ` **khớp từng đồng**.

**Cách đúng: lấy CỘT TỔNG, các cột con chỉ hiện dạng "Trong đó" và KHÔNG cộng.**

## 3. Shopee đổi tên cột sheet này ít nhất 3 lần

| Thời kỳ | Tên cột |
|---|---|
| 09–10/2025 | `Gói Content Xtra` · `Gói Voucher Xtra` · `Phí Hạ Tầng` |
| 11/2025–01/2026 | `Phí Hạ Tầng` · `Voucher Xtra 2.5%` · `Voucher Xtra 3%` |
| 02/2026 → nay | `Phí Hạ Tầng` · `Voucher Xtra` |

Khớp đúng tên `Voucher Xtra` thì 4 tháng cũ đọc ra **0** (11/2025 hụt 7.024.859đ,
09/2025 hụt 556.723đ). → Khớp theo **chuỗi chứa** (`voucher xtra|content xtra`).

Đây là lý do thứ 2 để lấy cột tổng làm nguồn: cột con đổi tên là tiền bốc hơi
âm thầm, cột tổng thì không.

## 4. TikTok: file có dòng HOÀN PHÍ mang giá trị DƯƠNG

Khi sàn trả lại phí của đơn bị hoàn/huỷ, ô đó là **số dương**. Lấy
`Math.abs()` từng dòng là biến khoản **trả lại** thành khoản **phải trả** →
cộng thêm thay vì trừ đi.

Đếm thật: T1/2026 có **15 dòng**, T2/2026 có 9, T3/2026 có 6, T9/2026 có 4.

→ **Cộng CÓ DẤU, chỉ `Math.abs()` một lần ở cuối** khi từng khoản đã net xong.

## 5. TikTok: cột "Tổng phí" ĐÃ GỒM phí vận chuyển trả hàng — KHÔNG cộng thêm

**Chốt 29/12/2026 (chủ shop cho sửa), thay cho quy tắc cũ 28/10/2026** "cột Tổng
phí KHÔNG gồm ship trả hàng → phí sàn = |Tổng phí| − |thuế| + |phí VC trả hàng|".
Quy tắc cũ hiểu ngược.

→ Phí sàn TikTok = `|Tổng phí| − |thuế|`. **Không cộng thêm gì.**

Cấu trúc thật của file (cộng từng cột T11/2026 khớp tới từng đồng):

- `Tổng phí` = Phí giao dịch + Phí hoa hồng TikTok Shop + **Phí vận chuyển của
  người bán** + các cột hoa hồng liên kết + Phí xử lý đơn hàng + 2 cột thuế.
- `Phí vận chuyển của người bán` = thực tế + chiết khấu nền tảng + khách trả +
  **Phí vận chuyển trả hàng thực tế** + khách được hoàn lại + trợ cấp giao không
  thành công.

Tức ship trả hàng nằm trong "người bán", "người bán" nằm trong "Tổng phí".

**Vì sao trước đây hiểu ngược:** 28/10 thấy "các khoản đã biết vượt Tổng phí
ĐÚNG bằng ship trả hàng" (5 tháng) nên kết luận Tổng phí thiếu nó và cộng thêm
vào TỔNG. Thật ra là bảng chi tiết liệt kê ship trả hàng **2 lần** (dòng riêng +
nằm sẵn trong ship người bán). Bài học: khoản đã biết vượt tổng thì nghi **bảng
chi tiết đếm trùng** trước, đừng vội cộng thêm vào tổng.

**Đã kiểm 29/12/2026 trên 14 tháng đã lưu (09/2025 → 11/2026):** 70/70 dòng có
ship trả hàng đều có cột "người bán" gồm sẵn khoản đó; `|Tổng phí| − thuế` bằng
đúng tổng các khoản đã biết khi ship chỉ tính 1 lần ở 12/14 tháng, 2 tháng còn
lại lệch đúng khoản "phí khác" đã ghi ở mục 6 (45.331đ và 121.251đ).

**Hậu quả của cách cũ:** phí sàn TikTok dư đúng bằng ship trả hàng mỗi tháng —
14 tháng dư **1.057.500đ** (T11/2026: 245.700đ, phí sàn đúng là 262.425.159đ
chứ không phải 262.670.859đ).

**Bảng chi tiết sau khi sửa** (`calc.js` mục 5b): dòng "Phí vận chuyển shop
chịu" = cột người bán **trừ** ship trả hàng (ship chiều đi), dòng "Phí vận
chuyển trả hàng" = ship trả hàng — 2 dòng không chồng nhau, cộng lại bằng tổng.

Tháng lưu trước 29/12/2026 vẫn mang số cũ (dư ship trả hàng) cho tới khi bấm
"🔄 Cập nhật lại lịch sử".

Lỗi 4 + cách tính cũ của mục 5 từng được ghi là làm phí sàn TikTok lệch
**1.223.096đ** trong 12 tháng (số tính ngày 28/10/2026, theo cách hiểu cũ — phần
"thiếu ship trả hàng" trong đó thực ra không thiếu).

## 6. Đừng kẹp phần dư về 0

Dòng "Phí khác" trước đây dùng `Math.max(0, tổng − các khoản đã biết)`. Khi các
khoản đã biết **vượt** tổng (dính thật ở **8/12 tháng**) thì nó về 0 và **che
mất** việc bảng chi tiết cộng ra khác tổng.

→ Hiện cả 2 chiều: dư dương = "Phí khác (chưa bóc tên)", dư âm = "CHƯA KHỚP —
các khoản đã biết vượt tổng". Thấy dòng "CHƯA KHỚP" là phải soi, đừng bỏ qua.

Còn 2 tháng có dư chưa bóc được tên: 11/2025 là 45.331đ, 01/2026 là 121.251đ.
File tài chính TikTok có **67 cột** mà sổ chỉ đọc 6 — các cột chưa đọc gồm Phí
dịch vụ SFP, SFR, Flash Sale, Voucher Xtra, EAMS, PayLater, Gói dịch vụ được
quản lý.

## 7. Thứ tự cột file tài chính TikTok KHÁC NHAU giữa các tháng

Phải đọc theo **TÊN cột**, tuyệt đối không theo chỉ số cột. Đã dính khi tự kiểm
bằng index: tháng 9/2026 ra số sai hẳn vì file tháng đó xếp cột khác.

## 8. Luôn đọc sheet "Giải thích về phí" trước khi tự chế công thức

Sheet này nằm ngay trong file tài chính TikTok. Nó từng giải quyết một lỗi đếm
trùng 2,5 lần: *"Phí vận chuyển của người bán = phí vận chuyển thực tế − giảm
phí vận chuyển của nền tảng − phí vận chuyển của khách hàng"* — tức cột đó **đã
là số ròng** shop chịu, không cần cộng thêm 2 cột kia.

---

## 9. Khu "Hiệu quả sàn" (Slove / Tlove / Voucher extra / gói ship) — chuẩn lại 24/12/2026

Ý nghĩa từng thẻ, công thức, giá + điều khoản 2 gói hoàn phí vận chuyển và 3 bẫy
của file tài chính TikTok (ship "người bán" đã gồm ship trả hàng; đơn giao không
thành công tách 2 dòng; đơn 0đ hàng mẫu KOC không phải ship hoàn) nằm ở
[goi-hoan-phi-van-chuyen.md](../../../shared/goi-hoan-phi-van-chuyen.md). Đọc file
đó trước khi sửa mục 5, 5b, 7b, 8, 9b của `calc.js`.

Tóm tắt: Slove/Tlove = sàn chi ra ÷ tổng phí sàn, **cả tử và mẫu trên đơn quyết
toán trong kỳ** (áp đúng quy tắc số 1 ở trên — bản cũ của Slove lấy tử từ đơn
đặt trong kỳ nên T11/2026 ra 1,04 thay vì 0,93).

## 10. Shopee: phí sàn phải bằng ĐÚNG sheet "Summary" của chính Shopee — vá 29/12/2026

Ngữ cảnh: 29/12/2026 chủ shop yêu cầu "tính lại toàn bộ chỉ số dashboard, cái nào
sai thì sửa". Tính lại độc lập bằng Python từ file gốc 14 tháng (09/2025 →
11/2026) rồi so với bảng tổng kết Shopee tự cộng (sheet **Summary** của file
Income: dòng `2. Tổng chi phí` − dòng `Thuế`) thì **10/14 tháng lệch**, 2 lý do:

1. **Ship trả hàng tính số GỘP, không trừ cột `Phí vận chuyển được hoàn bởi
   PiShip`.** Các tháng còn dùng gói PiShip (11/2025 → 09/2026) sàn đã trả lại
   khoản này ngay trong quyết toán (T1 → T8/2026 hoàn **100%**), nhưng sổ vẫn
   tính là chi phí — trong khi phí gói PiShip cũng đã tính → phí sàn **dư đúng
   bằng tiền PiShip hoàn**: 14 tháng dư **4.534.000đ** (T1/2026 1.965.100đ,
   T2/2026 1.445.000đ).
2. **Thiếu ship CHIỀU ĐI shop phải chịu của đơn hoàn tiền** (sàn không trợ giá,
   khách không trả): chỉ 09/2025 có, 3 đơn = **90.100đ**.

Cách đúng (đã vào `calc.js` mục 7b):
- `Phí vận chuyển trả hàng` = (2 cột ship trả hàng) − `Phí vận chuyển được hoàn
  bởi PiShip` → số RÒNG shop thật sự chịu. Khoản PiShip hoàn hiện thành dòng mờ.
- Thêm dòng `Phí vận chuyển chiều đi shop chịu (đơn hoàn tiền)` = −(người mua trả
  + Shopee trợ giá + 3PL + thực tế), cộng có dấu; = 0 thì không hiện.
- Thẻ "gói PiShip" vẫn dùng số GỘP ở `shopee.shipHoan` (không đổi).
- **Tự đối chiếu:** `calc.js` đọc luôn sheet Summary; phí sàn tính ra khác
  `2. Tổng chi phí` − `Thuế` từ 1đ là hiện cảnh báo trên dashboard. Sau vá:
  **14/14 tháng khớp từng đồng** cả phí sàn lẫn thực nhận.

Kèm theo cùng ngày:
- Shopee đổi tên cột từ file 10/2026: `Phí dịch vụ hiển thị NTTD (từ doanh thu
  đơn hàng)` → `Phí DVHT Nạp Tiền Tự Động (từ doanh thu đơn hàng)` — code nhận cả 2.
- **TikTok — cột sàn trợ ship (tử số Tlove):** file 09/2025 → 07/2026 có CẢ 2 cột
  `Chiết khấu phí vận chuyển của nền tảng` (tiền sàn thật sự trả trong quyết
  toán, nằm trong công thức cột "Phí vận chuyển của người bán") và `TikTok Shop
  giảm phí vận chuyển cho khách hàng` (số tham khảo lúc khách đặt, đơn huỷ/hoàn
  vẫn ghi đủ) với số KHÁC nhau; từ T8/2026 chỉ còn cột đầu. Ghi chú 15/12/2026
  "TikTok đổi tên cột" là **sai** — code cũ ưu tiên cột tham khảo nên Tlove 9
  tháng cũ cao giả (T7/2026: 0,89 thay vì 0,67). Giờ luôn ưu tiên cột quyết
  toán, đúng khoản số 2 chủ shop chốt 24/12/2026.

**Bài học:** file tài chính của sàn nào cũng có dòng TỔNG do chính sàn cộng
(Shopee: sheet Summary; TikTok: cột "Tổng phí"). Luôn so tổng mình tính với tổng
của sàn trước khi tin từng khoản.

## Số nền để đối chiếu (sau khi vá hết, tính tới 28/10/2026)

- Tổng phí sàn 12 tháng: **634.904.118đ** (Shopee + TikTok) — số này tính theo
  cách cũ của mục 5 nên phần TikTok **dư đúng bằng ship trả hàng** của 12 tháng
  đó (xem mục 5, sửa 29/12/2026); tính lại lịch sử thì số nền sẽ thấp hơn chút.
- Phí cố định Shopee theo thời gian: **~10,2%** (T9–11/2025) → **~12,9%**
  (T1–5/2026) → **~15,5%** (T6–9/2026). **Shopee ĐÃ TĂNG PHÍ THẬT**, tăng ~5,3
  điểm % trong 9 tháng. (Đừng lặp lại kết luận cũ "sàn không tăng phí" — câu đó
  chỉ đúng khi so 2 tháng liền nhau.)
- Gói Voucher Xtra: chủ shop **đã huỷ 29/08/2026 22:45**, PiShip cũng đã huỷ.
  Chủ shop xác nhận 28/10/2026: **hiện không đăng ký gói nào ở cả 2 sàn.**
  Bỏ 2 gói này tiết kiệm ~**1,97tr/tháng** (Voucher Xtra 1,57tr + PiShip 397k).
- Đường đi xem gói trên Shopee: `banhang.shopee.vn` → **Kênh Marketing** → thẻ
  **"Gói Voucher Xtra"** → nút **"Lịch sử đăng ký"**. URL
  `/portal/marketing/freeshipping` **không tồn tại** (ra 404) — đi bằng menu.
