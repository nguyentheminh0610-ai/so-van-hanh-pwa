---
name: review-followup-tiktok-dm
description: Liên hệ lại khách đánh giá xấu 1–3★ trên TikTok Shop qua TIN NHẮN TIKTOK CÁ NHÂN (tiktok.com, không phải chat Seller Center) khi shop đã nhắn hỏi lý do trong chat sàn mà quá 24h khách không phản hồi -- lấy ID TikTok của khách từ khung chat Seller Center, mở trang cá nhân tiktok.com/@<ID>, xác minh đúng người (ID + tên + avatar), bấm Message và gửi câu mở đầu đã duyệt; khách trả lời thì xử lý tiếp ngay trên chat TikTok theo bản mẫu hậu mãi. Dùng khi chủ shop nói "nhắn tiktok cho khách đánh giá xấu", "khách đánh giá xấu không rep thì nhắn tiktok", hoặc chạy kèm lượt review-return-check 08:00/20:00. CHỈ đánh giá 1–3★ TikTok; KHÔNG áp dụng trả hàng, khiếu nại khác, Shopee.
---

# Nhắn khách đánh giá xấu qua TikTok cá nhân (chốt 04/12/2026)

**Vì sao có skill này.** Đánh giá 1–3★ đã được [review-return-check](../review-return-check/SKILL.md) nhắn mẫu
dòng 24 hỏi lý do trong chat Seller Center, nhưng phần lớn khách không bao giờ trả lời ở đó (chat sàn tự đóng sau
24h "do khách hàng không hoạt động"). Chủ shop chốt 04/12/2026: quá 24h khách im thì liên hệ thêm qua **tin nhắn
TikTok thường** (khách hay đọc hơn), và **xử lý tiếp luôn trên chat TikTok đó** nếu khách trả lời.

Chạy thử (không gửi) 04/12/2026 với 8 case trên sổ — kết quả ở mục "Nhật ký chạy thử" cuối file.

## Phạm vi (chủ shop chốt 04/12/2026)

- **Chỉ** đánh giá **1–3★** trên **TikTok Shop**. Không áp dụng trả hàng, khiếu nại giao thiếu/nhầm/lỗi đến từ
  kênh khác, không áp dụng Shopee (Shopee không có ID TikTok).
- **Chỉ case từ ngày bật skill (04/12/2026) trở đi** — không nhắn lại đơn tồn cũ, trừ case chủ shop chỉ định / duyệt.
- **Mốc 24h** tính từ tin hỏi lý do ĐẦU TIÊN trong chat sàn (`cskh_reviews.messaged_at`).
- **Lịch:** chạy kèm 2 lượt chính của review-return-check (08:00, 20:00) → thực tế khách nhận tin sau ~24–36h.
- Chỉ chạy trên PC Windows, **Chrome vàng `14db4f42…`** (từ 17/12/2026, chủ shop nhắc lại 24/12/2026: TikTok trên Chrome Minh
  `40800ac7…` lỗi, không dùng; xem [reference_chrome_browsers](../../shared/reference_chrome_browsers.md)) —
  cùng Chrome này đã đăng nhập cả Seller Center lẫn tài khoản TikTok của shop (tiktok.com → Business Suite).

## MỤC ĐÍCH nhắn tin (chủ shop chốt 04/12/2026 — đọc trước)

Nhắn khách đánh giá xấu là để **xin khách hoan hỉ cho shop khắc phục lỗi và SỬA LẠI ĐÁNH GIÁ**, không phải chỉ
thu thập lý do. Vì vậy KHÔNG dùng nguyên bộ tin hậu mãi chung (đổi size / giao nhầm...) cho khách đánh giá — chủ
shop đã bác bảng đó ngày 04/12. Chọn luồng theo nội dung đánh giá:

| Nội dung đánh giá | Luồng |
|---|---|
| **Nói rõ sản phẩm bị lỗi** (bung chỉ, may ẩu, rách, bẩn, ố, in hỏng...) | **Luồng LỖI** ngay bên dưới (3 tin) |
| Không ghi gì | Câu mở đầu hỏi nguyên nhân (mục kế) |
| Có ghi nhưng không phải lỗi sản phẩm (size, form, giá...) | Câu mở đầu hỏi nguyên nhân — chủ shop sẽ train thêm từng loại sau |

Khách trả lời câu hỏi nguyên nhân mà hoá ra là hàng lỗi → chạy tiếp tin 2 + 3 của Luồng LỖI.

## Luồng LỖI — khách đã nói rõ hàng lỗi trong đánh giá (chủ shop duyệt câu chữ 04/12/2026)

