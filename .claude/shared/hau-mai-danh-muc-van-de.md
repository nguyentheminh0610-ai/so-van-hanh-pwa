# Danh mục vấn đề hậu mãi — nhãn "case này thuộc gì" trên Sổ Vận Hành

**Bản đề xuất 17/12/2026 — CHỜ CHỦ SHOP DUYỆT.** Chủ shop yêu cầu (17/12/2026, khi xem 2 case giao thiếu
`587731593815099036` an.le2k7 và `587764338705990669` thaiung000): "cần thêm danh mục các vấn đề chia theo các mục
trong hậu mãi, ví dụ case này thuộc thiếu hàng? trả hàng? lỗi sp... để anh nhìn là rõ case này thuộc gì". Web đang
hiện nhãn theo bảng này (mã nguồn: `CSKH_CATALOG` trong `cskh.js`); anh sửa tên/nhóm thì sửa cả 2 chỗ.

## Nguyên tắc

- **Chủ shop chốt 17/12/2026 (lần 2):** nhãn **nằm trong từng kênh của thẻ** (Chat / Đánh giá / Trả hàng, và dòng "Gửi bù" nếu
  đơn có phiếu), KHÔNG gom chung ở đầu thẻ. Mỗi kênh = 1 dòng: `<Kênh> <ngày> · <Nhóm · Mục> · <lý do chi tiết theo đúng lời khách>`.
  Ví dụ: `Chat Hôm qua · Lỗi kho · Giao thiếu · Khách nói: thiếu 1 quần Shin 02 M, đã gửi ảnh`.
- **Lý do chi tiết là bắt buộc** và lấy từ tin nhắn / lời ghi thực tế của khách: chat → `evidence`; trả hàng → `customer_note`
  (không có thì lý do sàn `reason`); đánh giá → `content`. Task ghi `evidence` / `action_note` thành câu cụ thể
  ("thiếu 1 quần Shin 02 M", "giao nhầm caro hồng thay vì Shin XXL"), không ghi chung chung "khách khiếu nại".
- **1 thẻ có thể mang NHIỀU nhãn** (mỗi kênh có nhãn riêng), mỗi nhãn = `<Nhóm> · <Mục>`. Ví dụ an.le2k7: kênh Gửi bù
  `Lỗi kho · Giao thiếu`, kênh Trả hàng `Yêu cầu sàn · Chỉ hoàn tiền (đã đóng)`, kênh Đánh giá `Đánh giá · 1–3★`.
- Nhãn **Nhóm 1–2 (lỗi shop)** là thứ quyết định nút Ghi Sổ Kho; Nhóm 3 không ghi lỗi; Nhóm 4 là trạng thái yêu cầu
  trên sàn (đi kèm, không thay cho nhóm lỗi). Thẻ nào không rõ thì để `Khác · Chưa phân loại`, task phải bổ sung.
- Nhãn lấy từ dữ liệu task đã ghi: `shop_error_kind`, `case_type`, `action_type`, dòng `⚑ yc=` (loại yêu cầu sàn),
  `stars`. Không có cột mới.

## Bảng danh mục (đề xuất)

| Nhóm | Mục | Mã trong dữ liệu | Ghi Sổ Kho? |
|---|---|---|---|
| **1. Lỗi kho (kho vận)** | Giao thiếu | `shop_error_kind=giao_thieu` / phiếu gửi bù | lỗi kho · `giao_thieu` |
| | Giao nhầm (sai mẫu / màu / size) | `shop_error_kind=giao_nham` | lỗi kho · `giao_nham` |
| | Đóng gói hỏng / móp / ướt | `insight_tag` chứa `dong-goi` | lỗi kho |
| | Giao chậm / vận chuyển | `insight_tag` chứa `giao-cham`, lý do "Chưa nhận được hàng" | không (lỗi sàn/ship) |
| **2. Lỗi sản phẩm (NCC)** | Rách / lỗ / tuột chỉ / bung keo | `shop_error_kind=san_pham_loi` | lỗi sản phẩm |
| | Bẩn / ố / phai màu | `shop_error_kind=san_pham_loi` | lỗi sản phẩm |
| | Thiếu phụ kiện (dây rút, tag mác) | `shop_error_kind=san_pham_loi` | lỗi sản phẩm |
| | Khác mô tả / chất lượng kém (khách nói chung chung) | lý do sàn "không khớp mô tả", "chất lượng kém" chưa có bằng chứng | anh xác minh rồi mới chọn |
| **3. Khách tự thay đổi (không lỗi shop)** | Đổi size | `case_type=doi_size` | không |
| | Đổi mẫu / màu | `case_type=doi_size` (ghi chú "đổi mẫu") | không |
| | Đổi ý / đặt nhầm | lý do sàn "Đổi ý", "Đặt sai kích cỡ" | không |
| | Trả cả đơn để đặt lại | `⚑ huong=tra_hang` | không (nhưng vẫn giữ nhãn lỗi kho nếu có) |
| **4. Yêu cầu trên sàn** | Chỉ hoàn tiền (giữ hàng, đòi tiền; không tính mẫu KOC sàn tự hoàn và đơn khách huỷ trước khi nhận, chốt 24/12/2026) | `⚑ yc=chi_hoan_tien`, trừ `ghi=hang-mau-KOC` / `ghi=huy-giao` | — |
| | Trả hàng và hoàn tiền | `⚑ yc=tra_hang_hoan_tien` | — |
| | Đòi hoàn tiền giữ hàng (qua chat) | `case_type=hoan_tien_giu_hang` | — |
| | Tranh chấp / khiếu nại | `action_type=tranh_chap` | — |
| **5. Đánh giá** | 1–3★ | `stars ≤ 3` | theo nội dung |
| | 4–5★ có nhắc vấn đề | `action_type=danh_gia_van_de` | theo nội dung |
| **6. Khác** | KOC xin mẫu, hỏi chung, chưa phân loại | `case_type=khac` / không có mã | — |

## 2 case mẫu (17/12/2026)

| Đơn | Nhãn |
|---|---|
| TikTok `587731593815099036` an.le2k7 | Lỗi kho · Giao thiếu · Yêu cầu sàn · Chỉ hoàn tiền (297.160đ = 2 SP, thực thiếu 1 — đã đóng 17/12) · Đánh giá · 1–3★ |
| TikTok `587764338705990669` thaiung000 | Lỗi kho · Giao thiếu · Khách tự thay đổi · Trả cả đơn để đặt lại · Yêu cầu sàn · Trả hàng và hoàn tiền (286.083đ, đang mở, tự duyệt ~08:00 18/12) |

## Khi chủ shop duyệt / sửa

Sửa bảng trên + `CSKH_CATALOG` trong `cskh.js` cho khớp, ghi ngày chốt, commit + push. Task CSKH đọc bảng này để chọn
đúng mã khi ghi sổ (không bịa mã mới ngoài bảng).
