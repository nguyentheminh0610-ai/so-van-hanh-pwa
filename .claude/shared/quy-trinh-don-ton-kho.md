# Quy trình đơn tồn ở kho ("tối ưu vận hành kho")

> Chủ shop train và chốt 19/12/2026. Bản cho bạn kho đọc/in (2 tờ A4): `sokho-luong-moi/quy-trinh-kho.html`
> (web thật: https://nguyentheminh0610-ai.github.io/so-kho-pyjama/quy-trinh-kho.html). Sửa một bên thì sửa cả bên kia.

**Mục đích (lời chủ shop):** xử lý đơn theo sàn, phải tìm ra nguyên nhân và cho hàng đi theo các đơn còn tồn trên sàn.
Lấy **sàn làm chuẩn**, đối chiếu với phiếu/kiện ở kho và Sổ Kho. **Không cần tra Sapo** (chủ shop hỏi vì sao phải tra,
kiểm lại thì sàn + Sổ Kho là đủ).

## Từ sàn về kho: làm trước khi in đơn mới
1. Xem đơn chưa đi trên sàn (TikTok "Cần gửi", Shopee "Chờ lấy hàng").
2. Chưa chuẩn bị hàng = đơn mới, để in sau cùng.
3. Đã chuẩn bị hàng → đếm phiếu + kiện ở kho, so từng mã. Sàn còn 3 đơn thì kho phải có đủ 3 phiếu chưa đóng hoặc kiện sót.
4. Thấy → đóng, tích đi, giao trước. Không thấy → tra mã trong Sổ Kho:
   - **Đã tích đi:** tìm kỹ ngoài kho (shipper bỏ sót); không có thì hỏi shipper đơn vướng gì, vd phiếu nhàu / thiếu QR
     nên shipper lấy rồi mà kho hãng không xác nhận được.
   - **Chưa tích đi:** phiếu có thể bị rơi → in lại 1 phiếu, đóng. Thấy phiếu cũ thì xé bỏ, tránh gửi 2 lần.
5. Đơn cũ rõ hết nguyên nhân rồi mới in đơn mới; in xong đếm số phiếu so với số đơn.

## Từ kiện ở kho ngược lên sàn: 3 nhóm (chủ shop yêu cầu gộp cho tổng quát)
1. **Phải đi:** sàn còn báo chưa đi, hoặc đơn gửi bù chưa gửi → đóng, tích đi, giao shipper.
2. **Không đi nữa:** đơn huỷ → bóc, kiểm, cất kệ. Sàn báo đã đi mà kiện còn ở kho (nghi in trùng) → để riêng, quản lý
   xác nhận trùng rồi mới cất kệ.
3. **Hàng về:** trả hàng / giao không thành công → tích đơn hoàn, bóc kiểm.

Không tra ra: để riêng, chụp ảnh báo quản lý.

## Khối số đơn đầu trang Sổ Kho (chốt 19/12/2026)
- 2 ô **Chưa xử lý** / **Đã xử lý, chưa đóng**: tổng 2 sàn + từng sàn (chấm cam Shopee, đen TikTok). Để bạn kho ở xa vẫn
  biết sắp phải xử lý bao nhiêu đơn.
- `tools/sync_live_orders.py` đọc Sapo 15 phút/lần, 8h–20h (Task Scheduler "Claude - Don tren san", log
  `logs/don-tren-san.log`), ghi đè 1 dòng bảng `warehouse_live_orders` (SQL `sokho-luong-moi/07-don-tren-san.sql`).
- **Trừ đơn đã tích theo MÃ VẬN ĐƠN, không trừ theo con số**, nên kho tích / shipper quét / job chạy cùng lúc không trừ 2 lần.
  Đơn đã tích mà sàn chưa báo lấy hiện riêng "Đã tích, hãng chưa lấy", để kiện bỏ sót không bị giấu.
- Lệch tạm thời đã biết: đơn vừa in + tích giữa 2 lượt quét vẫn nằm ở "Chưa xử lý" tối đa 15 phút (Sapo chưa trả mã vận
  đơn); hãng lấy hàng thì Sapo trễ thêm thường ~10 phút, ngày sale có thể hơn 1,5 giờ.
- Quá 40 phút không có số mới (trong giờ chạy) → chữ đỏ "số liệu cũ, xem trên sàn".