Gửi 3 tin riêng, liền nhau, nguyên văn; tin 1 thay `<sản phẩm>` và `<lỗi>` theo đúng lời khách ghi
(vd "quần lông Shin", "bị may chỉ ẩu"). Chủ shop sửa cho ngắn gọn 04/12/2026, thay bản Claude soạn cùng ngày.

1. Chào bạn ạ, mình là SOME.TIME ạ. Shop thấy bạn đánh giá <sản phẩm> <lỗi>, nhắn qua tin nhắn đơn hàng không được nên shop xin phép nhắn qua đây ạ.
2. Mình thực sự rất xin lỗi bạn vì trải nghiệm mua hàng chưa được tốt, mình cam kết sẽ cải thiện ngay vấn đề này ạ.
3. Shop xin phép hỗ trợ bạn đổi lại hàng mới miễn phí hoặc là gửi bạn 20k đền bù được không ạ? Vì đây là sản phẩm chủ lực của shop, nên đánh giá xấu bị phạt và ảnh hưởng nhiều lắm ạ. Mong hoan hỉ giúp shop với ạ huhuhuhu.

**Phương án đền bù 20k (chủ shop chốt 04/12/2026; ban đầu nói 30k, cùng ngày đổi lại 20k):** chỉ cho khách đánh
giá xấu vì hàng lỗi, đưa cùng lúc với đổi miễn phí, khách chọn 1. Khách chọn → ghi sổ `[chờ anh] Khách chọn
<đổi / đền 20k>` rồi:
- **đổi:** gửi hướng dẫn đổi hàng (TikTok) ở [hau-mai-mau-tin-moi-nhat](../../shared/hau-mai-mau-tin-moi-nhat.md).
- **đền 20k:** Claude KHÔNG tự chuyển tiền / tự hoàn (Hard rule 2 review-return-check). Cách trả (chuyển khoản hay
  hoàn trên sàn) chủ shop chưa chốt → ghi `[chờ anh]`, anh tự làm.
Khách đồng ý sửa đánh giá → ghi `▸ … [xong]` sau khi kiểm đánh giá đã đổi sao trên Seller Center.

## Câu mở đầu hỏi nguyên nhân (chủ shop duyệt 04/12/2026)

Dùng cho đánh giá không ghi gì hoặc ghi nội dung không phải lỗi sản phẩm. Gửi đúng 1 tin, nguyên văn, chỉ thay
`<sản phẩm>` bằng tên ngắn của món trong đơn (vd "quần lông Shin", "bộ dài Shin 02"):

> Chào bạn ạ, mình là SOME.TIME, shop bạn đặt <sản phẩm> trên TikTok Shop ạ. Shop thấy bạn để lại đánh giá chưa tốt mà nhắn trong tin nhắn đơn hàng chưa thấy bạn phản hồi nên shop xin phép nhắn qua đây ạ. Không biết sản phẩm hoặc dịch vụ bên mình có vấn đề gì khiến bạn chưa hài lòng ạ? Bạn chia sẻ giúp shop để shop hỗ trợ xử lý cho bạn nhé ạ.

Mỗi case **chỉ gửi câu mở đầu 1 lần**. Khách không trả lời → không nhắn lần 2, chỉ ghi sổ `[chờ anh]`.

## Các bước

### 1. Lọc case (1 lệnh, không mở trình duyệt)

`cskh_reviews` (URL/key như [scripts/sync_returns_feed.py](../../../scripts/sync_returns_feed.py)):
`platform=eq.tiktok&stars=lte.3&messaged_at=lt.<now-24h>` rồi giữ dòng thoả **tất cả**:
- `message_note` có tin hỏi lý do (dòng 24) hoặc tin xin bằng chứng 3a/3b đã gửi trong chat sàn;
- `message_note` **chưa** có "khách đã phản hồi" và **chưa** có dòng `▸ … TikTok cá nhân`;
- review_date ≥ 04/12/2026 (hoặc chủ shop chỉ định).

**Sửa 16/12/2026** (`scripts/review_dm_due.py` đã làm sẵn, cứ dùng danh sách nó in ra):
- Dòng không ghi số sao nhưng là đánh giá xấu cũng vào `to_send`, kèm `"check_stars": true` → **mở trang đánh giá xem sao thật
  trước**: 1–3★ thì PATCH `stars` rồi nhắn; 4–5★ thì PATCH `stars` + `action_type='danh_gia_van_de'`, không nhắn.
- Anh bấm **Ghi Sổ Kho** KHÔNG phải là xong: vẫn nhắn bước 2. Anh bấm **Xong** (`acked_at`) mới là không nhắn nữa.
- Đơn `587252901909529851` (dòng 197, bung chỉ ống quần, trước 04/12) được chủ shop chỉ định nhắn bước 2 → Luồng LỖI.

