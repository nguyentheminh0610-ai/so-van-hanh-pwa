# Kịch bản NGHỈ LỄ (kho nghỉ, chủ shop nghỉ) — dùng chung cho mọi task nhắn khách

Chủ shop chốt **31/12/2026** (tối trước kỳ nghỉ Tết Dương lịch): "mai a nghỉ lễ... báo khách hiện là ngày nghỉ nên mọi thứ
sẽ chậm và chưa xử lý ngay được; kho hàng nghỉ nguyên ngày 1/1 nên các đơn hàng sẽ để sang ngày 2/1, cụ thể tầm chiều 2/1
đơn sẽ được đi **bao gồm cả đơn hoả tốc**; các case em không trả lời được thì làm 1 kịch bản trả lời báo và xin khách thêm
thời gian vì 1/1 nghỉ Tết Dương".

Câu NL1–NL5 do Claude soạn theo đúng ý trên, chủ shop **chưa đọc duyệt từng chữ** (anh sửa câu nào thì sửa thẳng ở đây,
ghi ngày). File này sẽ dùng lại cho **Tết Âm lịch 2027** (mùng 1 = 06/02/2027, nghỉ dài hơn): chỉ cần sửa bảng "Kỳ nghỉ"
và chữ ngày trong các câu.

## Kỳ nghỉ đang áp dụng

