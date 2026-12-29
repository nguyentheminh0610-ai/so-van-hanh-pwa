# Chat Shopee: đọc và trả lời qua Chat Sapo (chốt 29/12/2026)

**Chủ shop chốt 29/12/2026 ~23:00:** "sang bên sapo rep trước vì đã link với shopee rồi". Thay cho cách cũ "mở
banhang.shopee.vn/webchat trên Chrome vàng" trong mọi lượt tự động; phiên do người mở cũng nên đi đường này.

## Vì sao

- Từ 26/12/2026 23:27, MỌI tab do Claude mở vào `banhang.shopee.vn/webchat` đều hiện hộp CAPTCHA kéo mảnh ghép ngay khi
  tải trang. Tab chủ shop tự mở trên cùng Chrome vàng thì không bị hỏi.
- Chủ shop kéo tay chỉ có tác dụng trong ĐÚNG tab đã kéo. Thử 29/12: tab kéo lúc 11h20 tới 23h vẫn dùng được, nhưng tab
  mới mở lúc 17h04 và 23h00 vẫn bị hỏi dù tab đã kéo còn mở ngay bên cạnh. Lượt theo lịch luôn mở tab mới nên không bao
  giờ qua được.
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
