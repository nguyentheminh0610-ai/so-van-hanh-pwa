# Chủ shop train 15/12/2026 — rà các chat task bỏ qua 14–15/12

Nguồn: nhật ký `C:\sokho\cskh-log\2026-12-14.jsonl` + `2026-12-15.jsonl` (17 khách task để trống cho chủ shop). Chủ shop
đọc từng nhóm và trả lời qua chat ngày 15/12/2026. File này ghi **ý chủ shop đã chốt**; phần **câu chữ nhắn khách do Claude
soạn** thì chủ shop dặn "soạn tin gửi anh duyệt trước".

> ✅ **TRẠNG THÁI CÂU CHỮ: ĐÃ DUYỆT ngày 16/12/2026** (chủ shop: "ok e bật đi"). Task CSKH được gửi đúng nguyên văn câu ở mục A, C,
> D, E. **Mục B không nhắn khách**, chỉ báo chủ shop.
>
> **Mục E (đọc lại ngữ cảnh, không gửi nhầm câu "quá 15 ngày") và mục F (Shopee) là quy tắc, CÓ HIỆU LỰC NGAY.**

---

## A. Khách hỏi "đặt bây giờ có kịp ngày X không / bao giờ nhận được" (ý chốt 15/12/2026)

Case thật: `toooooer` (TikTok, chưa có đơn, hỏi 2 lần "đặt tối nay thứ 5 có kịp không", task để trống vì chưa biết khu vực),
`phuongnguyen904` (Shopee, Hà Nội, chưa đặt, 16:19 hỏi "giao hoả tốc trong hôm nay được không"), `melodybaexoxo` (Shopee, đã
có đơn, "bao giờ mình nhận được, cần trước 18"), `vitbch410` (Shopee, Hà Nội, "có giao kịp trong hôm nay không").

**Ý chủ shop:**
1. **Chưa có đơn nên chưa biết khách ở đâu → CHỦ ĐỘNG HỎI khách ở khu vực nào**, rồi báo thời gian theo khu vực. Không để trống.
2. **Dựa vào GIỜ THỰC lúc trả lời**: báo khách đặt trước mấy giờ thì hàng đi trong ngày, và **dự kiến tới NGÀY bao nhiêu** (nói
   ngày cụ thể dd/mm, không chỉ nói "khoảng X ngày").
3. **Hoả tốc:** đặt **trước 3h chiều** → kịp nhận trong ngày. **Sau 3h chiều** → hên xui, vì lúc đó khó tìm shipper và kho
   cũng sắp nghỉ.
