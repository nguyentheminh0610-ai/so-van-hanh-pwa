# Insight khách hàng — ghi gì, ghi vào đâu, hiện ra sao

**Chốt 29/12/2026 (chủ shop).** Thay cho cách cũ "tự đặt 1 slug tự do cho mỗi vấn đề" trong
`review-return-check` (29/10/2026).

## Vì sao có file này

Chủ shop gửi 1 chat TikTok (khách mua combo quần lông Shin, không đánh giá, không trả hàng, chỉ nhắn
"quần mặc ok nhưng hơi dễ rớt lông, mặc dính người quá") và yêu cầu: hệ thống CSKH / đánh giá / trả
hàng phải ghi lại những case có thể ra insight như vậy.

Rà lại thì Sổ Vận Hành **đã có** khối "Insight để cải thiện" (tab Thống kê) nhưng:

- chỉ đọc đánh giá + trả hàng, **không có chat** → góp ý qua chat rơi mất;
- mỗi lượt chạy tự đặt slug tự do → 105 dòng chia thành **65 nhãn lẻ** ("chỉ thừa" có 5 cách đặt
  tên: `chi-thua`, `chi-thua-loi-may`, `chi-thua-form-loi`...) nên không thấy cái gì lặp lại.

Chủ shop chốt: gộp làm **một** khối cho cả 3 nguồn; chỉ giữ thông tin **có tính lặp lại** hoặc **thứ
lạ về sản phẩm / ngành hàng**; **không cần mã đơn**, chỉ cần **ý chính ngắn gọn** — được giản lược
lời khách, miễn đúng ý khách.

## Ghi khi nào

Ghi khi khách nói điều gì về **sản phẩm hoặc dịch vụ** mà shop rút ra được điều để sửa / để biết,
**kể cả khi khách không đòi gì** (vẫn khen, vẫn giữ hàng).

KHÔNG ghi: hỏi size trước khi mua, chào hỏi, hỏi tồn kho, "ok shop", "giao nhanh", giục đơn.

## Danh mục: 6 nhóm thường gặp + 1 nhóm lạ

Nhãn luôn có dạng **`nhóm/chủ-đề`**. Dùng **đúng nhãn trong bảng**; không tự chế nhãn mới cho việc
đã có trong bảng (đó chính là lỗi làm dữ liệu vỡ thành 65 nhãn).

| Nhóm | Nhãn | Tên hiện trên web |
|---|---|---|
| **Đường may · rách** | `may/rach` | Rách / thủng lỗ khi mới nhận |
| | `may/tui` | Túi quần rách, lệch, nông |
| | `may/chi` | Chỉ thừa, bung chỉ, đường may ẩu |
| **Chất vải · lông** | `vai/rung-long` | Rụng lông, xù, dính người |
| | `vai/mong` | Vải mỏng hơn mong đợi |
| | `vai/nong` | Vải nóng |
| | `vai/phai-mau` | Loang / phai màu, nhạt hơn ảnh |
| | `vai/xau` | Chê chất vải, khác lô trước |
| **Size · form** | `size/doi-size` | Đổi size sau khi nhận |
| | `size/dat-sai` | Khách tự đặt sai size |
| | `size/rong` | Mặc rộng hơn mong đợi |
| | `size/chat` | Mặc chật, bé hơn tưởng |
| | `size/coc` | Quần cộc / co ngắn |
| | `size/dai` | Quần dài quá |
| **Kho · đóng gói** | `kho/giao-nham` | Giao nhầm mẫu / màu / size |
| | `kho/giao-thieu` | Giao thiếu hàng |
| | `kho/ban` | Hàng bẩn, có vết ố |
| **Mô tả · kỳ vọng · giá** | `kyvong/mo-ta` | Khác mô tả / khác khách tưởng |
| | `kyvong/mau` | Chê màu, hoạ tiết |
| | `kyvong/gia` | Chê giá |
| **Đơn · vận chuyển** | `don/sua-don` | Huỷ đơn để sửa địa chỉ / mã giảm giá |
| | `don/giao-that-bai` | Giao không thành công |
| **Lạ · mới gặp** | `la/<slug-ngắn>` | (hiện nguyên ý chính task ghi) |

