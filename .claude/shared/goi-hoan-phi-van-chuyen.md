# Khu "Hiệu quả sàn" của Sổ Vận Hành: Slove, Tlove, Voucher extra, 2 gói hoàn phí vận chuyển

**Chốt 24/12/2026.** Chủ shop yêu cầu "làm chuẩn lại" khu 6 · Hiệu quả sàn và trả
lời rõ từng thẻ dùng để làm gì. File này là nguồn chuẩn cho ý nghĩa + công thức
5 thẻ; code nằm ở `calc.js` (mục 5, 5b, 7b, 8, 9b) và `app.js`
(`buildHieuQuaSanHtml`, `buildShipRefundPackHtml`).

**Bản code đi kèm là `sw.js` v85** — đã đẩy lên web 24/12/2026 (commit `c997b7f`,
chủ shop cho đẩy). Các tháng lưu TRƯỚC ngày này vẫn là số công thức cũ cho tới khi
bấm "🔄 Cập nhật lại lịch sử" trên app (thẻ sẽ ghi rõ "công thức cũ" và chưa hiện
dòng so với tháng trước).

Đọc kèm: [bẫy khi tính phí sàn](../skills/thang-moi/references/bay-phi-san.md)
và [công thức phí sàn](cong-thuc-phi-san.md).

## 1. Chủ shop cần gì ở từng thẻ (nguyên ý, 24/12/2026)

| Thẻ | Chủ shop dùng để |
|---|---|
| Slove (Shopee), Tlove (TikTok) | Xem **sàn đã chi cho khách của mình bao nhiêu** (giảm giá, voucher, mọi thứ sàn chịu) **so với tổng phí sàn mình trả cho sàn**. |
| Voucher extra | Khi có đăng ký gói Voucher Xtra thì theo dõi hiệu quả gói qua thẻ này. Hiện không đăng ký, nhưng thẻ phải chuẩn để **đăng ký lại là số tự chạy**. |
| 2 thẻ gói ship | Trả lời đúng 1 câu: **có nên mua gói hay không**. |
| Chung | So với tháng trước; mốc xanh/đỏ giữ 1,0. |

## 2. Slove / Tlove = sàn chi ra ÷ phí sàn shop trả

Mẫu số = đúng con số "Tổng chi phí sàn" đang hiện ở các khu khác của dashboard
(phí thật từ file tài chính, gồm cả hoa hồng liên kết và ship shop chịu).

**Tử và mẫu phải cùng một tập đơn = các đơn sàn QUYẾT TOÁN trong kỳ** (quy tắc số
1 của file bẫy phí sàn). Bản cũ của Slove lấy trợ giá của mọi đơn *đặt* trong
tháng chia cho phí của đơn *quyết toán* trong tháng nên T11/2026 ra 1,04 (xanh);
tính cùng tập đơn là **0,93** (đỏ).