4. Khách **đã có đơn** thì phải tự lấy địa chỉ/khu vực từ đơn, không để trống (chủ shop hỏi: "sao không check được địa chỉ
   bạn melodybaexoxo?").

**Lấy khu vực ở đâu (xác nhận trên màn hình 15/12/2026):**
- **Shopee:** dòng ngay dưới tên khách ở đầu khung chat hiện tỉnh/thành (vd `phuongnguyen904` — "Thành phố Hà Nội" dù 0 đơn)
  → **không cần hỏi khách**. Có đơn thì xem thêm tab ĐƠN HÀNG.
- **TikTok:** có đơn → khung Đơn hàng bên phải. Chưa có đơn → hỏi khách (câu A1).

**Cách tính ngày** (bảng số ngày J&T / SPX: [cskh-ship-faq.md](cskh-ship-faq.md)):
- Giờ thực = giờ máy PC lúc gõ tin. Trước 15:00 → ngày gửi = hôm nay. Từ 15:00 trở đi → ngày gửi = ngày mai.
- Ngày nhận dự kiến = ngày gửi + số ngày theo bảng (TikTok → J&T, Shopee → SPX, theo khu vực khách). Bảng là dải thì nói
  "khoảng ngày A đến ngày B".
- Khách cần trước ngày X: chỉ báo khoảng ngày dự kiến theo câu A2–A5, KHÔNG tự khẳng định "kịp" hay "không kịp".

**Quan hệ với quy tắc 23/11/2026** (cskh-ship-faq mục 1 "giục giao chỉ gửi 1 câu note cho kho"): khách **chỉ giục** (không hỏi
ngày) → vẫn đúng 1 câu note. Khách **hỏi kịp không / bao giờ nhận / cần trước ngày X** (kể cả sau khi đã được note) → là câu
HỎI, phải báo ngày theo mục này. Lỗi 14/12: `melodybaexoxo` đã được note hôm trước, hôm sau hỏi "bao giờ nhận được" thì lượt
đó xếp thành "giục giao, đã note rồi" và để trống.

**Câu đã duyệt (16/12/2026; câu đuôi sửa 31/12/2026):** chủ shop 31/12/2026: báo ngày theo số giao thực tế, "vẫn phải nói rõ là sẽ có những
trường hợp đặc biệt giao chậm hoặc lỗi bên đơn vị vận chuyển" và "phải nói là shop luôn cố gắng giao trong thời gian sớm nhất". Câu đuôi cũ
("...của bên vận chuyển thôi, thỉnh thoảng có trường hợp bất khả kháng nhưng hiếm ạ") KHÔNG dùng nữa.
- **A1 — chưa biết khu vực:** Dạ bạn ở khu vực nào ạ, để shop báo thời gian nhận hàng dự kiến cho bạn nhé ạ.
- **A2 — chưa đặt, đang TRƯỚC 3h chiều:** Dạ bạn ở {khu_vuc} thì đặt trước 3h chiều hôm nay là shop gửi đi luôn trong hôm nay,
  dự kiến khoảng ngày {A} đến ngày {B} bạn nhận được ạ. Đây là thời gian dự kiến theo thực tế giao hàng của shop, thỉnh thoảng vẫn có trường hợp đặc biệt bên vận chuyển giao chậm hoặc gặp lỗi nên có thể lâu hơn ạ. Shop luôn cố gắng để đơn đến tay bạn trong thời gian sớm nhất ạ.
- **A3 — chưa đặt, đã QUA 3h chiều:** Dạ hôm nay đã qua 3h chiều nên đơn đặt bây giờ shop sẽ gửi đi vào ngày mai ({ngay_mai}),
  bạn ở {khu_vuc} thì dự kiến khoảng ngày {A} đến ngày {B} nhận được ạ. Đây là thời gian dự kiến theo thực tế giao hàng của shop, thỉnh thoảng vẫn có trường hợp đặc biệt bên vận chuyển giao chậm hoặc gặp lỗi nên có thể lâu hơn ạ. Shop luôn cố gắng để đơn đến tay bạn trong thời gian sớm nhất ạ.
- **A4 — đã có đơn, CHƯA gửi đi:** Dạ đơn của bạn shop gửi đi trong {hôm nay / ngày mai}, bạn ở {khu_vuc} thì dự kiến khoảng
  ngày {A} đến ngày {B} nhận được ạ. Đây là thời gian dự kiến theo thực tế giao hàng của shop, thỉnh thoảng vẫn có trường hợp đặc biệt bên vận chuyển giao chậm hoặc gặp lỗi nên có thể lâu hơn ạ. Shop luôn cố gắng để đơn đến tay bạn trong thời gian sớm nhất ạ.
- **A5 — đã có đơn, ĐÃ gửi đi:** Dạ đơn mình đã gửi đi rồi ạ, bạn ở {khu_vuc} thì dự kiến khoảng ngày {A} đến ngày {B} là nhận
  được ạ. Đây là thời gian dự kiến theo thực tế giao hàng của shop, thỉnh thoảng vẫn có trường hợp đặc biệt bên vận chuyển giao chậm hoặc gặp lỗi nên có thể lâu hơn ạ. Shop luôn cố gắng để đơn đến tay bạn trong thời gian sớm nhất ạ.
**Hoả tốc — chủ shop sửa lại lần 2 ngày 15/12/2026 (thay bản A6/A7 Claude soạn lúc đầu):**
- Hoả tốc chỉ cam kết **nhận TRONG NGÀY**. Đơn hoả tốc **thường được đóng đầu giờ chiều**, nên kể cả đơn đặt buổi sáng cũng
  phải báo là **chiều nhận**. Khách hỏi "sáng nhận được không" mà trả lời "nhận trong ngày" là SAI.
- Khách cần nhận **buổi sáng** hoặc **giờ cụ thể** → **phải báo chủ shop** (Telegram, kiểm cờ chống báo trùng), task không tự hứa.
- Sau 3h chiều: **không** nói "shop chưa chắc được" nữa. Bảo khách **cứ đặt đơn**, tầm qua 5h chiều mà chưa có shipper lấy thì
  nhắn lại shop để shop hỗ trợ. Khi khách nhắn lại như vậy → **task phải báo chủ shop ngay**, anh trực tiếp hỗ trợ khách.
  *(16/12/2026 anh xác nhận đúng là "mà CHƯA có ship lấy", nhắc câu gửi khách phải có chữ "ạ".)*

- **A6 — hoả tốc, hỏi lúc TRƯỚC 3h chiều:** Dạ bạn đặt hoả tốc trước 3h chiều hôm nay thì nhận được trong ngày ạ. Đơn hoả tốc
  bên mình thường đóng hàng vào đầu giờ chiều nên bạn sẽ nhận vào buổi chiều ạ.
- **A6b — khách cần nhận BUỔI SÁNG / GIỜ CỤ THỂ:** Dạ đơn hoả tốc bên mình thường đóng hàng vào đầu giờ chiều nên buổi chiều
  bạn mới nhận được ạ. Bạn cần nhận sớm hơn thì để mình báo anh quản lý ạ. → báo chủ shop ngay (tên khách + giờ khách cần).
- **A7 — hoả tốc, hỏi lúc đã QUA 3h chiều:** Dạ bạn cứ đặt đơn giúp shop nhé ạ, nếu tầm qua 5h chiều mà chưa có shipper nhận
  đơn thì bạn nhắn lại để shop hỗ trợ cho bạn ạ.
- **A7b — khách nhắn lại sau 5h chiều là chưa có shipper lấy:** Dạ để mình báo anh quản lý hỗ trợ cho bạn ngay ạ. → báo chủ
  shop ngay (tên khách + mã đơn), anh xử lý tiếp.

## B. Khách nói KHÔNG đặt đơn nhưng có đơn/mã vận đơn gửi tới mình (ý chốt 15/12/2026)

Case thật: `thaoow.ng` (TikTok, nhắn 3 lần 14–15/12): không đặt đơn nào mà có mã vận đơn gửi tới, nghi bị người khác đặt
nhầm/phá, nhờ shop tra mã vận đơn thuộc ID TikTok nào.

**Ý chủ shop:** báo khách là shop chưa gặp trường hợp nào như vậy; hỏi khách — nếu **chưa thanh toán** thì báo shipper qua lấy
lại hàng là được; khách nói muốn **hoàn tiền** (đã thanh toán) → báo chủ shop xử lý.

**Chủ shop bổ sung lần 2 ngày 15/12/2026 — thêm bước ĐẦU TIÊN:** khách vừa nhắn câu đầu (kèm mã vận đơn) thì việc đầu tiên là
**chụp phần đơn hàng ứng với mã khách gửi**; sau đó khách nói rõ vấn đề ra thì mới hỗ trợ xử lý theo B1/B2. Không vội trả lời
B1 ngay từ tin đầu.
> **CHỐT 16/12/2026 — thay toàn bộ phần tự trả lời khách ở trên (HIỆU LỰC NGAY):** "khách nói không đặt, gửi cho anh, em không
> tự xử lý". Task **KHÔNG nhắn gì cho khách** ở case này.

- **Cách làm:** tra mã vận đơn khách gửi trong Quản lý đơn hàng của sàn → chụp phần thông tin đơn (sản phẩm, mã vận đơn, trạng
  thái; SĐT/địa chỉ sàn đã che sẵn) → **gửi ảnh + tên khách + nguyên văn tin của khách cho chủ shop qua Telegram** (kiểm cờ
  chống báo trùng) → ghi `cskh-log`. Không tra ra đơn thì vẫn báo anh, ghi rõ "không thấy đơn theo mã này".
- Câu B1/B2 Claude soạn ngày 15/12 (hỏi đã thanh toán chưa, báo shipper lấy lại hàng) **đã bỏ**, không gửi.

## C. Câu hỏi về size / chất liệu chưa có mẫu (ý chốt 15/12/2026)

Case thật: `teddinini13` (TikTok): hỏi theo số đo vòng ("v2 97 v3 100 mặc 2XL được không"), rồi hỏi "các size chỉ khác độ dài
chứ không khác chiều rộng đúng không"; `1a0qfb_6q3` (Shopee): "sản phẩm này có độ giãn không".

**Ý chủ shop:**
1. Khách hỏi theo **số đo vòng** (eo/mông...) → **gửi bảng size + hỏi thêm chiều cao, cân nặng** để tư vấn cho kĩ.
2. **Các size có khác nhau cả về đùi, bụng, rộng ống**, nhưng **khác nhau nhiều nhất là chiều dài**.
3. **Quần có độ co giãn**, mặc thoải mái. Gợi ý khách **vào kênh của shop xem review thực tế**.

**Câu đã duyệt (16/12/2026):**
- **C1 — hỏi theo số đo vòng:** gửi ảnh bảng size (cách chọn bảng như mục "xin bảng size" trong SKILL.md), rồi:
  Dạ shop gửi bạn bảng size ạ. Bạn cho shop xin thêm chiều cao, cân nặng để shop tư vấn size kĩ hơn cho bạn nhé ạ.
- **C2 — các size khác nhau thế nào:** Dạ các size có khác nhau cả về đùi, bụng và độ rộng ống ạ, nhưng khác nhau nhiều nhất là
  chiều dài quần ạ.
- **C3 — có độ giãn không:** Dạ quần có độ co giãn, mặc thoải mái luôn bạn ạ. Bạn vào kênh của shop xem review thực tế cho dễ
  hình dung nhé ạ.

## D. Khách không liên lạc được shipper (ý chốt 15/12/2026)

Nối tiếp [cskh-ship-faq.md](cskh-ship-faq.md) mục 13 (câu đầu: tự kiểm cuộc gọi nhỡ, gọi bưu cục/shipper). Hai case task để
trống vì khách nhắn lại "không gọi được":
- `wibu33099` (TikTok): đã được gửi câu mục 13, khách nhắn lại "e không gọi dc".
- `to_la_gao_day` (TikTok): nhập nhầm SĐT, "giờ e nhắn ship không trả lời".

**Ý chủ shop:**
- Khách báo không gọi được → bảo khách **thử cách khác: nhắn tin cho shipper, hoặc lên Google Maps tìm bưu cục khu vực đó để
  hỏi**; vẫn không được thì **shop hỗ trợ khiếu nại lên sàn**.
- Khách nhắn/gọi shipper không trả lời → bảo khách **nhắn hoặc gọi lại vài lần nữa**; không được thì báo lại, **shop hỗ trợ
  khiếu nại lên sàn**.

**Câu đã duyệt (16/12/2026):**
- **D1 — không gọi được shipper:** Dạ bạn thử nhắn tin cho shipper, hoặc lên Google Maps tìm bưu cục khu vực mình rồi liên hệ
  hỏi giúp shop nhé ạ. Nếu vẫn không được thì bạn báo lại, shop hỗ trợ khiếu nại lên sàn cho bạn ạ.
- **D2 — nhắn/gọi shipper không trả lời:** Dạ bạn nhắn hoặc gọi lại cho shipper thêm vài lần nữa giúp shop nhé ạ. Nếu vẫn
  không được thì bạn báo lại, shop hỗ trợ khiếu nại lên sàn cho bạn ạ.
- **D3 — khách báo lại vẫn không được:** Dạ shop sẽ hỗ trợ khiếu nại lên sàn cho bạn ạ. → **báo chủ shop luôn** (Telegram, kiểm
  cờ chống báo trùng) để anh khiếu nại. *(Chốt 16/12/2026: khách nói là báo anh luôn, cứ báo khách shop sẽ hỗ trợ khiếu nại.)*
- Trước khi gửi D1/D2 vẫn phải tra trạng thái vận đơn: kiện **đã hoàn về shop** (như `wibu33099` 14/12) thì bảo khách đi tìm
  shipper là vô nghĩa → ghi `cskh-log` cho chủ shop, chưa có câu.

---

## E. ĐỌC LẠI NGỮ CẢNH — khách đang TRẢ LỜI câu shop hỏi thì không phải yêu cầu mới (HIỆU LỰC NGAY, 15/12/2026)

**Sự cố thật — `linh.thuy985` (TikTok), chủ shop phát hiện 15/12/2026, yêu cầu "sửa lại ngay và thiết kế cơ chế xem lại đoạn
hội thoại, tránh trả lời sai ngữ cảnh do không xem tin nhắn trước":**
- 28/11 khách bấm trả hàng (lý do "Đặt sai kích cỡ"); 20:18 shop nhắn hỏi "không biết mình gặp vấn đề gì với sản phẩm không ạ?".
- 14/12 12:25 khách mới trả lời: "ống quần nhỏ quá". Đơn đã trả hàng + hoàn tiền xong từ lâu.
- Lượt 12:50 hiểu đúng (ghi log "khách trả lời muộn câu hỏi lý do trả hàng"). Nhưng lượt 17:04 chỉ nhìn tin cuối, coi là khách
  **xin đổi size**, thấy đơn giao 28/11 > 15 ngày → gửi câu "Dạ đơn của bạn đã quá 15 ngày ... không hỗ trợ đổi trả được nữa"
  và mở phiếu `doi_size` #81 `[xong] Đã từ chối`. Khách không hề xin đổi trả gì.

**Vì sao cơ chế 25/11 ([cskh-nho-boi-canh.md](../../../shared/cskh-nho-boi-canh.md)) không chặn được:** Việc 1 chỉ tra
`cskh_chat_errors` + `resend_cases`, trong khi dấu vết "shop đã nhắn hỏi lý do trả hàng" nằm ở `cskh_returns.message_note`; và
không có bước nào bắt phải xác định **khách đang trả lời tin nào của shop**.

**Cơ chế mới (đã ghi vào cskh-nho-boi-canh.md "Việc 0" + mở rộng Việc 1, và vào prompt task):**
1. **Việc 0 — tìm TIN GẦN NHẤT CỦA SHOP đứng trước tin khách**, kể cả khi nó nằm trên vạch "Tin nhắn trước đó" / "Đã hết thời
   gian cho cuộc trò chuyện" / cách nhiều ngày. Tin đó là **câu hỏi của shop** (hỏi lý do trả hàng, hỏi lý do đánh giá, hỏi
   chọn size theo bảng hay đặt nhầm, xin ảnh, xin thông tin...) → tin của khách trước hết là **CÂU TRẢ LỜI cho câu hỏi đó**,
   không phải một yêu cầu mới.
