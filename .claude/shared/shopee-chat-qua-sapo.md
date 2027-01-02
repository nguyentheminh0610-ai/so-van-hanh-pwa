# Chat Shopee: webchat Chrome vàng trước, dính CAPTCHA thì qua Chat Sapo (chốt 29/12/2026)

**Chủ shop chốt 29/12/2026:** ~23:00 "sang bên sapo rep trước vì đã link với shopee rồi"; ~23:30 "e sử dụng song song
luôn". Tức là dùng cả hai đường:

1. **Thử webchat Shopee trên Chrome vàng trước** (đủ khung đơn hàng, sticker, ảnh, bộ lọc "Chưa phản hồi").
2. **Thấy hộp CAPTCHA thì không kéo, đóng tab, sang Chat Sapo** làm phần Shopee của lượt đó. Sau một lần dính thì 2 giờ
   sau mới thử webchat lại (cờ `C:\sokho\cskh-log\shopee-captcha-state.txt`).

## Kết quả thử đêm 29/12/2026 (bổ sung ~23:30, sửa kết luận "xác minh gắn theo từng tab" ghi lúc 23:00)

- **Chrome vàng:** sau khi chủ shop kéo tay 1 lần (~23:10), tab cũ tải lại vẫn vào được và tab MỚI mở lúc 23:28 cũng vào
  thẳng, mở khách có thẻ sản phẩm không bị hỏi. Tức là một lần kéo mở được cho cả Chrome vàng trong một khoảng thời
  gian, không phải chỉ đúng tab đã kéo.
- **Khoảng đó không dài và chưa đo được:** lần kéo 11h20 thì tới 17h04 tab mới đã bị hỏi lại (tab đã kéo để nguyên không
  tải lại thì vẫn dùng được tới 23h). Lượt tự động ghi mỗi lần thử vào `C:\sokho\cskh-log\shopee-captcha-history.txt`
  (`... ok` / `... captcha`) để đo dần.
- **Chrome Minh:** đã đăng nhập Shopee, nhưng tab mới vẫn bị hỏi (2 lần liền) dù tab bên cạnh vừa được kéo. Không mở
  webchat Shopee trên Chrome Minh.
- **Chưa biết vì sao hai Chrome khác nhau,** và chưa biết tab chủ shop tự mở lúc Chrome vàng đang "hết hạn" có bị hỏi
  không (lần thử "Không hiện" sáng 29/12 có thể rơi đúng lúc lần kéo tối 28/12 còn hiệu lực). Chủ shop thử: buổi sáng
  chưa kéo gì, tự mở tab chat mới trên Chrome vàng, bấm 1 khách có thẻ sản phẩm xem có hộp không.

## Đã đo 30/12/2026 đến 02/01/2027 (ghi 02/01/2027, số lấy từ `shopee-captcha-history.txt`)

- **Một lần kéo ở Chrome vàng giữ chưa tới 3 tiếng.** Chủ shop kéo ~23:10 ngày 29/12, 23:28 tab mới vào được, tới 02:07
  ngày 30/12 tab mới đã bị hỏi lại.
- **Không ai kéo thì dính liên tục:** từ 02:07 ngày 30/12 tới 06:05 ngày 02/01, mọi lần thử (2 giờ/lần, hơn 30 lần) đều
  hiện hộp. Suốt mấy ngày đó Shopee chạy hẳn qua Sapo, khách vẫn được trả lời.
- **Chrome Minh (thử lại 02/01 00:47):** trang danh sách tải bình thường, bấm vào một hội thoại mới hiện hộp. Chủ shop kéo
  xong thì dùng được như Chrome vàng.
- **Sáng 02/01 (~08:56) chủ shop kéo cả 2 Chrome:** cả hai vào được, gửi được chữ và ảnh bảng size.
- **Nhưng lần kéo đó chỉ cứu tab đã kéo:** 09:04 (8 phút sau, tab đã kéo vẫn đang mở) lượt theo lịch mở tab MỚI trên
  Chrome vàng thì lại bị hỏi, 11:24 và 13:24 cũng vậy. Tức là kết quả đêm 29/12 ("kéo 1 lần thì tab mới cũng vào được")
  không lặp lại; không trông vào việc chủ shop kéo để lượt theo lịch dùng được webchat.
- **Vì vậy:** nhánh Sapo là đường chính của lượt theo lịch. Webchat chỉ dùng được trong đúng phiên chủ shop vừa kéo
  (phiên gọi tay); lúc đó tranh thủ làm việc Sapo chưa làm được (gửi ảnh bảng size cho khách đã xin).
- **Sapo báo lỗi tin lặp (thấy 02/01, khách `b5vu1dsqca`):** gửi lại đúng nguyên văn một câu đã gửi cho khách đó thì dưới
  bong bóng hiện chữ đỏ `error_business: The message contains repetitive content...` và "Chưa gửi được", tin KHÔNG tới
  khách (khách này chờ từ 23:38 ngày 1/1 tới 08:57 ngày 2/1). Gặp chữ đỏ này thì làm như quy tắc tin lặp chốt 16/12: thêm
  vài chữ nêu rõ ngữ cảnh hoặc đổi cách viết giữ nguyên ý (vd thêm "bạn nam cao 1m71, 70kg" vào đầu câu) rồi gửi lại, và
  kiểm có dòng "Được gửi bởi: Thế Minh" mới coi là đã gửi.