### 2. Đọc lại chat sàn — xác nhận khách thật sự im

Làm đúng [cskh-nho-boi-canh](../../shared/cskh-nho-boi-canh.md) việc 1–2. Mở chat bằng trang chi tiết đơn:
`https://seller-vn.tiktok.com/order/detail?order_no=<order_code>&shop_region=VN` → bấm icon chat nhỏ góc phải
khung **"Chi tiết khách hàng"** (~toạ độ 1265,508 ở cửa sổ 1568 rộng) → mở **tab mới** "Trò chuyện của cửa hàng".

⚠️ **Bẫy đã gặp 04/12:** bấm icon lần 2 khi tab chat cũ còn mở thì tab cũ KHÔNG chuyển khách — vẫn hiện khách
trước. **Đóng tab chat cũ trước** rồi mới bấm icon cho đơn tiếp theo; luôn đọc handle ở đầu khung chat để chắc đúng đơn.
Đóng tab chat xong thì gọi lại `tabs_context_mcp` trước thao tác kế (không thì báo "not in the same group").

Bỏ qua (không nhắn TikTok) nếu: khách **đã trả lời** trong chat sàn (dù shop đã đáp lại xong),
hoặc có tranh chấp. Ghi lý do bỏ qua vào `message_note`.

### 3. Lấy ID TikTok

Đọc handle ở **đầu khung chat** và ở khung khách bên phải (vd `abc123`). **Zoom** để đọc từng ký tự —
04/12 suýt đọc nhầm chữ `l` thành `f` trong 1 ID (mở ra trang trống). `l`/`I`/`1`, `_` cuối, nhiều `u`/`_`
liên tiếp rất dễ sai. Zoom luôn **avatar** ở khung khách để so ở bước 4.

### 4. Mở trang cá nhân + XÁC MINH ĐÚNG NGƯỜI (bắt buộc cả 3)

Mở `https://www.tiktok.com/@<ID>`, zoom vùng đầu trang, so với Seller Center:
1. **ID** dưới tên hiển thị khớp **từng ký tự**.
2. **Avatar** là cùng một ảnh (chủ shop nhấn mạnh 04/12: phải nhận diện avatar). Avatar trống/đen ở cả 2 bên vẫn
   tính là khớp, nhưng ghi chú "avatar trống" vào sổ.
3. Trang tồn tại, có nút **Message**.

Lệch bất kỳ điểm nào / trang không tồn tại / không có nút Message → **KHÔNG nhắn**, ghi sổ
`[chờ anh] Không xác minh được TikTok cá nhân: <lý do>`.

**Không** bấm Follow, không xem video, không đọc/ghi lại thông tin cá nhân nào khác trên trang của khách.

### 5. Gửi câu mở đầu

Bấm **Message** → mở Business Suite `tiktok.com/business-suite/messages` với khung của khách.
- Chụp màn hình: đầu khung phải là đúng tên + `@ID` vừa xác minh.
- Khung đã có tin cũ về đánh giá/đơn này (shop đã nhắn trước) → không gửi, ghi sổ.
- Click ô "Send a message...", gõ câu mở đầu, chụp kiểm tra nội dung trong ô, rồi Enter / bấm gửi.
- Chụp lại xác nhận tin đã hiện trong khung.

### 6. Ghi sổ

Nối 1 dòng vào cuối `cskh_reviews.message_note` (định dạng [tien-do-xu-ly](../../shared/tien-do-xu-ly.md)):
`▸ DD/MM HH:MM · [chờ khách] Đã nhắn TikTok cá nhân @<ID> (sàn im >24h)`
Giữ `needs_action` như cũ. Không Telegram.

### 7. Khách trả lời trên TikTok — xử lý tiếp NGAY trên chat TikTok

Chủ shop chốt 04/12/2026: Claude xử lý luôn trên chat TikTok, không chuyển về chat sàn. Lượt CSKH inbox / lượt
chạy kế mở Business Suite messages, **chỉ đọc các cuộc do skill này mở** (những `@ID` có dòng `▸ … TikTok cá nhân`
trên sổ). Tin khác trong hộp (KOC, bạn bè, đối tác) **không đụng**.

Trước khi trả lời: đọc [cskh-nho-boi-canh](../../shared/cskh-nho-boi-canh.md) (tra sổ + đọc lại cả đoạn).