**Nhóm lạ** dành cho thứ không khớp chủ đề nào ở trên nhưng đáng để chủ shop biết: chi tiết sản phẩm
chưa ai nhắc (vd "đường khâu cạp dày gây ngứa", "dây thun cạp dãn nhanh"), chuyện ngoài sản phẩm
(vd "KOC livestream gây phản cảm"), tín hiệu ngành hàng (khách so với shop khác, hỏi mẫu / chất shop
chưa có, cách khách dùng sản phẩm khác dự tính). Với nhóm lạ, **ý chính là thứ hiện lên web**, nên
viết thành 1 câu ngắn đọc là hiểu, không cần đọc lại chat.

Một chủ đề lạ gặp lại từ **3 lần** → đề xuất chủ shop thêm thành chủ đề chính thức (sửa bảng này +
`CSKH_INS_TOPICS` / `CSKH_INS_GROUPS` trong `cskh.js`, **cả 2 chỗ**).

## Ghi vào đâu (mỗi nguồn 1 chỗ, không tạo bảng mới)

| Nguồn | Bảng | Cách ghi |
|---|---|---|
| Đánh giá | `cskh_reviews` | `insight_tag` = nhãn `nhóm/chủ-đề`; `insight_note` = ý chính ≤ 80 ký tự |
| Trả hàng | `cskh_returns` | như trên |
| Chat đã là case hậu mãi (giao nhầm, lỗi sản phẩm, đổi size...) | `cskh_chat_errors` | giữ `case_type` như cũ; nên mở đầu `evidence` bằng `[nhóm/chủ-đề]` để web khỏi phải đoán |
| Chat chỉ góp ý, không đòi gì | `cskh_chat_errors` | `case_type = 'gop_y'`, `evidence = '[nhóm/chủ-đề] ý chính'`, `needs_action = false`, `dedup_key = platform\|customer\|chat_date\|gop_y\|chủ-đề`; không cần `order_code` |

Bảng chat **không có cột `insight_tag`** — nhãn nằm trong ngoặc vuông ở đầu `evidence`. Đừng gửi cột
`insight_tag` lên bảng chat (Supabase báo `PGRST204` và mất dòng).

Dòng `gop_y` **không hiện ở tab Hậu mãi**, không đếm vào ô "Lỗi báo qua chat", không báo Telegram
riêng — nó chỉ nuôi khối Insight.

**Ý chính** viết gọn theo ý khách, bỏ giờ giấc, mã đơn, tên khách. Một khách nói 2 ý thuộc 2 chủ đề
khác nhau thì ghi 2 dòng (chat) hoặc chọn ý nặng hơn (đánh giá / trả hàng chỉ có 1 ô nhãn).

Ví dụ — case 29/12/2026 làm mẫu:

```json
{ "dedup_key": "tiktok|chimxoaiacquy367|2026-12-29|gop_y|rung-long",
  "platform": "tiktok", "chat_date": "2026-12-29", "customer": "chimxoaiacquy367",
  "case_type": "gop_y", "needs_action": false,
  "evidence": "[vai/rung-long] Quần lông Shin mặc ok nhưng dễ rớt lông, lông dính vào người" }
```

## Ai ghi

- **Task CSKH (inbox)**: đọc chat gặp góp ý thì ghi luôn 1 dòng `gop_y`. Việc trả lời khách vẫn theo
  mẫu câu hậu mãi như cũ, file này không đổi gì cách trả lời.
- **`daily-chat-digest` (tối)**: khi đọc lại các chat đã trả lời trong ngày, vớt góp ý nào task ban
  ngày chưa ghi (so `dedup_key`).
- **`review-return-check`**: gắn `insight_tag` theo bảng trên cho đánh giá và case trả hàng.

## Web hiện thế nào

Tab **Thống kê** → khu 1 "Insight để cải thiện" (`cskhInsightHtml` trong `cskh.js`):

- mỗi nhóm 1 thẻ, trong thẻ là các chủ đề xếp theo số khách giảm dần, kèm nguồn
  ("3 chat · 5 đánh giá · 3 trả hàng");
- **đếm theo khách/đơn, không theo dòng**: cùng 1 đơn vừa chat vừa đánh giá vừa trả hàng chỉ tính 1;
- thẻ cuối "Lạ · mới gặp": mỗi ý 1 dòng, kèm nguồn + ngày;
- không hiện mã đơn, không trích nguyên văn.

Dữ liệu cũ (nhãn tự do trước 29/12/2026, và dòng chat chưa có ngoặc vuông) **không bị sửa**: web tự
quy về chủ đề chuẩn bằng bảng từ khoá `CSKH_INS_RULES`. Dòng chat cũ nào lời ghi không rõ lỗi gì thì
web bỏ qua, không đoán.