2. **Việc 1 mở rộng:** tra thêm `cskh_returns` + `cskh_reviews` theo tên khách (xem `message_note`, `reason`, `request_date`).
3. **Câu từ chối (quá 15 ngày / đã giặt) chỉ được gửi khi khách ĐANG XIN đổi / trả / gửi bù** bằng lời rõ ràng. Khách chỉ mô
   tả sản phẩm ("ống quần nhỏ quá", "hơi dài") mà không xin gì → không phải yêu cầu đổi trả. Đơn đã trả hàng / hoàn tiền xong →
   không còn gì để từ chối.
4. Khách trả lời câu hỏi lý do trả hàng / đánh giá → ghi lý do vào `message_note` của đúng dòng `cskh_returns` /
   `cskh_reviews` ("khách đã phản hồi DD/MM HH:MM: ..."), **không mở phiếu hậu mãi mới**. Câu cảm ơn khách: *(đã duyệt 16/12/2026)* "Dạ shop cảm ơn bạn đã chia sẻ ạ, shop xin ghi nhận
   để cải thiện sản phẩm tốt hơn ạ."

**Xử lý riêng `linh.thuy985` (chủ shop chốt 15/12/2026):** KHÔNG nhắn đính chính cho khách ("thôi không cần nhắn lại, sau làm
thêm bước check tin trước khi trả lời là ok"). Phiếu sai `cskh_chat_errors` #81 đã được ghi chú lại trên sổ; lý do khách nêu
đã ghi vào `cskh_returns` #157.

## F. Shopee: cuộc trò chuyện "đã tắt" là do Shopee tự kết thúc — task KHÔNG được tự kết thúc (15/12/2026)

Chủ shop hỏi 15/12/2026: "bên Shopee có những tin chưa trả lời mà cuộc trò chuyện đã tắt — anh cần không được tắt để thi thoảng
vào check ai chưa trả lời thì anh trả lời hộ, như bên TikTok".

**Kiểm trên màn hình 15/12/2026:** chat Shopee của shop đang ở **"Chế độ Chăm sóc Khách hàng"** (menu góc trên trái, lựa chọn
còn lại là "Chế độ Giám sát"). Ở chế độ này **Shopee tự đóng mọi hội thoại** sau một lúc không ai nhắn: dòng hệ thống "Cuộc trò
chuyện đã kết thúc tự động", nhãn "Đã đóng", nút "Khởi động lại cuộc hội thoại". Gần như cả danh sách đều "Đã đóng", kể cả
khách chưa ai trả lời (vd `phuongnguyen904` hỏi 16:19 ngày 14/12, chỉ có tin trả lời tự động, hôm sau đã "Đã đóng"). Quy trình
của task không có bước nào bấm kết thúc hội thoại Shopee.

**Nguyên nhân gốc (tìm thêm 15/12/2026, chủ shop bảo "tìm cách khắc phục luôn"):** avatar góc phải → "Cài đặt Chat" → mục
**"Phân bổ Chat"** (`banhang.shopee.vn/webchat/settings/chat_distribution`): công tắc "Bật Phân bổ Chat" đang **BẬT** cho cả 4
shop của tài khoản (SOMETIME-VN và 3 shop SG / PH / MY). Phân bổ Chat chia hội thoại cho từng tài khoản chính/phụ theo phiên,
hết phiên thì Shopee tự đóng. Dòng mô tả của Shopee: "Vui lòng bật tính năng Phân bổ Chat cho các Shop mà tài khoản chính/phụ
cần nhận và trả lời tin nhắn mới từ Người mua. Để thiết lập Phân bổ Chat, vui lòng truy cập nền tảng tài khoản phụ".
- **CHƯA khắc phục được, CHƯA đổi cài đặt nào.** Phần thiết lập chi tiết (thời gian tự đóng...) nằm ở nền tảng tài khoản phụ
  `subaccount.shopee.com`; trang này Claude in Chrome đòi chủ shop bấm "Allow" từng thao tác, lượt 15/12 không ai bấm nên chưa
  đọc được. **16/12/2026:** anh bấm Allow thì vào được, nhưng trang bắt **đăng nhập riêng** (link trong Cài đặt Chat cũng ra
  trang đăng nhập) → cần anh tự đăng nhập. Kênh Người Bán ("Thiết Lập Shop → Cài đặt Chat", "Quản lý Chat") **không có** mục
  tự đóng hội thoại; tìm trên mạng không ra tài liệu Shopee nào nói về mục này.
- **Chủ shop chốt 16/12/2026: BỎ QUA việc này** ("bỏ qua cái này đi"). Phiên sau không tự mở lại việc tìm cách tắt tự đóng, trừ
  khi anh nhắc; cứ dùng cách tạm ở gạch đầu dòng cuối.
- **KHÔNG tự gạt tắt công tắc "Bật Phân bổ Chat":** theo dòng mô tả trên, tắt đi có thể làm tài khoản này **không còn nhận tin
  nhắn mới** của shop ở chế độ Chăm sóc Khách hàng → task CSKH và chủ shop cùng mất tin. Chỉ đổi khi chủ shop đồng ý và có
  người ngồi xem kết quả ngay.
- Cách dùng tạm không cần đổi gì: hội thoại "Đã đóng" mà chưa ai trả lời vẫn nằm trong bộ lọc **"Chưa phản hồi"** (có nhãn
  "Sắp quá hạn" / "Quá hạn"); mở ra bấm "Khởi động lại cuộc hội thoại" là nhắn tiếp được.

**Quy tắc:**
- Task **TUYỆT ĐỐI KHÔNG bấm kết thúc / đóng cuộc trò chuyện** trên Shopee, kể cả hội thoại đã trả lời xong. Hội thoại không
  trả lời được thì để nguyên + ghi `cskh-log`.
- "Đã đóng" **không có nghĩa là đã trả lời**. Khi rà Shopee phải xét cả hội thoại "Đã đóng" mà tin cuối là của khách (sửa dòng
  cũ trong [cskh-inbox-reading-rules.md](../../../shared/cskh-inbox-reading-rules.md)).
- Muốn tắt hẳn việc Shopee tự đóng thì phải đổi chế độ / cài đặt chat của tài khoản Shopee — **việc của chủ shop quyết**, task
  không tự đổi.

## Còn lại chưa có ý chủ shop (vẫn ghi cskh-log như cũ)

- `.hvt59`: được tư vấn M, thắc mắc "sao thấy có để size S" (mẫu khác có S, mẫu đang hỏi nhỏ nhất là M).
- `eun_nq`: hỏi mua sỉ ~15 quần thì shop hỗ trợ gì.
- `29.chuminhtin`: xin đổi địa chỉ nhận hàng khi đơn đang giao. `jyancheng`: đơn xuyên biên giới, xin giao gấp bằng tiếng Anh.
