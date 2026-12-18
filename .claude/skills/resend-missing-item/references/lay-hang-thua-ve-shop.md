# Tạo đơn SPX cho shipper qua nhà khách LẤY HÀNG THỪA về shop (chủ shop chốt 18/12/2026)

**Khi nào:** kho gửi trùng / gửi thừa (vd 1 đơn mà khách nhận 2 kiện giống nhau), chủ shop bảo "tạo đơn shipper qua nhà
bạn đó lấy hàng về cho shop". Ngược chiều với gửi bù: **người gửi = khách, người nhận = kho shop**.

*Ca đầu tiên 18/12/2026:* khách TikTok nhận 2 kiện cùng 1 đơn (1 quần), kho gửi trùng. Chủ shop dặn: không thu tiền ship
của khách, tạo xong gửi khách mã đơn để khách ghi lên túi, tạo qua SPX.

## Các bước trên SPX (Chrome vàng, `spx.vn/spx-admin/single-order/create`)

1. **Người gửi:** bấm **"Sổ địa chỉ"** ở mục 1 → **"+ Địa chỉ mới"** → dán `Tên, SĐT, địa chỉ` của khách vào ô Nhập tự động →
   "Tự động điền" → để **TRỐNG** ô "Thiết lập Địa chỉ mặc định" → "Save & Use This Address".
   - ⚠️ **KHÔNG dùng nút "Chỉnh sửa"** ở mục 1: nó sửa thẳng địa chỉ "Sometime" đã lưu và có sẵn tick "Thiết lập mặc định"
     → các đơn gửi bù sau sẽ lấy hàng nhầm ở nhà khách.
   - Làm xong mở lại trang tạo đơn kiểm người gửi mặc định vẫn là Sometime (Số Nhà 1, Ngõ 56/2...).
2. **Người nhận = kho:** `Sometime, <SĐT shop>, Số Nhà 1, Ngõ 56/2, Thôn Thống Nhất, Xã Dương Liễu, Xã Dương Hòa, Hà Nội`.
   Tự động điền hay chọn nhầm tỉnh (từng ra "Tỉnh Vĩnh Long / Xã Lương Hòa") → mở ô Tỉnh/Phường gõ "Dương Hòa", chọn
   **"Xã Dương Hòa Thành phố Hà Nội"**. Đừng chọn mục "Sometime" trong Sổ địa chỉ người nhận — đó là địa chỉ "Trụ Sở Thôn Mai
   Tảo", không phải kho đang lấy hàng.
3. **Sản phẩm:** `Lấy hàng về shop - <mã đơn gốc> - Quần <tên phân loại> <size>`, giá = giá trên đơn, khối lượng 1, SL đúng số kiện thừa.
4. **Không tick COD.** Thanh toán cước: **"Người nhận thanh toán phí"** (shop trả khi nhận, khách không mất gì).
5. Tạo đơn → nhắn khách trong chat sàn: mã vận đơn + nhờ ghi mã lên túi hàng thừa (hoặc giấy dán lên túi) đưa shipper SPX
   + "phí ship shop trả, bạn không mất tiền gì" *(câu Claude soạn 18/12/2026, chủ shop chưa duyệt từng chữ)*.

Không cần ghi Sổ Kho mục gửi bù cho đơn này (không phải hàng đi). Lỗi gửi trùng của kho: chủ shop quyết có ghi
`warehouse_error_log` hay không.
