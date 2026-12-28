# Lấy thông tin gửi bù khi sàn xoá SĐT (chủ shop chốt 16/12/2026)

**Đọc file này TRƯỚC khi gửi bất kỳ tin xin SĐT / địa chỉ nào.** Chỗ khác trong skill ghi khác → theo file này.

*Lý do:* ngày 16/12/2026 có 2 ca thật. `sweeties237` (Shopee) gửi ảnh ghi chú và ảnh tờ giấy đều bị Shopee xoá, shop hỏi đi hỏi
lại trong khi ảnh tem khách gửi ngay từ đầu đã có đủ tên + địa chỉ. `bin19_3` nhắn bên TikTok nhưng đơn mua bên Shopee.

## 1. Sàn xoá cái gì (đo thật 15–16/12/2026, 2 đoạn chat Shopee)

| Nội dung | Shopee |
|---|---|
| Ảnh ghi chú / ảnh tờ giấy có SĐT đủ số | **Bị xoá** |
| Tin của SHOP có ví dụ `09.12.345.678` | **Bị chặn** (báo vi phạm Tiêu Chuẩn Cộng Đồng) |
| SĐT viết bằng chữ / lóng (vd "không chín hong tám...") | Gửi được |
| Ảnh tem dán trên gói hàng (không có SĐT) | Gửi được |
| Ảnh đơn SPX có tên + địa chỉ, SĐT che | Gửi được |
| Link `spx.vn/track` | Gửi được |
| Địa chỉ khách gõ bằng chữ; ghi chú có SĐT viết bằng chữ; tin của shop đọc lại SĐT bằng chữ | Chưa thử — lần đầu gặp thì ghi kết quả vào bảng này |

TikTok: chặn khách gõ SĐT dạng số, nhưng ảnh ghi chú / ảnh tờ giấy vẫn qua được → quy trình TikTok cũ giữ nguyên.

## 2. Ảnh tem (gói hàng) trên Shopee = ĐÃ CÓ tên + địa chỉ

Tem SPX của đơn Shopee in rõ, không che: **tên người nhận, địa chỉ đầy đủ** (ô "Đến:"), mã vận đơn, mã đơn hàng, món + size + SL.
**Không có SĐT.** Vì vậy:

1. Khách gửi ảnh gói hàng → **mở ảnh to** rồi đọc ô "Đến:". Đọc rõ → ghi `☑ diachi=1`, lấy luôn tên + địa chỉ + mã đơn từ tem.
   So với phần địa chỉ còn hiện trên trang đơn cho chắc.
2. **Chỉ xin SĐT**, không xin lại tên / địa chỉ / mã đơn:
   > Dạ bạn cho shop xin số điện thoại nhận hàng nhé ạ. Sàn hay xoá tin có số điện thoại, bạn viết bằng chữ giúp shop, ví dụ "không chín tám bảy..." ạ.
3. Khách chỉ gửi ảnh sản phẩm (không thấy tem) hoặc tem mờ / bị che → gửi câu xin 2 tin riêng (bỏ phần nào đã có):
   > Dạ sàn đang tự xoá tin và ảnh có số điện thoại ạ. Bạn gửi giúp shop 2 tin riêng nhé ạ: tin 1 là họ tên và địa chỉ nhận hàng (không ghi số điện thoại), tin 2 là số điện thoại viết bằng chữ, ví dụ "không chín tám bảy..." ạ.

   Chưa rõ món thiếu thì hỏi thêm món / size / số lượng như cũ.

**Tem TikTok (J&T) — đã kiểm 18/12/2026** (2 tem thật của 2 khách gửi bù / gửi trùng): in rõ **tên người nhận +
địa chỉ đầy đủ** (phường/xã + tỉnh), mã đơn hàng, món + size + SL; **SĐT che** dạng `(+84)98*****00` (còn 2 số đầu sau 0 và 2 số cuối).
→ Khách TikTok gửi ảnh tem rõ thì lấy tên + địa chỉ trên tem, đối chiếu thêm phần khách tự gõ; chỉ cần SĐT (khách TikTok vẫn gửi được
SĐT bằng ảnh chụp màn hình / gõ cách bằng dấu phẩy kiểu `09,12,345,678`). Tem gộp nhiều đơn ghi `Order ID(2)` + `Qty Total` của cả kiện.