**Shopee — sàn chi ra gồm:**
1. `Phí vận chuyển được trợ giá từ Shopee` — cột của file Income (số thật).
2. `Sản phẩm được trợ giá từ Shopee` — cột của file Income.
3. `Mã giảm giá của Shopee` — file Income **không có** cột này (các cột "Shopee
   voucher", "Shopee xu" trong Income đều bằng 0), phải tra theo `Mã đơn hàng`
   sang file "tất cả đơn hàng". Đơn đặt từ tháng trước không có trong file đơn
   hàng tháng này (T11/2026: 34/805 đơn) → phần đó ước theo tỷ lệ giá hàng. Đơn
   bị hoàn thì giảm theo phần đã hoàn. Dưới 70% đơn khớp thì dashboard cảnh báo.

Không tính: Shopee Xu hoàn, giảm giá thanh toán thẻ (file không cho biết ai
chịu), giảm giá combo (shop chịu).

**TikTok — sàn chi ra gồm (đều là cột của file tài chính):**
1. `Giảm giá của nền tảng` — sheet "Giải thích về phí" ghi rõ cột này **đã gồm**
   phần voucher đồng chi trả của nền tảng → không cộng thêm cột "Giảm giá voucher
   đồng chi trả của nền tảng".
2. `Chiết khấu phí vận chuyển của nền tảng`.
3. `Trợ cấp giao hàng không thành công` + `Trợ giá vận chuyển`.

Không tính `Hoàn tiền chương trình đảm bảo`: đó là tiền gói hoàn phí vận chuyển
trả lại (shop mua bằng phí gói), chấm riêng ở thẻ gói.

**Bỏ đếm trùng PiShip:** mẫu số Slove trước đây = phí sàn + phí PiShip, trong khi
phí sàn đã gồm dòng "Phí dịch vụ PiShip" → các tháng còn dùng PiShip (T6–T8/2026)
bị Slove thấp giả. Đã bỏ phần cộng thêm.

Số T11/2026 sau khi chuẩn: Slove **0,93** (sàn chi 41.323.244 ÷ phí 44.529.456;
voucher 22,69tr + trợ ship 18,63tr). Tlove **0,56** (148.165.043 ÷ 262.670.859;
giảm giá 18,11tr + trợ ship 130,00tr + trợ cấp 53.300).

Điểm còn mở, chưa chốt: mẫu số Tlove gồm ~60tr hoa hồng liên kết (tiền về KOC,
không phải về sàn). Bỏ khoản đó thì Tlove T11 ≈ 0,73. Hiện giữ nguyên "tổng phí
sàn" theo đúng lời chủ shop.

## 3. Voucher extra = voucher Shopee chi ÷ phí gói Voucher Xtra

- Tử số = `Mã giảm giá của Shopee` trên đơn quyết toán (mục 2, khoản 3). Không
  còn phụ thuộc file Shop Stats (file này hay bị quên tải làm mất thẻ).
- Mẫu số = phí Voucher Xtra trong file Income (sheet Service Fee Details).
- **Phí gói = 0 → shop không đăng ký → thẻ hiện "—, không đăng ký gói"**, kèm
  mốc nền "không có gói Shopee vẫn tự chi X voucher (Y% giá hàng)". Bản cũ trả
  0,00 và báo đỏ "shop đang chi nhiều hơn sàn đối ứng" — sai.
- Đăng ký lại → file Income có phí Voucher Xtra > 0 → thẻ tự hiện tỷ số, không
  phải sửa gì. Muốn biết gói có lời thật không: so voucher Shopee chi sau khi
  đăng ký với **mốc nền** lúc chưa đăng ký (T11/2026: 22,69tr = 12,5% giá hàng).

## 4. Hai gói hoàn phí vận chuyển — giá và điều khoản (đọc trên sàn 24/12/2026)

| | Shopee — PiShip (Gói Tiết Kiệm Vận Chuyển) | TikTok — Hoàn phí vận chuyển (file tài chính ghi "Phí dịch vụ SFR") |
|---|---|---|
| Xem ở đâu | `banhang.shopee.vn/portal/all-settings/shipping/sfi` | `seller-vn.tiktok.com/seller_rights/subscription/list` |
| Giá | **2.700đ/đơn** | **2.952đ/đơn** (giá gốc 3.690đ), hiệu lực tới 01/01/2028 |
| Tính phí trên | Mọi đơn tạo và **bàn giao thành công cho đơn vị vận chuyển** trong thời gian tham gia | Mỗi đơn tại lúc **bàn giao cho đơn vị vận chuyển**; không trả lại phí kể cả đơn bị hoàn; nhiều kiện vẫn 1 phí; chỉ đơn đặt sau khi đăng ký |
| Được hoàn | Toàn bộ phí ship trả hàng: đơn Trả hàng/Hoàn tiền **và** đơn giao không thành công | Ship chiều đi + ship trả hàng shop thực chịu, **tối đa 40.000đ/đơn**. Lý do "không còn cần" và giao không thành công: chỉ hoàn chiều đi. Hàng lỗi/sai/thiếu/khác mô tả: hoàn cả 2 chiều. Hàng trả không về tới shop: không hoàn |
| Tình trạng shop | Đã huỷ từ 29/08/2026 | Chưa từng đăng ký |

Giá gói là số sàn tự đổi — **mỗi lần chủ shop hỏi lại "có nên mua gói không" thì
vào 2 trang trên đọc lại giá**, đừng tin số trong file này. Trên dashboard có ô
"Giá gói" sửa tay được. Chỉ xem, không bấm "Đăng ký"/"Tham gia".

## 5. Thẻ gói tính thế nào

So 2 phương án trên **cùng tập đơn quyết toán trong kỳ**:

- **Không gói** = tiền ship hoàn/huỷ shop tự trả.
- **Có gói** = phí gói (số đơn quyết toán × giá gói) + phần ship hoàn gói không
  trả lại (TikTok: phần vượt trần 40.000đ/đơn; Shopee: 0).
- Kỳ nào file tài chính đã có phí gói thật (đang dùng gói) thì "có gói" = ship
  hoàn + phí gói thật − tiền gói hoàn lại, và đề xuất đổi thành nên giữ / nên huỷ.

Phí gói tính trên **mọi đơn đã bàn giao**, không phải chỉ đơn hoàn thành như bản
cũ (bản cũ tính thiếu phí gói).

### Bẫy trong file tài chính TikTok (soi từng dòng T11/2026)

1. Cột `Phí vận chuyển của người bán` **đã gồm** `Phí vận chuyển trả hàng thực
   tế` (16/16 dòng có ship trả hàng khớp tới từng đồng) → ship hoàn của đơn có
   hoàn tiền = cột "người bán", **không cộng thêm** ship trả hàng. Bản cũ cộng cả
   2 (913.700đ thay vì 668.000đ).
2. Đơn **giao không thành công** bị TikTok tách 2 dòng cùng ID đơn: 1 dòng tiền
   hàng + hoàn hết (không có ship), 1 dòng **chỉ có ship** (không tiền hàng,
   không tiền hoàn). Bản cũ chỉ bắt dòng có hoàn tiền nên sót sạch: T11/2026 sót
   **147 đơn = 4.379.700đ** (128 đơn đối chiếu được với file đơn hàng đều là "Giao
   gói hàng thất bại", huỷ bởi hệ thống).
3. Dòng chỉ có ship mà cả đơn **không có tiền hoàn nào** = đơn 0đ (hàng mẫu KOC)
   giao thành công — **không phải ship hoàn**. T11/2026: 64 đơn, 1.619.357đ. Lần
   soi đầu (24/12/2026) từng gộp nhầm nhóm này vào "giao không thành công" (ra
   6,9tr); phải gom theo ID đơn mới tách được.

### Kết quả T11/2026

| | Tự trả ship hoàn/huỷ | Nếu mua gói | Kết luận |
|---|---|---|---|
| Shopee PiShip | 1.068.200đ (trả hàng 711.100 + giao không thành công 357.100) | 805 đơn × 2.700 = 2.173.500đ | Không nên — tốn thêm ~1.105.300đ |
| TikTok | 5.047.700đ (đơn hoàn tiền 668.000 + 147 đơn giao không thành công 4.379.700) | 6.198 đơn × 2.952 = 18.296.496đ + 105.750đ vượt trần = 18.402.246đ | Không nên — tốn thêm ~13.354.546đ |

Điểm hoà vốn: gói chỉ có lời khi tiền ship hoàn bình quân mỗi đơn bán ra lớn hơn
giá gói. T11/2026: Shopee 1.327đ/đơn (< 2.700), TikTok 814đ/đơn (< 2.952).

## 6. So với tháng trước, và tháng cũ

- Khi xem 1 tháng đã lưu, dashboard tự lấy tháng liền trước để hiện ▲/▼.
- Kết quả tính bằng công thức này mang cờ `nhanh4.v = 2`. Tháng lưu trước
  24/12/2026 không có cờ → **không so** (2 tháng khác công thức), thẻ nhắc bấm
  "🔄 Cập nhật lại lịch sử" (tính lại mọi tháng từ file gốc đã lưu).

## 7. Phí sàn TikTok đếm ship trả hàng 2 lần — ĐÃ SỬA 29/12/2026

Phát hiện 24/12/2026 khi soi thẻ gói ship, chủ shop cho sửa 29/12/2026 (bản
`sw.js` v86). Bẫy số 5 cũ ("cột Tổng phí của TikTok không gồm ship trả hàng →
cộng thêm") hiểu ngược: ship trả hàng đã nằm sẵn trong cột "người bán" và trong
"Tổng phí". Giờ phí sàn TikTok = `|Tổng phí| − |thuế|`, không cộng thêm. Đã kiểm
14 tháng đã lưu: cách cũ làm dư tổng 1.057.500đ (T11/2026: 245.700đ). Chi tiết +
cấu trúc cột ở mục 5 của
[bay-phi-san.md](../skills/thang-moi/references/bay-phi-san.md).

Ảnh hưởng tới khu "Hiệu quả sàn": mẫu số Tlove nhỏ đi đúng bằng ship trả hàng
(T11/2026: Tlove 0,5641 → 0,5646, coi như không đổi). Hai thẻ gói ship không
đổi.
