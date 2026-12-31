# Kịch bản NGHỈ LỄ (kho nghỉ, chủ shop nghỉ) — dùng chung cho mọi task nhắn khách

Chủ shop chốt **31/12/2026** (tối trước kỳ nghỉ Tết Dương lịch): "mai a nghỉ lễ... báo khách hiện là ngày nghỉ nên mọi thứ
sẽ chậm và chưa xử lý ngay được; kho hàng nghỉ nguyên ngày 1/1 nên các đơn hàng sẽ để sang ngày 2/1, cụ thể tầm chiều 2/1
đơn sẽ được đi **bao gồm cả đơn hoả tốc**; các case em không trả lời được thì làm 1 kịch bản trả lời báo và xin khách thêm
thời gian vì 1/1 nghỉ Tết Dương".

Câu NL1–NL5 do Claude soạn theo đúng ý trên, chủ shop **chưa đọc duyệt từng chữ** (anh sửa câu nào thì sửa thẳng ở đây,
ghi ngày). File này sẽ dùng lại cho **Tết Âm lịch 2027** (mùng 1 = 06/02/2027, nghỉ dài hơn): chỉ cần sửa bảng "Kỳ nghỉ"
và chữ ngày trong các câu.

## Kỳ nghỉ đang áp dụng

| Kỳ nghỉ | Hiệu lực từ | Đến hết | Kho nghỉ | Đơn đi lại | Lý do nói với khách |
|---|---|---|---|---|---|
| Tết Dương lịch 2027 | 31/12/2026 20:00 | 01/01/2027 23:59 | nguyên ngày 01/01 | **chiều 02/01** (cả hoả tốc) | "ngày 1/1 ... nghỉ Tết Dương lịch" |

**Ngoài khoảng "Hiệu lực" ở bảng trên → BỎ QUA cả file này, làm như bình thường.** Từ 00:00 ngày 02/01/2027 mọi câu quay
về bản thường (đặt trước 3h chiều 2/1 thì đi chiều 2/1, đúng với ý chủ shop).

Trong kỳ nghỉ, các mục dưới **thắng** câu tương ứng trong
[cskh-ship-faq.md](../skills/size-consultation/references/cskh-ship-faq.md) (mục 1, 2, 2c) và
[cskh-train-15-12.md](../skills/size-consultation/references/cskh-train-15-12.md) (mục A: A2, A3, A4, A6, A6b, A7, A7b).
Mọi thứ khác (tư vấn size, chào, bảng size, luồng hậu mãi 4 case, đóng chat...) **giữ nguyên**.

## 1. Câu về giao hàng trong kỳ nghỉ

Ngày gửi của MỌI đơn chưa đi = **02/01** (không còn "hôm nay / ngày mai", không còn mốc 3h chiều). Ngày nhận dự kiến =
02/01 + số ngày theo bảng J&T / SPX như cũ.

- **NL1 — đơn CHƯA gửi đi: khách giục giao / xin gửi gấp / hỏi bao giờ shop gửi** (thay câu "note cho kho" và A4):
  > Dạ ngày 1/1 kho bên mình nghỉ Tết Dương lịch nên đơn của bạn sẽ được gửi đi vào chiều ngày 2/1 ạ. Shop sẽ note cho kho ưu tiên gửi đơn của bạn trước, bạn thông cảm giúp shop nhé ạ.

  Khách hỏi thêm bao giờ NHẬN được và đã biết khu vực → nối thêm 1 tin: "Bạn ở {khu_vuc} thì dự kiến khoảng ngày {A} đến
  ngày {B} nhận được ạ. Đây là thời gian dự kiến của bên vận chuyển thôi, thỉnh thoảng có trường hợp bất khả kháng nhưng hiếm ạ."
- **NL2 — chưa đặt, hỏi đặt bây giờ bao giờ nhận / có kịp không** (thay A2, A3; chưa biết khu vực thì vẫn hỏi A1 trước):
  > Dạ ngày 1/1 kho bên mình nghỉ Tết Dương lịch nên đơn đặt bây giờ shop sẽ gửi đi vào chiều ngày 2/1, bạn ở {khu_vuc} thì dự kiến khoảng ngày {A} đến ngày {B} nhận được ạ. Đây là thời gian dự kiến của bên vận chuyển thôi, thỉnh thoảng có trường hợp bất khả kháng nhưng hiếm ạ.
- **NL3 — HOẢ TỐC, mọi kiểu hỏi (kịp hôm nay không, cần buổi sáng, cần giờ cụ thể, chưa có shipper lấy)** (thay A6, A6b, A7, A7b):
  > Dạ ngày 1/1 kho bên mình nghỉ Tết Dương lịch nên đơn hoả tốc cũng sẽ được gửi đi vào chiều ngày 2/1 ạ, bạn thông cảm giúp shop nhé ạ.

  Không hứa giờ, không gửi câu "để mình báo anh quản lý", **không Telegram** cho hoả tốc trong kỳ nghỉ. Ghi `cskh-log`.