**⛔ HIỆN KHÔNG CÓ KỲ NGHỈ NÀO ÁP DỤNG (ghi 02/01/2027).** Kỳ Tết Dương lịch 2027 **ĐÃ KẾT THÚC 02/01/2027**: task sau lễ
`sau-nghi-le-tet-duong-0201` đã xoá khối `NGHI-LE` khỏi 3 prompt (`cskh-inbox-day`, `resend-create-1500`,
`resend-finalize-1545`; bản sao lưu ở `C:\sokho\cskh-log\backup-task-20270102\`). Mọi task làm như ngày thường, KHÔNG gửi
câu NL1–NL5. **Còn sót 1 việc:** tin nhắn tự động Shopee CHƯA đổi về câu ngày thường, vì 02/01 08:30 webchat Shopee trên
Chrome vàng hiện CAPTCHA kéo thanh trượt (task không kéo CAPTCHA); ai đổi xong thì xoá câu này, ghi ngày. Dòng trong bảng dưới giữ lại làm lịch sử và làm mẫu cho kỳ sau (Tết Âm 2027).

| Kỳ nghỉ (ĐÃ KẾT THÚC) | Hiệu lực từ | Đến hết | Kho nghỉ | Đơn đi lại | Lý do nói với khách |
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
  ngày {B} nhận được ạ. Đây là thời gian dự kiến theo thực tế giao hàng của shop, thỉnh thoảng vẫn có trường hợp đặc biệt bên vận chuyển giao chậm hoặc gặp lỗi nên có thể lâu hơn ạ. Shop luôn cố gắng để đơn đến tay bạn trong thời gian sớm nhất ạ."
- **NL2 — chưa đặt, hỏi đặt bây giờ bao giờ nhận / có kịp không** (thay A2, A3; chưa biết khu vực thì vẫn hỏi A1 trước):
  > Dạ ngày 1/1 kho bên mình nghỉ Tết Dương lịch nên đơn đặt bây giờ shop sẽ gửi đi vào chiều ngày 2/1, bạn ở {khu_vuc} thì dự kiến khoảng ngày {A} đến ngày {B} nhận được ạ. Đây là thời gian dự kiến theo thực tế giao hàng của shop, thỉnh thoảng vẫn có trường hợp đặc biệt bên vận chuyển giao chậm hoặc gặp lỗi nên có thể lâu hơn ạ. Shop luôn cố gắng để đơn đến tay bạn trong thời gian sớm nhất ạ.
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

---

## 4. Lịch của SÀN dịp Tết Dương 2027 (đọc bài gốc 31/12/2026)

Nguồn: Shopee Uni "Bản tin Tết Dương lịch 2027" (banhang.shopee.vn/edu/article/29014, đăng 14/12/2026) và TikTok Shop Academy
"Thời gian xử lý đơn hàng dịp Tết Dương lịch 2027" (knowledge_id=1400643193587476, cập nhật 18/12/2026). Nội dung 2 bài
nằm trong ảnh, Claude đọc bằng ảnh chụp màn hình.

**TikTok Shop** (01/01 là ngày lễ, không tính ngày làm việc):

| Đơn tạo ngày | Tạo trước 18h → phải gửi không trễ hơn | Tạo sau 18h → phải gửi không trễ hơn |
|---|---|---|
| 31/12/2026 | 31/12 | 02/01 |
| 01/01/2027 | 02/01 | 02/01 |
| 02/01/2027 | 02/01 | 04/01 |
| 03/01/2027 | 04/01 | 04/01 |

Không gia hạn cho đơn đặt trước (pre-order) và đơn người bán tự vận chuyển. Không hoạt động thì bật **Chế độ Nghỉ lễ**.

**Shopee** (SPX nghỉ lấy / giao / trả hàng ngày 01/01, chạy lại 02/01; GHN, Viettel Post, Best chạy nhưng thiếu người):

| Kênh | Quy định |
|---|---|
| Nhanh | Đơn 31/12 trước 14h: bàn giao trong 31/12. Đơn 31/12 từ 14h và đơn 01/01: hạn bàn giao **02/01** (quá 05–06/01 bị huỷ) |
| **Hoả tốc** | **Thời hạn xử lý như ngày thường, KHÔNG gia hạn.** SPX Instant vẫn chạy 01/01 (thiếu người) |
| Trong ngày | Không phát sinh đơn từ 14h 31/12 đến 13h59 01/01 |

**Hệ quả với lịch của shop (kho nghỉ 01/01, đi lại chiều 02/01):**
- Đơn thường của cả 2 sàn: khớp, nhưng **toàn bộ đơn từ tối 31/12 + 01/01 + đơn 02/01 trước 18h (TikTok) phải bàn giao hết
  trong ngày 02/01**, không thì tính gửi trễ.
- **Hoả tốc Shopee đặt ngày 01/01 không được gia hạn** → kho nghỉ thì đơn trễ / bị huỷ. Phải tắt kênh hoả tốc trong ngày kho
  nghỉ (việc của chủ shop, xem checklist).

## 5. KHUNG tin nhắn nghỉ lễ (điền ngày cho từng kỳ, dùng lại cho Tết Âm)

Biến: `{LE}` tên kỳ nghỉ · `{NGHI}` ngày kho nghỉ · `{DI}` ngày giờ đơn đi lại · `{HEN}` ngày shop xử lý lại việc tồn ·
`{A}`–`{B}` ngày nhận dự kiến · `{khu_vuc}`.

| Mã | Dùng khi | Khung câu |
|---|---|---|
| K1 | Đơn chưa đi: giục giao, hỏi bao giờ gửi | Dạ {NGHI} kho bên mình nghỉ {LE} nên đơn của bạn sẽ được gửi đi vào {DI} ạ. Shop sẽ note cho kho ưu tiên gửi đơn của bạn trước, bạn thông cảm giúp shop nhé ạ. |
| K2 | Chưa đặt: đặt bây giờ bao giờ nhận, có kịp không | Dạ {NGHI} kho bên mình nghỉ {LE} nên đơn đặt bây giờ shop sẽ gửi đi vào {DI}, bạn ở {khu_vuc} thì dự kiến khoảng ngày {A} đến ngày {B} nhận được ạ. Đây là thời gian dự kiến theo thực tế giao hàng của shop, thỉnh thoảng vẫn có trường hợp đặc biệt bên vận chuyển giao chậm hoặc gặp lỗi nên có thể lâu hơn ạ. Shop luôn cố gắng để đơn đến tay bạn trong thời gian sớm nhất ạ. |
| K3 | Hoả tốc | Dạ {NGHI} kho bên mình nghỉ {LE} nên đơn hoả tốc cũng sẽ được gửi đi vào {DI} ạ, bạn thông cảm giúp shop nhé ạ. |
| K4 | Gửi bù: dòng ngày đi | (tin gửi bù như thường) + đơn sẽ được gửi đi vào {DI} do {NGHI} kho nghỉ {LE} ạ. |
| K5 | Case chưa trả lời được (1 lần / khách / kỳ nghỉ) | Dạ shop đã nhận được tin nhắn của bạn rồi ạ. {NGHI} bên mình nghỉ {LE} nên chưa xử lý ngay được, bạn cho shop xin thêm thời gian, sang {HEN} shop sẽ kiểm tra và phản hồi bạn sớm nhất ạ. Mong bạn thông cảm giúp shop nhé ạ. |
| K6 | **Chưa duyệt:** khách cần hàng TRƯỚC Tết (Tết Âm) | Dạ bạn ở {khu_vuc} thì đặt trước {hạn chót theo vùng} là kịp nhận trước Tết ạ. Sau mốc đó shop vẫn nhận đơn nhưng sẽ gửi từ {DI} ạ. |
| K7 | **Chưa duyệt:** tin TỰ ĐỘNG cài trên sàn | xem mục 6 |

NL1, NL2, NL3, NL5 ở mục 1–2 chính là K1, K2, K3, K5 đã điền cho Tết Dương 2027.

## 6. Tin nhắn TỰ ĐỘNG trên sàn (bản nháp 31/12/2026, chủ shop chưa duyệt, chưa cài)

Chủ shop 31/12/2026: "tin nhắn thông báo tự động của các sàn cũng là 1 thứ cần làm... gần Tết khách quan tâm nhất là thời gian
giao hàng có kịp không, nên tin tự động Tết Âm phải có **thông tin hoạt động của shop** và **thời gian giao hàng tổng quan
cho các vùng**".

**Tết Dương 2027 (ngắn):**
> SOME.TIME chào bạn ạ. Ngày 1/1 kho bên mình nghỉ Tết Dương lịch, các đơn đặt từ tối 31/12 và trong ngày 1/1 sẽ được gửi đi vào chiều 2/1, gồm cả đơn hoả tốc. Shop vẫn trả lời tin nhắn, riêng việc cần kiểm kho hoặc đổi trả shop sẽ xử lý từ ngày 2/1. Mong bạn thông cảm giúp shop ạ.

**Tết Âm 2027 (khung, mùng 1 = 06/02/2027):**
> SOME.TIME chào bạn ạ, shop gửi bạn lịch Tết:
> - Shop nhận đơn và trả lời tin nhắn xuyên Tết. Kho nghỉ từ {dd/mm} đến hết {dd/mm}.
> - Đơn đặt trước {giờ} ngày {dd/mm}: shop gửi đi trước Tết. Đơn đặt sau đó: shop gửi từ ngày {dd/mm}.
> - Muốn nhận TRƯỚC Tết, bạn đặt trước: Hà Nội {dd/mm}, miền Bắc {dd/mm}, miền Trung {dd/mm}, miền Nam {dd/mm}.
> - Sau Tết, thời gian nhận dự kiến kể từ ngày gửi: Hà Nội {..} ngày, miền Bắc {..} ngày, miền Trung và miền Nam {..} ngày.
> - Đổi trả, kiểm tra đơn: shop xử lý lại từ ngày {dd/mm}.

Các mốc "đặt trước ngày nào thì kịp Tết" chỉ điền được khi 2 sàn ra bản tin Tết Âm (lịch nghỉ của J&T, SPX), thường khoảng
giữa tháng 1. Giới hạn ký tự của ô tin tự động trên từng sàn: chưa kiểm.

## 7. CHECKLIST chủ shop làm để vào kỳ nghỉ

**Trước kỳ nghỉ (chủ shop):**
1. Chốt với Claude: ngày kho nghỉ, ngày giờ đơn đi lại, ngày anh xử lý lại việc tồn → Claude điền bảng "Kỳ nghỉ" + 3 khối `NGHI-LE`.
2. Đọc bản tin nghỉ lễ của 2 sàn (hạn bàn giao, kênh nào không gia hạn).
3. **Tắt kênh Hoả tốc** (Shopee và TikTok) trong các ngày kho nghỉ; nghỉ dài thì cân nhắc Chế độ Nghỉ lễ (TikTok) / Chế độ Tạm nghỉ (Shopee).
4. Cài **tin nhắn tự động** 2 sàn theo mục 6, ghi ngày gỡ.
5. Sổ Kho → Lương → "Ngày đặc biệt": đánh dấu các ngày lễ (đặt trước được từ 31/12/2026).
6. Đăng nhập lại TikTok Seller trên Chrome vàng ngay trước kỳ nghỉ (phiên chỉ sống 7 ngày) rồi bấm `Da dang nhap lai TikTok.bat`; kiểm Shopee ở Chrome vàng, Chrome Minh và Chrome riêng tải file; kéo CAPTCHA webchat Shopee.
7. Kiểm thẻ voucher 10k trên TikTok còn hạn (31/12/2026 tab Voucher chỉ còn thẻ "Giảm 5%", 2 case hàng lỗi bị kẹt).
8. Duyệt hết phiếu gửi bù đang chờ, xử lý yêu cầu trả hàng sắp hết hạn sàn.
9. Dặn kho: ngày đi làm lại phải bàn giao hết đơn dồn trong ngày (hạn của sàn).
10. Chỉ định người quyết việc gấp và người bật lại PC / đăng nhập lại khi anh vắng.
11. Để PC cắm điện, không tắt app Claude, không đóng 2 Chrome.

**Trong kỳ nghỉ (tự động):** CSKH trả lời theo file này; watchdog báo Telegram khi CSKH ngừng; tin 23:30 gom các khách chưa
trả lời được.

**Sau kỳ nghỉ:** gỡ tin tự động, bật lại hoả tốc, xử lý danh sách khách đã hẹn `{HEN}` (tin 23:30 + tab Hậu mãi), Claude gỡ
ngày trong 3 khối `NGHI-LE`.

## 8. VIỆC SAU KỲ NGHỈ + cách đặt lịch (chủ shop chốt 31/12/2026, dùng lại cho Tết Âm)

Chủ shop 31/12/2026: "set lịch sau lễ cần làm những gì thì làm luôn ngày làm việc tiếp theo" và "lưu lại phần này để sắp tới
là Tết Âm làm, anh không cần nói lại". Nghĩa là: **mỗi lần cài kỳ nghỉ, Claude TỰ đặt luôn 1 task chạy 1 lần vào 08:30 sáng
ngày làm việc đầu tiên sau kỳ nghỉ**, không chờ chủ shop nhắc.

**Nguyên tắc trong kỳ nghỉ (chủ shop 31/12/2026):** "tin nhắn tự động đỡ em 1 phần, còn đâu em vẫn trả lời tư vấn như hàng
ngày, không nghỉ". Tin tự động chỉ báo trước lịch nghỉ; CSKH vẫn trả lời đủ. **Không bật "Trợ giúp AI" / chatbot của sàn**
(chủ shop: "em setup tin nhắn tự động thôi, không bật AI").

**Tin tự động cài ở đâu:**
- **Shopee:** tab webchat → ảnh đại diện góc trên phải → "Trợ lý Chat" → thẻ "Tin nhắn tự động" → "Bắt đầu" → tab "Tin nhắn
  tự động của Shop" → bút chì ở "Tin nhắn tự động tiêu chuẩn" (tối đa 500 ký tự). Câu ngày thường để đổi lại sau lễ:
  "Sometime chào bạn, nhân viên tư vấn sẽ phản hồi ngay ạ!". Đừng gõ thẳng URL trang chủ Kênh Người Bán ở tab mới: 31/12/2026
  bị Shopee chặn bằng trang "xác minh lưu lượng".
- **TikTok:** lời chào tự động nằm trong "Trợ giúp AI" (Chat → biểu tượng robot), không bật riêng được → KHÔNG cài. Trang
  Cài đặt chat → "Giờ làm việc" có tự động phản hồi ngoài giờ làm việc, chưa dùng thử.
- Tết Dương 2027: Shopee đã cài 31/12/2026 ~20:40 (câu ở mục 6); TikTok không cài.

**Task sau lễ làm gì** (bản Tết Dương: task app `sau-nghi-le-tet-duong-0201`, chạy 1 lần 02/01/2027 08:30; Tết Âm thì chép
prompt đó, đổi ngày):
1. Đổi tin tự động Shopee về câu ngày thường.
2. Xoá khối `NGHI-LE` trong 3 prompt (`cskh-inbox-day`, `resend-create-1500`, `resend-finalize-1545`), có sao lưu; sửa bảng
   "Kỳ nghỉ đang áp dụng" ở đầu file này thành đã kết thúc; commit, push.
3. Gom từ `C:\sokho\cskh-log\` danh sách khách đã hẹn "sang ngày {HEN} shop kiểm tra" (context có "NL5").
4. Kiểm phiên đăng nhập Chrome riêng tải file, CSKH còn chạy không, phiếu gửi bù đang chờ duyệt.
5. Gửi chủ shop 1 tin Telegram: kết quả 1–2, danh sách khách ở 3, và việc anh tự làm: bật lại Hoả tốc, dặn kho bàn giao hết
   đơn dồn trong ngày (hạn của sàn, mục 4), các vụ đang chờ trong Sổ Vận Hành, trang nào mất phiên.

Task sau lễ KHÔNG nhắn khách (việc đó của task CSKH) và không tự bật lại Hoả tốc (cài đặt vận chuyển do chủ shop tự bật / tắt).

**Trình tự cài 1 kỳ nghỉ (Claude làm khi chủ shop báo lịch nghỉ):** điền bảng "Kỳ nghỉ" + câu K1–K5 → chèn khối `NGHI-LE`
vào 3 prompt → cài tin tự động Shopee (chủ shop duyệt câu) → ghi Ngày đặc biệt trên Sổ Kho (bảng `warehouse_special_days`,
loại `le`) → kiểm đăng nhập 2 sàn + CAPTCHA → đặt task sau lễ → báo chủ shop các việc phải tự tay làm (mục 7).