**Trên Shopee KHÔNG dùng nữa:** chụp ghi chú có SĐT dạng số, viết SĐT dạng số ra giấy, gõ cách bằng dấu chấm.
Thay cho câu cũ "Trên Shopee bỏ phần hướng dẫn... (Shopee không chặn số)" — câu đó đã sai.

Cuộn chat Shopee để tìm ảnh cũ: cửa sổ Chrome cao thì khung chat vừa khít, cuộn không ăn và tin cũ không tải. Cách đã dùng được
16/12: bằng `javascript_tool` đặt `height` của khung cha danh sách tin (phần tử bọc `.ReactVirtualized__Grid` bên phải) còn ~650px rồi
`window.dispatchEvent(new Event('resize'))`, sau đó cuộn lên bình thường. Chỉ đổi hiển thị, tải lại trang là hết.

## 3. Đọc SĐT viết bằng chữ / lóng / chữ xen số

Khách hay viết lẫn chữ và số, cả trong tin lẫn trên giấy viết tay. Đổi từng từ ra số:

| Số | Cách viết |
|---|---|
| 0 | không, **hong**, hông, khong |
| 1 | một, **mụt**, mốt |
| 2 | hai |
| 3 | ba, **be** |
| 4 | bốn, tư |
| 5 | năm, lăm |
| 6 | sáu, **séo** |
| 7 | bảy, bẩy |
| 8 | tám |
| 9 | chín |

(Chữ đậm = đã gặp thật 16/12. Gặp từ lóng mới và khách xác nhận đúng → thêm vào bảng.) Số khách đã gạch bỏ trên giấy thì không tính.

**Kiểm bắt buộc trước khi dùng:**
1. Đủ **10 số**, bắt đầu bằng 0.
2. **2 số cuối khớp** phần SĐT còn hiện trên đơn gốc. Không khớp → hỏi lại khách, không tạo đơn (câu hỏi + khách xác nhận xong thì làm gì: mục 1l.(2)
   [resend-collect-verify.md](resend-collect-verify.md), chốt 28/12/2026).
3. 2 số cuối không phát hiện được sai ở giữa → trong **tin xác minh** phải đọc lại đủ số cho khách kiểm (mục 5).

## 4. Ảnh mờ / không đọc chắc (chủ shop chốt câu chữ 16/12/2026)

KHÔNG đoán. Làm lần lượt:
1. So với 2 số cuối SĐT + phần địa chỉ còn hiện trên đơn gốc.
2. Vẫn không chắc SĐT → hỏi lại **1 lần**, gửi 2 câu:
   > Dạ ảnh hơi mờ, bạn nhắn lại giúp shop số điện thoại viết bằng chữ nhé ạ.

   > Bạn ghi vào phần ghi chú trên điện thoại rồi chụp màn hình gửi shop thì shop sẽ dễ nhìn hơn ạ.

   *(Câu 2: ý chủ shop, Claude soạn chữ.)* Trên Shopee, ghi chú cũng phải viết SĐT **bằng chữ**, viết số là bị xoá.
   Mờ phần địa chỉ → thay "số điện thoại viết bằng chữ" bằng "địa chỉ nhận hàng".
3. Khách gửi lại vẫn không đọc được → `[chờ anh]` trên Sổ Vận Hành "ảnh SĐT/địa chỉ đọc không ra, anh mở chat xem". Chưa tạo đơn.

Thay cho quy tắc 21/11/2026 "đọc không ra ảnh thì KHÔNG hỏi lại khách, đẩy lên sổ ngay": giờ được hỏi lại 1 lần trước.

## 5. Tin xác minh + ảnh đơn gửi khách trên Shopee

