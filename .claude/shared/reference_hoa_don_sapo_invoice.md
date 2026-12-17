# Hoá đơn điện tử tự động — Sapo Invoice (TikTok Shop + Shopee)

Lập 17/12/2026, khi chủ shop bảo "vào setup sao cho tự động xuất" hoá đơn cho cả 2 sàn.

## Trạng thái tại 17/12/2026

| Phần | Trạng thái |
|---|---|
| Tờ khai với thuế (hoá đơn máy tính tiền - MTT, hoá đơn bán hàng) | Thuế đã chấp nhận 22/09/2026 |
| Mẫu hoá đơn "SOMETIME - Ban hang MTT", ký hiệu `2C26MST` | Đã lưu, đang sử dụng |
| Tự gửi dữ liệu hoá đơn lên thuế, 20:00 và 23:30, ký Intrust từ xa | Đã lưu, tải lại trang vẫn còn |
| **Tự tạo + phát hành hoá đơn** | **ĐÃ BẬT 17/12/2026**, đã mở lại cấu hình kiểm tra; lúc bật chưa có hoá đơn nào |

Chủ shop đồng ý ô cam kết "Tôi đã biết và đồng ý chịu hoàn toàn trách nhiệm"
trong chat ngày 17/12/2026 ("Đồng ý, bật đi"). Lần sau sửa cấu hình mà Sapo hỏi lại
ô này thì phải hỏi lại chủ shop, không tự tích.

## Giá trị điền ở form tự phát hành (mất form thì điền lại y vậy)

Sapo Invoice > Cài đặt > tự động tạo và phát hành hoá đơn
(`/admin/apps/hoa-don-dien-tu/settings/automatic_invoice_issuance`)

- Ký hiệu `2C26MST`, chi nhánh "Cửa hàng chính", "Không ký số khi phát hành".
- Hoá đơn mới: BẬT, ngày đặt hàng từ 17/12/2026; Trạng thái giao hàng = Đã giao
  hàng **VÀ** Nguồn đơn = Shopee, TikTokShop.
- Hoá đơn điều chỉnh: BẬT cho Đã hủy / Đã hoàn trả một phần / Đã hoàn trả toàn bộ,
  ngày tạo đơn trả từ 17/12/2026, lý do "Khách hủy đơn / trả lại hàng".
- Email kết quả lúc 18:00 cho chủ shop.

Vì sao "Đã giao hàng": hoá đơn lập lúc giao hàng cho người mua, không chờ tiền về.
Vì sao "Không ký số": tự phát hành chỉ hỗ trợ HSM hoặc không ký (hợp lệ với loại MTT);
chữ ký chỉ cần ở bước gửi dữ liệu lên thuế.

## Việc phải nhớ

- **Chữ ký số Intrust hết hạn 22/12/2026.** Hết hạn thì không gửi được dữ liệu lên
  thuế. Gia hạn xong phải nhập serial mới ở Cài đặt > Thiết lập ký số.
- **Số lượng hoá đơn: còn 2.000 (17/12/2026)**, shop giao khoảng 220 đơn/ngày → khoảng 9 ngày.
- Dữ liệu MTT phải gửi thuế **trong ngày**. Hoá đơn phát hành sau 23:30 phải gửi tay.
- Ký hiệu có số năm `26`: đầu 2027 kiểm tra có phải tạo mẫu mới và đổi trong cấu hình không.
- Đơn đặt trước 17/12/2026 **không** được xuất tự động.
- Khách xin hoá đơn có tên/MST: tạo hoá đơn nháp có thông tin đó **trước khi** đơn giao xong.
- Phiếu trả hàng lệch dòng/số lượng với hoá đơn gốc: hệ thống không tự điều chỉnh, làm tay.

## Chưa kiểm chứng

- Chưa có hoá đơn thật nào được phát hành.
- Chưa rõ Intrust có bắt xác nhận trên điện thoại mỗi lần gửi không.
- Sản phẩm trên Sapo đang không có đơn vị tính; chưa rõ có gây lỗi không.

## Thao tác trình duyệt

- Sapo mở ở Chrome Minh (xem [reference_chrome_browsers.md](reference_chrome_browsers.md)).
- App nằm trong iframe khác tên miền: read_page/find/get_page_text không đọc được,
  phải chụp màn hình + bấm toạ độ. Mở thẳng địa chỉ iframe thì bị đòi đăng nhập.
- Các phiên khác dùng chung Chrome: gọi select_browser ngay trước mỗi browser_batch.
- Chụp màn hình bị timeout thường do cửa sổ Chrome đang thu nhỏ.

## Nguồn

- https://help.sapo.vn/xuat-hoa-don-dien-tu-cho-don-tu-san-tmdt-tren-sapo-omniai
- https://help.sapo.vn/thiet-lap-cau-hinh-tu-dong-tao-va-phat-hanh-hoa-don-dien-tu-tren-sapo-omniai
- https://help.sapo.vn/gui-du-lieu-hoa-don-may-tinh-tien-mtt-den-co-quan-thue-cqt-tren-sapo-invoice
- https://sapo.vn/blog/faq-ve-hoa-don-dien-tu-cho-hkd-cnkd-tmdt