- **Đơn ĐÃ gửi đi** (đang giao): giữ nguyên câu cũ (A5, "đang trên đường giao, để mình gửi yêu cầu giục giao").
- **Xin huỷ đơn, đổi địa chỉ, kiểm hàng, shipper không liên lạc...**: giữ nguyên câu cũ.
- **Gửi bù (giao thiếu) — chủ shop chốt lại 31/12/2026 ~20:15:** "gửi bù vẫn chạy bình thường, cứ tư vấn và hỗ trợ khách
  như thường, nhưng sẽ báo khách là đơn chưa đi ngay được thôi". Tức xin ảnh, xin thông tin, mở phiếu, **tạo đơn SPX, ghi
  Sổ Kho, nhắn mã vận đơn đều làm như ngày thường** (thay ý Claude tự thêm lúc đầu là dừng tạo đơn ngày 1/1). Chỉ khác:
  chỗ nào nói ngày gửi bù / dòng ngày đi → **chiều 2/1, do ngày 1/1 kho nghỉ Tết Dương lịch**; khung lấy hàng SPX chọn
  ngày 02/01, không chọn khung trong ngày kho nghỉ.
- **Nguyên tắc chung (cùng câu chốt trên):** trong kỳ nghỉ vẫn tư vấn và hỗ trợ khách đủ như thường; cái duy nhất đổi là
  báo khách đơn chưa đi ngay được, và câu NL5 cho những case trước nay vốn để trống.

## 2. NL5 — case em KHÔNG trả lời được: báo nghỉ lễ + xin thêm thời gian

Áp dụng cho hội thoại mà theo quy tắc thường task sẽ **để trống cho chủ shop** (chưa có mẫu câu, cần anh quyết, `[chờ anh]`,
cần tra hàng hoàn / kiểm kho / tra tồn mà chưa tra được, Sapo chưa làm được...) và khách **đang hỏi hoặc đang yêu cầu** điều gì:

> Dạ shop đã nhận được tin nhắn của bạn rồi ạ. Ngày 1/1 bên mình nghỉ Tết Dương lịch nên chưa xử lý ngay được, bạn cho shop xin thêm thời gian, sang ngày 2/1 shop sẽ kiểm tra và phản hồi bạn sớm nhất ạ. Mong bạn thông cảm giúp shop nhé ạ.

Quy tắc đi kèm:
1. **Mỗi khách 1 lần / kỳ nghỉ.** Trước khi gửi, đọc lại đoạn chat từ 31/12: đã có câu này rồi thì KHÔNG gửi lại dù khách
   nhắn tiếp (chỉ ghi log). Khách nhắn tiếp bằng một câu hỏi KHÁC đã có mẫu → trả lời câu đó như thường.
2. Gửi xong **vẫn làm đủ việc cũ**: ghi `cskh-log` (context thêm "đã gửi NL5 nghỉ lễ"), case hậu mãi vẫn đẩy / cập nhật
   Sổ Vận Hành kèm dòng `▸ ... đã gửi câu nghỉ lễ, hẹn 2/1`, việc đang phải Telegram cho anh thì vẫn Telegram (kiểm cờ).
3. Câu này **không hứa** hoàn tiền, đền bù, gửi bù, mã giảm, hay giờ cụ thể. Không sửa câu, không thêm ý.
4. **KHÔNG gửi NL5** cho: (a) spam / quảng cáo / người chào hợp tác, booking; (b) tin không phải câu hỏi hay yêu cầu
   (góp ý, lời dặn "lấy đúng mẫu đúng size giúp mình", cảm ơn); (c) khách nói KHÔNG đặt mà có đơn (quy tắc 16/12: không
   nhắn gì, gửi ảnh đơn cho anh); (d) hội thoại đã có nhân viên trả lời sau tin cuối của khách; (e) khách đã được hẹn
   "để shop kiểm tra rồi báo lại bạn ạ" ngay trong hôm đó và chưa nhắn gì mới.
5. Khách **doạ đánh giá 1 sao / khiếu nại sàn / đòi tiền gấp**: vẫn gửi NL5 (1 lần), đồng thời Telegram 1 dòng cho anh
   (tên khách, sàn, mã đơn, nguyên văn), kiểm cờ chống báo trùng.

## 3. Việc CHƯA chốt (hỏi chủ shop trước Tết Âm 2027)

Liệt kê 31/12/2026, chủ shop chưa trả lời. Mục nào anh chốt thì chuyển lên trên, ghi ngày:
1. Hoả tốc đặt trong ngày nghỉ: sàn có tự huỷ / tính giao trễ không → có tắt kênh hoả tốc trong kỳ nghỉ không.
2. Hạn "gửi hàng trước ngày..." của TikTok / Shopee với đơn đặt trong kỳ nghỉ; nghỉ dài có bật Chế độ nghỉ / cài ngày nghỉ trên sàn không.
3. Tin trả lời tự động + thông báo gian hàng báo lịch nghỉ (hiện vẫn là câu chào thường).
4. Yêu cầu trả hàng / hoàn tiền có hạn phản hồi của sàn: ai duyệt khi anh nghỉ dài.
5. Hãng vận chuyển nghỉ Tết: bảng số ngày giao dự kiến cần bản riêng.
6. Nhân viên chat (Customer Service7682) có làm ngày nghỉ không.
7. Ai thay anh quyết việc gấp, ai bật lại PC / đăng nhập lại TikTok (phiên 7 ngày) khi anh đi vắng.
8. Hàng hoàn về kho ngày nghỉ, flash sale / live / duyệt mẫu KOC trong kỳ nghỉ, tồn kho hết giữa kỳ.