- Tin xác minh (mẫu ở SKILL.md Step 2b): trên Shopee dòng SĐT **không ghi số**, ghi bằng chữ chuẩn, vd
  `- SĐT: không chín không không, một hai ba, bốn năm sáu`. Bị sàn chặn thì đổi thành `- SĐT: số có 2 số cuối là <..>` và ghi kết quả vào bảng mục 1.
- Ảnh "Chi tiết đơn hàng" SPX gửi khách (Step 5): trên Shopee che SĐT người nhận chỉ để 2 số cuối, **bỏ thẻ người gửi** (có SĐT shop).
  Đã gửi thật 16/12, ảnh không bị xoá.
- TikTok giữ như cũ.

## 6. Khách chat sàn này nhưng mua ở sàn kia (HIẾM)

**Mặc định coi khách mua ở chính sàn đang chat (chủ shop chốt 16/12/2026).** Làm đúng thứ tự:
1. **Tra đơn của khách trên sàn đang chat TRƯỚC** (khung đơn hàng cạnh khung chat). Có đơn → xử lý theo đơn đó, không nhắc gì tới sàn kia.
2. **Chỉ khi khách NÓI RÕ là mua ở sàn kia** (vd "mình mua bên sàn cam", "đặt bên sốp pi mà nhắn qua đây") mới xin mã đơn "sàn cam" / "sàn đen".
3. Không thấy đơn mà khách cũng không nói mua ở đâu → **không tự nhắc tới sàn kia**, chỉ xin mã đơn chung:
   `Dạ bạn gửi giúp shop mã đơn hàng để shop kiểm tra nhé ạ.` *(Claude soạn, chưa duyệt từng chữ)*

*Lý do:* trường hợp này khá hiếm; hỏi "sàn cam hay sàn đen" với khách bình thường là thừa và dễ làm khách rối.

**KHÔNG nói tên sàn đối thủ trong tin nhắn khách (chủ shop chốt 16/12/2026).** Gọi theo màu
(bảng đầy đủ + cách hiểu khách nói lái: [cach-goi-ten-san.md](../../../shared/cach-goi-ten-san.md)):

| Khách đang chat ở | Đơn nằm ở | Gọi là |
|---|---|---|
| TikTok | Shopee | **sàn cam** |
| Shopee | TikTok | **sàn đen** |

Xin mã đơn (bỏ qua nếu khách đã gửi mã hoặc ảnh tem đọc được mã đơn):
- Đang chat TikTok: `Dạ bạn gửi giúp shop mã đơn hàng bên sàn cam để shop kiểm tra nhé ạ.`
- Đang chat Shopee: `Dạ bạn gửi giúp shop mã đơn hàng bên sàn đen để shop kiểm tra nhé ạ.`

Khi nào hỏi: CHỈ ở bước 2 trên, khách đã nói rõ mua ở sàn kia.

Có mã đơn → mở đơn bên sàn kia, đối chiếu **2 số cuối SĐT + địa chỉ + món thiếu**. Khớp cả 3 → coi là một người, làm tiếp, không cần chờ
chủ shop xác nhận 2 nick. Lệch bất kỳ mục nào → `[chờ anh]`, chưa tạo đơn (tránh người lạ lấy mã đơn của khách khác).

Ghi phiếu `resend_cases`:
- `platform` + `handle` + `orig_order_code` theo **sàn có đơn** (để chống trùng).
- Thêm 1 dòng vào `owner_note`: `💬 chat=tiktok:<nick>` hoặc `💬 chat=shopee:<nick>` — nơi khách **đang chat**. Chỉ ghi khi khác sàn có đơn.

**Mọi tin gửi khách (hỏi, xác minh, mã vận đơn, phí ship) gửi ở nơi khách đang chat**, theo dòng `💬 chat=` nếu có; không có dòng này thì
gửi ở sàn có đơn. Thay cho "Khách Shopee: nhắn trên Shopee". Ca `bin193` mà làm theo quy tắc cũ thì tin mã vận đơn sẽ không tới chỗ khách chờ.

Không chủ động mời khách sang sàn khác / Zalo để gửi thông tin: Shopee cảnh báo giao dịch ngoài sàn ngay trong chat.