- **Gửi ảnh trên webchat Shopee:** trang có 3 ô tải file ẩn theo thứ tự tài liệu, ảnh, video. Ô thứ nhất không nhận
  `.jpg` (tải vào không hiện gì); dùng ô thứ HAI (`accept="image/png,image/jpeg,image/jpg"`). Ảnh hiện ở khung chờ phía
  trên ô nhập, gõ chữ rồi Enter thì ảnh và chữ đi cùng lúc.

Phần dưới là cách làm ở nhánh Sapo.

## Vì sao

- Từ 26/12/2026 23:27, MỌI tab do Claude mở vào `banhang.shopee.vn/webchat` đều hiện hộp CAPTCHA kéo mảnh ghép ngay khi
  tải trang. Tab chủ shop tự mở trên cùng Chrome vàng thì không bị hỏi.
- Thử 29/12: tab kéo lúc 11h20 tới 23h vẫn dùng được, nhưng tab mới mở lúc 17h04 và 23h00 vẫn bị hỏi dù tab đã kéo còn
  mở ngay bên cạnh. Lượt theo lịch luôn mở tab mới nên cứ hết hiệu lực của lần kéo là dính (xem mục kết quả thử ở trên).
- Claude không được kéo CAPTCHA và không được tìm cách lách. Hậu quả ngày 29/12: khách Shopee chờ 2,5 đến 9 tiếng.
- Chat Sapo (Chat OmniAI) nối với Shopee qua cổng chính thức của sàn nên không có CAPTCHA. 29/12 22:58 gửi thử thành công
  (khách `huyen739`), 13 hội thoại Shopee trong ngày về đủ. Trước đó tin Shopee không về Sapo từ 28/04 tới sáng 29/12.

## Cách làm

1. Chrome Minh, deviceId `40800ac7-074b-4077-be62-257ed7e08ef7`. Gọi `select_browser` RIÊNG ngay trước MỖI
   `browser_batch`: chọn xong chỉ chắc cho 1 lệnh kế tiếp, lệnh sau hay nhảy về Chrome vàng và báo "Tab ... is not in
   Claude's tab group" (chọn lại rồi chạy lại, không phải mất tab).
2. Mở `https://sometime-official.mysapo.net/admin/apps/social-channel`. Hộp "Cảnh báo: Tài khoản của bạn có thể hoạt động
   không ổn định" → bấm X. KHÔNG bấm "Cấp quyền" (việc của chủ shop).
3. Góc trên phải "Đã chọn N trang" → bỏ "Chọn tất cả" → tích trang `SOMETIME` có biểu tượng Shopee màu cam → "Chọn".
4. Danh sách bên trái xếp theo giờ tin cuối. Dòng xem trước bắt đầu bằng "↰ Thế Minh:" là shop vừa trả lời qua Sapo.
   **Không dùng bộ lọc "Trạng thái trả lời → Chưa trả lời"**: tin shop trả lời từ app Shopee thì Sapo vẫn tính là chưa trả
   lời (29/12 lọc ra 999+). Phải mở từng hội thoại mới biết ai nhắn cuối.
5. Đọc bằng chụp màn hình (`get_page_text` trả rỗng ở trang này). Bong bóng xanh bên phải = shop, trắng bên trái = khách.
   "Sometime chào bạn, nhân viên tư vấn sẽ phản hồi ngay ạ!" là trả lời tự động, không tính là shop đã trả lời.
6. Gửi: kiểm tên khách ở đầu khung chat → bấm ô "Nhập tin nhắn" → gõ → Enter → chụp lại, thấy bong bóng mới kèm "Được gửi
   bởi: Thế Minh" mới tính là đã gửi.

## Sapo chưa làm được / chưa thử (ghi cskh-log, không đoán)

- Không có khung đơn hàng của Shopee (trạng thái, lý do huỷ, hành trình kiện). Khung "Đơn hàng" bên phải của Sapo có lúc
  hiện đơn + trạng thái (vd "Hoàn thành"), có lúc trống. KHÔNG bấm "Cập nhật" ở đó: nó đồng bộ đơn của cả gian.
- Chưa thử gửi ảnh (bảng size), voucher, sticker đóng chat hậu mãi.
- Lượt tự động nhớ mốc đã xem ở `C:\sokho\cskh-log\sapo-shopee-last-check.txt` để lần sau chỉ mở hội thoại mới hơn mốc.

## Khi Sapo mất kết nối Shopee

Dấu hiệu: không còn trang SOMETIME (Shopee) trong "Chọn trang hiển thị"; hộp cảnh báo ghi trang Shopee "Không đủ quyền" /
"Chưa kết nối"; hoặc ban ngày mà hội thoại Shopee mới nhất cũ hơn 24 giờ. Khi đó chủ shop phải kết nối lại (Cấu hình →
Quản lý trang → Kết nối → Shopee); Claude không tự cấp quyền.

Prompt lượt tự động (`C:\Users\Admin\.claude\scheduled-tasks\cskh-inbox-day\SKILL.md`, khối `SHOPEE-QUA-SAPO`) đã viết
theo đúng file này. Chủ shop báo webchat Shopee hết CAPTCHA hẳn thì xoá khối đó và đánh dấu file này là lịch sử.