**Thay cho bảng trả lời theo bộ tin hậu mãi chung (chủ shop bác 04/12/2026 vì sai mục đích):** mục tiêu luôn là
khắc phục + xin sửa đánh giá (mục "MỤC ĐÍCH" đầu file).
- Khách nói ra là hàng lỗi → tin 2 + 3 của Luồng LỖI.
- Khách chọn đổi / đền 20k → làm như mục "Phương án đền bù 20k".
- Lý do khác (size, form, giá, giao nhầm, giao thiếu...) → chủ shop **chưa train** → trả lời 1 câu ghi nhận ngắn,
  ghi `[chờ anh]` kèm nguyên văn khách nói, anh tự xử lý. Giao thiếu vẫn mở phiếu theo
  [resend-missing-item](../resend-missing-item/SKILL.md) như thường.
- Mỗi bước nối dòng `▸` vào `message_note`, kèm dòng kiểm `☑` như cskh-nho-boi-canh việc 4.

## Lịch chạy tự động — cách rẻ nhất (chốt 04/12/2026)

**Không có task riêng.** Gắn vào task sẵn có `review-return-check-twice-daily`, chỉ ở **2 lượt chính 08h/20h**
(lượt bù 2 giờ/lần bỏ qua), làm sau khi quét đánh giá/trả hàng (Chrome TikTok, tức Chrome vàng từ 17/12/2026, đã mở sẵn, không tốn thêm 1 phiên):
1. `python scripts/review_dm_due.py` — 0 token, đọc Supabase, in `to_send` (case cần nhắn) và `waiting_reply`
   (đã nhắn TikTok, dòng ▸ cuối còn `[chờ khách]`, kèm `tiktok_id`).
2. Cả 2 rỗng → không mở tiktok.com. Có việc → chạy skill này, với `waiting_reply` chỉ mở đúng các cuộc trong danh sách.

Vì sao chọn cách này: task riêng chạy dày (vd 15 phút) sẽ khởi động phiên Claude + mở Chrome mỗi lần dù hầu như
không có gì; gộp vào lượt 08h/20h vừa khớp mốc 24h, vừa dùng chung lượt đang mở sàn. Đổi lại khách trả lời trên
TikTok có thể chờ tới ~12 giờ mới được xử lý. Nếu chủ shop muốn trả lời nhanh hơn thì thêm cùng bước kiểm 0 token vào
các lượt CSKH inbox (chỉ mở TikTok khi `waiting_reply` có người).

## Lưu ý vận hành

- **TikTok chỉ cho gửi tối đa 5 tin khi khách chưa trả lời** (gặp 04/12/2026: sau 3 tin luồng LỖI hiện "You can
  send 2 more messages before they reply"). Luồng LỖI dùng 3, còn 2 → không gửi thêm gì cho tới khi khách trả lời.
- Gửi thật 04/12/2026 (lượt đầu, 6 khách): `select_browser` Chrome Minh bị một task khác đổi sang Chrome vàng giữa
  chừng → báo "Tab ... is not in Claude's tab group". Cách chạy được: gọi `select_browser 40800ac7…` **riêng**
  ngay trước MỖI `browser_batch`. Ô nhập ở Business Suite ~(880,722), nút gửi ~(1100,723) trên khung 1568 rộng;
  khung chat tải chậm thì chữ gõ không vào ô → luôn zoom kiểm số ký tự (vd 346/6000) trước khi bấm gửi.

- Mở chat từ trang đơn sẽ làm Seller Center ghi dòng hệ thống "Customer Service7682 đã bắt đầu cuộc trò chuyện" —
  vô hại, khách không thấy tin nào, nhưng đừng mở đi mở lại vô cớ.
- TikTok cá nhân có thể giới hạn nhắn người lạ (khách chặn tin nhắn, chỉ bạn bè nhắn được). Gặp → không thử lách,
  ghi `[chờ anh] TikTok không cho nhắn @<ID>: <thông báo>`.
- Phiên TikTok Seller hết hạn 7 ngày (xem reference_chrome_browsers) — tiktok.com thường không bị cùng lúc, nhưng
  nếu ra trang đăng nhập thì dừng, ghi `blocked`, không nhập mật khẩu.

## Nhật ký chạy thử 04/12/2026 (không gửi tin nào)

Repo PUBLIC → không ghi ID/tên khách ở đây (danh sách chi tiết nằm trên Sổ Vận Hành). Tóm tắt: 9 đánh giá 1–3★
trên sổ; 5 case khách im, xác minh khớp ID + avatar → đủ điều kiện gửi; 2 case để chủ shop quyết (1 đơn đã hoàn
tiền, 1 case hàng lỗi đã xin bằng chứng); 1 case bỏ qua vì khách đã trả lời trong chat sàn; 1 case chưa đủ 24h.
Bài học: đọc handle phải zoom (nhầm `l` thành `f`), và phải đóng tab chat cũ trước khi mở chat đơn kế tiếp.
