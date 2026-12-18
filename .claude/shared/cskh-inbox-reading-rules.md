# Quy tắc đọc inbox CSKH — không để sót tin (chốt 21/11/2026)

**Lý do:** lượt 21/11/2026 sáng, tôi mở TikTok inbox rồi đọc chữ ngay bằng `get_page_text`. Trang còn đang tải, bộ đếm bên trái hiện "Chưa trả lời 0 / Quá hạn 0", và tôi kết luận inbox trống. Thực tế đang có 9 hội thoại "Chưa trả lời" và 3 "Quá hạn" (khách hỏi size, khách hỏi hàng về, khách báo thiếu hàng). Chủ shop phát hiện từ ảnh chụp màn hình. Chưa đếm đúng thì không được kết luận "0".

## 1. Quy tắc chung (mọi sàn)

- **Số đếm 0 đọc lúc trang vừa mở KHÔNG tin được.** Phải chờ danh sách tải xong (wait ~8 giây), rồi chụp màn hình (`screenshot`, scale 0.6) xác nhận bộ đếm và danh sách có dữ liệu, rồi mới đếm.
- Đếm không chắc (trang trắng, chữ không ra, danh sách trống mà bộ đếm chưa đổi) → coi như CÓ tin, làm tiếp đầy đủ. Không bao giờ báo "0 việc" khi chưa chụp màn hình xác nhận.
- Đừng chỉ dựa vào tab mặc định. TikTok mở ở "Chưa chỉ định"; phải xem thêm "Tất cả" để không sót.

## 2. TikTok Seller Center (inbox)

Cột trái có các bộ đếm: **Chưa trả lời**, **Quá hạn**, **Sắp hết hạn**, **Cấp bách**, **Chưa đọc**. Quy trình:
1. Mở `https://seller-vn.tiktok.com/chat/inbox/current?shop_region=VN`, chờ 8 giây, chụp màn hình.
2. Đọc các bộ đếm "Chưa trả lời" + "Quá hạn" + "Sắp hết hạn". Tổng > 0 → có việc.
3. Mở từng hội thoại đó (`find` theo tên khách rồi click), chờ 3 giây, `get_page_text`. Đọc hết hội thoại trước khi quyết.
4. Hội thoại có nhân viên gõ tay **sau tin cuối của khách** → bỏ qua, không trả lời chồng.
   **Sửa 18/12/2026** (thay dòng cũ "có dòng 'Cuộc trò chuyện đã được chỉ định cho Customer Service…' → bỏ qua"):
   dòng "Cuộc trò chuyện đã được chỉ định cho Customer Service7682" là **dòng hệ thống TikTok tự gắn**, Customer Service7682
   chính là tài khoản shop mà task đang dùng → KHÔNG có nghĩa là có nhân viên đang lo. Lời chào tự động (có icon robot,
   "Câu trả lời tự động từ lời chào mở đầu") cũng không tính là đã trả lời.
   - Khách nào nằm trong "Chưa trả lời" / "Quá hạn" / "Sắp hết hạn" thì **phải mở hội thoại ra đọc**, không quyết bằng dòng
     xem trước ngoài danh sách — dòng xem trước hay hiện dòng hệ thống thay vì câu khách hỏi.
   - Chỉ bỏ qua khi thấy tin **do người gõ** (không phải tin tự động/hệ thống) nằm **sau** tin cuối của khách.
   - **Lý do (sự cố thật 18/12/2026):** khách `lvu_307` (TikTok) hỏi lúc 10:25 "M60 50kg và m60 57kg sz gì thì quần chạm
     gót ạ", dòng xem trước chỉ hiện "đã được chỉ định cho Customer Service7682". Lượt 10:42 thấy khách trong "Chưa trả lời"
     nhưng không mở, không ghi log — bỏ sót ~40 phút, chủ shop phát hiện qua ảnh chụp. Cùng lượt đó `thuy.an1037` có đúng
     dòng này mà vẫn được trả lời → quy tắc cũ làm task xử lý không nhất quán.
   - Khách hỏi size cho **nhiều người** trong 1 tin (vd 2 bộ số đo) → trả lời size cho **từng người**, đừng gộp 1 size.

## 3. Shopee webchat

- Danh sách có bộ lọc **"Chưa phản hồi (N)"**. Chờ tải xong rồi đọc số N trong chữ trang. N > 0 → mở từng hội thoại có tin cuối là của khách.
- Hội thoại có dòng "Cuộc trò chuyện đã kết thúc tự động" và tin cuối **của shop do người/task gõ** → không cần xử lý.
  **Sửa 15/12/2026** (thay dòng cũ "tin cuối của shop/hệ thống → không cần xử lý"): "Đã đóng" KHÔNG có nghĩa là đã trả lời. Chat
  Shopee của shop chạy "Chế độ Chăm sóc Khách hàng" nên **Shopee tự đóng mọi hội thoại** sau một lúc không ai nhắn, kể cả khách
  chưa được ai trả lời (chỉ có "Phản hồi tự động" + dòng hệ thống "... đã tham gia cuộc trò chuyện"). Tin trả lời tự động và dòng
  hệ thống **không tính là shop đã trả lời** → tin cuối thật sự là của khách thì vẫn phải xử lý (bấm "Khởi động lại cuộc hội
  thoại" trước khi gõ).
- **Task TUYỆT ĐỐI KHÔNG bấm kết thúc / đóng cuộc trò chuyện trên Shopee** (chủ shop chốt 15/12/2026: anh cần vào xem ai chưa
  được trả lời để trả lời hộ, như bên TikTok). Hội thoại không trả lời được → để nguyên + ghi `cskh-log`. Việc Shopee tự đóng
  là cài đặt của tài khoản, chủ shop quyết có đổi hay không. Chi tiết:
  [cskh-train-15-12.md](../skills/size-consultation/references/cskh-train-15-12.md) mục F.
- Click vào danh sách có thể không đổi khung chat ngay; kiểm tra tên trong header bằng `screenshot`/`zoom` trước khi trả lời. Nếu không mở được → ghi rõ "chưa mở được" vào báo cáo, không báo "đã xử lý".

## 4. Khi không đọc được

Không đọc được số đếm, không mở được hội thoại, hoặc tên trong header không khớp → KHÔNG trả lời khách, KHÔNG báo "trống". Ghi vào báo cáo: "chưa kiểm được: <nền tảng> <tên khách>", và báo Telegram 1 dòng nếu lượt là lượt tự động.

Liên quan: [.claude/skills/size-consultation/SKILL.md](../skills/size-consultation/SKILL.md), [.claude/skills/resend-missing-item/references/resend-collect-verify.md](../skills/resend-missing-item/references/resend-collect-verify.md).
