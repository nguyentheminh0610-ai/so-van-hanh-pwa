# Giai đoạn 1-2: phát hiện, thu thập, xác minh với khách (chốt 17/11/2026)

Việc của **task CSKH inbox** (ban ngày / tối / đêm) khi gặp khách báo thiếu hàng.
Task CSKH **KHÔNG BAO GIỜ tạo đơn SPX** — việc đó thuộc phiên 15h
([resend-run-1500.md](resend-run-1500.md)). Tổng quan luồng, mẫu tin, lý do:
[resend-flow-batch-2026-11-17.md](resend-flow-batch-2026-11-17.md).

Supabase: URL + anon key như phần Quick reference của SKILL.md. Bảng
`resend_cases` (chú thích cột/trạng thái ở `scripts/resend-tables.sql`). Gửi
JSON tiếng Việt từ file UTF-8 (`--data-binary @file`), không gõ thẳng trong `-d`.

> **Chốt 16/12/2026:** cách xin SĐT / địa chỉ trên Shopee, đọc tem, đọc SĐT lóng, ảnh mờ, khách chat khác sàn mua →
> [lay-thong-tin-khach-16-12.md](lay-thong-tin-khach-16-12.md). Lệch với file này thì theo file đó.

## Quy tắc chung

- **Mỗi tin gắn 1 cờ, cờ lên TRƯỚC khi gửi:** PATCH cột `msg_*_at` kèm điều kiện
  `&msg_*_at=is.null` (Prefer: return=representation). Không có dòng trả về =
  lượt khác đã làm → bỏ qua. Gửi lỗi thì đặt lại cờ về null. Nhờ vậy 2 lượt chạy
  chồng nhau không nhắn khách 2 lần.
- **PII:** SĐT/địa chỉ đầy đủ KHÔNG ghi vào Supabase hay git. Chỉ ghi
  `recipient_masked` (vd `N*** V*** A · 09******00 · Hà Nội / P. Cầu Giấy`).
- Chỉ xử lý giờ theo **giờ khách nhắn trên sàn**, không phải giờ task đọc.
- **CẤM HỎI LẠI THỨ KHÁCH ĐÃ CÓ TRONG CHAT (chủ shop nhấn mạnh 21/11/2026).** Trước MỌI tin gửi khách trong luồng gửi bù (xin ảnh, SĐT,
  địa chỉ, món, nhắc, xác minh) làm đủ 4 việc, thiếu 1 việc là KHÔNG được gửi: (1) đọc dòng `☑` của phiếu (mục 1g); (2) đọc LẠI TOÀN BỘ
  hội thoại từ tin đầu — kể cả tin ảnh (mở phóng to), tin của nhân viên CS/chủ shop gõ tay (họ có thể đã hỏi hoặc khách đã trả lời họ),
  và đơn/ảnh khách gửi từ trước khi phiếu mở; (3) chỉ hỏi mục thật sự `=0` và chưa có trong `hoi=` (shop đã hỏi mà khách chưa trả lời thì không hỏi lại);
  (4) soạn tin xong đối chiếu từng mục trong tin với dòng `☑` — mục nào `=1` mà vẫn có trong tin thì xoá khỏi tin. Đọc không ra ảnh thì
  hỏi lại khách **1 lần** bằng câu "ảnh hơi mờ", vẫn không ra mới đẩy lên sổ `[chờ anh]` (chốt 16/12/2026, thay "KHÔNG hỏi lại khách").
- Hộp "Giữ thông tin bí mật" của TikTok khi gửi tin có SĐT: với **tin xác minh**
  bấm "Vẫn gửi" (chủ shop cho phép 16/11/2026). Không bấm được thì KHÔNG gửi,
  đặt case `stalled` + `last_error`, báo Telegram.

## 1. Phát hiện + chống trùng

Nguồn thứ hai (chốt 19/11/2026): lượt review-return-check có thể đã mở sẵn phiếu `collecting`
cho đơn khách báo thiếu qua trả hàng/đánh giá và đã nhắn tin liên hệ + xin ảnh (Tin 3a/3b trong
`.claude/shared/mau-tin-nhan-tra-hang.md`). Gặp phiếu như vậy → tiếp tục từ mục 2, **đừng mở
phiếu mới, đừng gửi lại câu mở đầu**.

Tín hiệu: khách báo thiếu/giao thiếu ("thiếu 1 quần", "không có cái..."), nhân
viên đã hứa "gửi bù", hoặc chủ shop nhắn tên khách.

**Câu mơ hồ kiểu "đặt 2 đơn/2 cái mà chỉ thấy 1" — PHẢI mở đơn xem số lượng
trước khi phân loại** (chốt 18/11/2026). Khách hay gọi "2 đơn" khi thật ra là
1 đơn số lượng 2. Mở tab Đơn hàng của khách (khung bên phải webchat Shopee /
chi tiết đơn TikTok):
- Có 1 đơn SL ≥ 2 (hoặc nhiều món) mà khách nói chỉ nhận 1 → **giao thiếu**,
  làm theo file này (mở case, xin thông tin; chỉ xin ảnh vỏ đơn nếu khách chưa gửi ảnh nào).
- Thật sự có 2 đơn riêng, 1 đơn chưa giao tới → mới là vận chuyển (để chủ shop).
- Không chắc → xem ảnh khách gửi; vẫn không chắc thì báo Telegram, đừng tự xếp
  vào "vận chuyển" rồi bỏ qua.
- **Chủ shop nhấn mạnh 22/11/2026: chỉ xếp "2 đơn riêng, vận chuyển" khi ĐÃ XÁC MINH trong tab Đơn hàng
  thật sự có 2 mã đơn lẻ.** Case "đặt 2 cái trong 1 đơn mà thiếu 1 thật" rất dễ bị nhận nhầm sang nhóm này
  (khách nói "2 đơn", "2 cái" lẫn lộn) → nhận nhầm là khách bị bỏ rơi. Mặc định khi chưa xác minh được là
  nghi giao thiếu, mở phiếu, đừng bỏ qua.
- Đơn 1 mã nhưng đóng thành nhiều gói/kiện (tách kiện): chủ shop xác nhận 22/11/2026 là **không có** trường hợp này, không cần quy tắc.
  Nếu gặp thật thì để chủ shop tự vào xử lý, CS không tạo đơn bù.

**Ảnh/tin mới của khách đã có trong nhật ký `cskh-log` vẫn phải xem lại**
(chốt 18/11/2026). Quy tắc chống trùng chỉ để không GHI log 2 lần, KHÔNG có
nghĩa là giữ nguyên cách phân loại cũ. Khách gửi thêm ảnh/tin sau mốc log →
mở ra xem, phân loại lại nếu ảnh cho thấy khác (vd ảnh chỉ có 1 món).

*Lý do:* case `obe9hvmo5o` (Shopee, đơn 261114AGT3DCNC, Caro Xanh Lá 03 L x2)
ngày 18/11/2026: khách nhắn 22:23 "mình đặt 2 đơn quần mà chỉ thấy ship 1 cái
thôi nhỉ?" rồi 22:26 gửi ảnh túi hàng chỉ có 1 quần. Lượt 22:25 hiểu là 2 đơn
riêng → xếp "logistics", không mở đơn; lượt 23:10 thấy tên đã có trong log nên
bỏ qua luôn ảnh mới. Khách bị treo tới khi chủ shop hỏi lại; case #8 mở lúc 23:29.

Trước khi mở case, tra `resend_cases` theo `platform`, `handle`, `orig_order_code`
(bỏ qua dòng `cancelled`):
- **Đã có dòng** → KHÔNG insert. Làm theo trạng thái hiện tại:
  - `collecting`/`wait_approve_*`/`approved`/`creating`: đừng nhắn
    thêm câu xin thông tin; nếu khách hỏi lại thì trả lời ngắn "shop đã ghi nhận
    và đang xử lý đơn gửi bù cho bạn, có mã vận đơn shop gửi bạn liền ạ".
  - `done`: gửi lại mã vận đơn + link `https://spx.vn/track?<mã>`.
  - Món khác cùng đơn: cùng trạng thái trước `approved` → sửa `item_summary` gộp
    cả món; sau đó → mở dòng phụ (`handle` giữ nguyên, `orig_order_code` thêm
    hậu tố `-2`) và ghi `owner_note` "liên quan case <id>". **Chép luôn dòng `☑` của
    case gốc sang dòng phụ** (chốt 21/11/2026) — cùng khách cùng đơn thì SĐT/địa chỉ
    đã có ở phiếu gốc vẫn dùng được, KHÔNG hỏi lại chỉ vì mở phiếu mới.
- **Chưa có** → còn kiểm Sổ Kho (`warehouse_notices?category=eq.gui_don_bu` có nội
  dung chứa mã đơn gốc chưa) và lịch sử chat. Có rồi → không mở case, báo chủ shop.
- Insert dòng mới `status=collecting`. Bị lỗi 409 (trùng khoá) = lượt khác vừa mở,
  đọc lại dòng và tiếp tục theo trạng thái.
- **Khách muốn HOÀN TIỀN thay vì nhận gửi bù (chốt 22/11/2026, thay cho "KHÔNG mở case, báo Telegram"):**
  CS hướng dẫn khách tự bấm hoàn tiền trên sàn ngay, chủ shop duyệt yêu cầu đó trên sàn. Mẫu hướng dẫn: mục hoàn tiền
  (khách thiếu hàng) ở [mau-tin-nhan-tra-hang.md](../../../shared/mau-tin-nhan-tra-hang.md) — Shopee lý do "Chưa nhận được hàng
  hoặc thiếu hàng", TikTok "Tôi không nhận được hàng", bỏ đoạn shipper lấy hàng; đọc nguyên văn Sheet "Mau tin nhan" dòng 17–22.
  Vẫn mở phiếu `resend_cases` để hiện trên Sổ Vận Hành, thêm `⚑ hoantien=1` + dòng
  `▸ [chờ anh] Khách muốn hoàn tiền trên sàn — đã hướng dẫn khách bấm hoàn tiền, anh duyệt trên sàn`. KHÔNG Telegram, KHÔNG tạo
  đơn gửi bù, CS không tự duyệt và không hứa số tiền. Khách đổi ý muốn nhận gửi bù thì bỏ cờ (`⚑ hoantien=0`) và đi tiếp luồng thường.
- **TRƯỚC khi hướng dẫn khách bấm hoàn tiền / trả hàng: mở trang Trả hàng của sàn tìm theo mã đơn (chốt 22/12/2026).**
  *Sự cố thật — phiếu #34 `__dphgthao` (Shopee, 19/12/2026):* khách tự mở "Trả hàng & Hoàn tiền" lúc 16:25, 16:30 nhắn "em chọn hoàn hàng
  rồi mình duyệt cho em nha"; 17:04 shop lại hướng dẫn khách đi bấm Trả hàng/Hoàn tiền vì chưa ai mở trang trả hàng.
  - Khách **đã mở** yêu cầu → KHÔNG gửi câu hướng dẫn bấm. Gửi câu *Tư vấn trả cả đơn* (Case 6, bỏ câu cuối "đặt lại size phù hợp") nếu
    yêu cầu là Trả hàng và hoàn tiền: giữ nguyên yêu cầu, đưa món đã nhận cho shipper. "Em chọn/bấm … rồi" = đã làm, không phải hỏi cách làm.
  - Ghi dòng `⚑` ĐỦ khoá (`yc`, `tt`, `mo` kèm giờ, `tien`, `sl`, `thieu`, `huong`; `han` chỉ ghi khi có hạn SHOP phải phản hồi, đừng lấy hạn khách gửi hàng), không ghi trơn `⚑ hoantien=1`. Đọc cả **mô tả
    của khách** trong chi tiết yêu cầu (case này khách còn chê "quần cũng bị phai màu") và ghi vào `▸`.
  - Shopee hiện **"Người mua đang trả hàng"** = đang chờ KHÁCH gửi hàng, shop chưa phải bấm gì. Các nút Hoàn tiền một phần / toàn phần chỉ là
    tuỳ chọn khi shop không cần nhận lại hàng. Ghi `▸ [chờ khách] Khách đang trả hàng, hạn gửi DD/MM, vận đơn hoàn …`, không ghi "chờ shop
    xử lý / anh duyệt trên sàn". Hàng về tới kho mới là `[chờ anh]`.
  - Trả cả đơn mà đơn giao thiếu → ghi chú kho như mục 1k (lệnh trả N món, hàng về N−M món, nêu tên món).
- **Khách trả lời món thiếu → sửa `item_summary` + `item_confidence=high` NGAY trong lượt đó (chốt 22/12/2026)**, kể cả khi khách không nhận gửi
  bù nữa. Phiếu #34 khách đã nói "thiếu chất lông caro" mà thẻ vẫn ghi "Chưa rõ món thiếu", và Sổ Kho ghi sai theo.
- **Khách bực / doạ đánh giá xấu nhưng không đòi hoàn tiền (chốt 22/11/2026):** xử lý như case thường, không khác gì (có tin xin lỗi mở đầu).
- **Món thiếu đang hết hàng (chốt 22/11/2026):** vẫn tạo đơn gửi bù bình thường, không chặn hay hỏi lại; kho tự thu xếp hàng.
- **Mốc 15 ngày (chủ shop chốt 23/11/2026, giống đổi trả):** khách báo thiếu khi đã **quá 15 ngày** kể từ ngày "Đã giao" của đơn
  → không gửi bù. Câu (chủ shop duyệt 23/11/2026, dùng chung với đổi trả): "Dạ đơn của bạn đã quá 15 ngày kể từ khi nhận hàng nên
  shop không hỗ trợ đổi trả được nữa ạ, mong bạn thông cảm giúp shop nhé ạ." Không thấy ngày giao → coi như còn hạn, làm bình
  thường (đừng chặn oan). Vẫn mở phiếu để hiện trên sổ, dòng cuối `▸ [xong] Đã từ chối — quá 15 ngày (giao DD/MM)`, không tạo đơn.
- **Thiếu cái gì mới là "giao thiếu" (chủ shop chốt 23/11/2026):** chỉ khi thiếu nguyên **1 sản phẩm** trong đơn. Khách kêu 1 chiếc
  quần **thiếu dây rút / thiếu tag mác** → đó là **hàng lỗi**, KHÔNG mở phiếu gửi bù; xử lý theo luồng đổi hàng lỗi ở
  `size-consultation/references/cskh-doi-hang-loi-21-11.md`.

## 1b. KHÔNG để phiếu đứng im — tin mới của khách có phiếu mở (chốt 19/11/2026)

*Lý do:* phiếu #7 `_ciara07_` (TikTok, đơn 587168972405048607) mở 18/11 22:42 ở `collecting`.
Hôm 19/11 16:23 khách gửi SĐT, lượt quét ghi "không rõ ngữ cảnh, chưa trả lời" (category `khac`)
vì không đối chiếu với phiếu đang mở → khách chờ cả ngày, phiếu không bao giờ lên tab duyệt.
Chủ shop: "khách phải chờ đợi là không được".

Quy tắc, áp dụng MỌI lượt quét (cả 4 task CSKH), TRƯỚC khi phân loại bất kỳ tin nào:

1. **Tra `resend_cases` theo `platform` + `handle` của khách** (status `collecting` /
   `verifying` / `wait_approve_*`). Có phiếu mở → tin mới của khách (SĐT, địa chỉ, họ tên,
   ảnh, "đúng rồi", "ok", tên món...) là CÂU TRẢ LỜI cho phiếu đó. **Cấm** xếp vào `khac` /
   "không rõ ngữ cảnh" / bỏ qua. Làm tiếp từ mục 2 (đang `collecting`) hoặc mục 4 (đã gửi tin xác minh, khách trả lời).
2. **Tin chỉ có SĐT / địa chỉ rời** vẫn đọc và ghi nhận. Chưa đủ thì chỉ hỏi phần còn thiếu
   bằng 1 tin ngắn, không hỏi lại phần khách đã gửi.
3. **Món thiếu chưa rõ** (vd đơn có 2 cái cùng phân loại): đừng treo. Hỏi khách 1 câu ngắn
   kèm danh sách món của đơn để khách chọn, rồi chạy tiếp song song với việc xin thông tin.
4. **Chống đứng im:** phiếu `collecting` quá **2 giờ** (trong giờ 9h–2h sáng) mà `updated_at`
   không đổi → lượt quét kế tiếp PHẢI mở chat khách xem có tin mới chưa, xử lý ngay; nếu vẫn
   thiếu thông tin do khách chưa trả lời thì làm theo mục 5 (nhắc). Nếu không làm gì được
   (lỗi đọc, hộp quyền...) → Telegram cho chủ shop 1 lần/phiếu, nêu tên khách + vướng ở đâu.
   Không để phiếu nằm im qua nhiều lượt mà không ai biết.
5. Mỗi lượt quét đầu tiên trong ngày liệt kê các phiếu mở, ghi vào `cskh-log` dòng
   "phiếu #<id> <handle> <status> — việc tiếp theo: ..." để lượt sau không phải đoán.

## 1c. Thiếu / chưa rõ thông tin → HỎI LẠI KHÁCH ĐÚNG 1 CÂU, không để phiếu đứng im (chốt 21/11/2026)

*Lý do:* phiếu #9 `ntt1072006` (20/11) khách gửi tên + địa chỉ + ảnh nhưng chưa có SĐT, phiếu đứng
im 14 giờ không ai hỏi; phiếu #8 `obe9hvmo5o` khách gửi đủ từ 19/11 11:02 nhưng không ai chạy bước
xác minh, đứng 57 giờ. Chủ shop: "thiếu SĐT hoặc địa chỉ khách chưa gửi hoặc em chưa rõ thì hỏi lại khách 1 câu",
không để chủ shop phải vào kiểm tay từng case.

**Phiếu đang `[chờ anh]` vì SPX đăng xuất / SĐT khác đơn / kho nói đóng đủ / khách chọn trả hàng → làm theo mục 1l trước (chốt 28/12/2026).**

Mỗi lần đọc phiếu `collecting` (mọi lượt quét), đối chiếu 4 mục: ảnh bằng chứng, món thiếu,
SĐT, địa chỉ (số nhà + phường/xã + tỉnh/thành). Họ tên không hỏi (lấy trên sàn, mục 1e).
**"Đã có / còn thiếu" đọc từ dòng `☑` của phiếu (mục 1f.3 + 1g), không suy từ ghi chú tự do.**
- **Thiếu hoặc chưa rõ mục nào → gửi NGAY 1 tin ngắn chỉ hỏi đúng mục đó** (gộp nhiều mục trong
  1 tin, không hỏi lại phần khách đã gửi, không chờ lượt sau). Vd: "Dạ bạn cho shop xin thêm số điện thoại
  nhận hàng để shop tạo đơn gửi bù cho bạn nhé ạ."; địa chỉ thiếu phường/xã: "Dạ bạn cho shop xin địa chỉ
  đầy đủ gồm số nhà, phường/xã, tỉnh/thành để shop gửi đúng chỗ ạ."
- Món thiếu chưa rõ → hỏi 1 câu kèm danh sách món của đơn để khách chọn (như mục 1b.3).
- **Shopee xoá tin/ảnh có SĐT** → KHÔNG dùng 3 cách dưới đây (kể cả tờ giấy), xin SĐT viết bằng chữ ([lay-thong-tin-khach-16-12.md](lay-thong-tin-khach-16-12.md) mục 2).
- **TikTok chặn gửi SĐT trong chat** (khách báo gửi không được): hỏi 1 lần "Dạ bạn gõ số điện thoại cách
  bằng dấu chấm hoặc dấu cách giúp shop (vd 09.12.345.678) được không ạ"; cách thứ ba (chốt 22/11/2026, rất hiếm gặp nhưng lưu để chắc): khách **ghi thông tin ra tờ giấy rồi chụp ảnh gửi shop**
  (ảnh tờ giấy tính là đã gửi, đọc như ảnh chụp màn hình). Khách vẫn không gửi được →
  KHÔNG im lặng: ghi `owner_note` "khách không gửi được SĐT trong chat TikTok", bật Telegram cho chủ shop
  1 lần để quyết định (đọc SĐT từ đơn nếu xem được, hoặc duyệt khi có SĐT che một phần).
- Mỗi mục thiếu chỉ hỏi **1 lần**; hỏi rồi mà khách im thì theo mục 1e (nhắc 1 lần ở mốc 4h, hiện trên Sổ Vận Hành,
  KHÔNG Telegram — thay cho "nhắc 24h / treo 72h" cũ và cho câu "bật Telegram" ở trên), không spam.
- Cờ chống trùng: đặt `msg_remind_at` (hoặc cột tương ứng) lên TRƯỚC khi gửi.
- Đủ 5 mục → chuyển ngay mục 3 (gửi tin xác minh), không chờ lượt sau.

## 1d. Chạy bù sau khi PC tắt / mất điện (chốt 21/11/2026)

Hệ thống phải tự bắt kịp, chủ shop không phải báo từng case:
- Mọi lượt CSKH inbox (ngày/tối/đêm) ở Bước 0a **luôn** tra `resend_cases` phiếu `collecting`/`wait_approve_1`
  mà `updated_at` cũ hơn 30 phút và xử lý theo 1b + 1c, kể cả khi 2 inbox đều "0 chưa trả lời" (khách
  có thể đã trả lời xong từ trước và tin đã bị đánh dấu đã đọc).
- Windows Task Scheduler `Claude - Watchdog` (`scripts/watchdog.py`, 30 phút/lần, 0 token, không cần
  Claude/Chrome) tự báo Telegram khi: quét đánh giá/trả hàng quá 14 giờ chưa thành công (CHỈ việc này; báo
  phiếu đứng im / chờ duyệt đã TẮT 21/11/2026 — hiện thẳng trên Sổ Vận Hành, xem 1e). Nhờ `StartWhenAvailable`, sau khi PC bật lại nó chạy bù ngay.

## 1e. QUY TẮC CHỐT 21/11/2026 — thiếu thông tin: PHẢI hỏi bằng được khách, hiện trên Sổ Vận Hành (KHÔNG Telegram)

*Thay cho* mọi chỗ khác trong file này nói "nhắc sau 24h / treo 72h", "chưa có ảnh → KHÔNG ping chủ shop" và "báo Telegram
cho chủ shop" về phiếu thiếu thông tin. Chủ shop: "không cần báo tele, rối lắm, hiển thị trên sổ vận hành là được".
**Chủ shop KHÔNG tự điền SĐT/địa chỉ thay khách** (SĐT/địa chỉ đầy đủ không được vào Supabase): phải hỏi khách bằng được.

**Cần đủ 3 thứ: ảnh bằng chứng + SĐT + địa chỉ.** Họ tên KHÔNG cần khách gửi — lấy tên hiển thị của khách trên sàn.
Ảnh chụp màn hình có SĐT/địa chỉ = đã gửi (xem mục cuối file). Sàn che tên/SĐT trong đơn nên KHÔNG tra từ đơn.

**Quy trình (theo mục 1h, chốt 21/11/2026 — chạy SONG SONG, không tuần tự như bản cũ):** hỏi khách phần thiếu → có đủ SĐT + địa chỉ →
GỬI TIN XÁC MINH cho khách + tạo đơn SPX luôn (`approved` → Pha A) → chủ shop duyệt 1 lần duy nhất khi đã có PDF (chốt 24/12/2026, mục 1h).

1. **Thiếu SĐT hoặc địa chỉ:** KHÔNG có đường tắt, chủ shop KHÔNG duyệt dù thiếu được (không có gì để tạo đơn).
   Gửi NGAY 1 tin hỏi đúng thứ thiếu, ghi `stall_reason` = `Thiếu: SĐT` / `Thiếu: địa chỉ` (kèm ảnh nếu thiếu cả ảnh), giữ `collecting`.
   Web hiện phiếu ở nhóm "Duyệt gửi bù" với dòng "Thiếu…" + "đã hỏi khách / chưa phản hồi sau N giờ"; chỉ có nút "Dừng".
2. **Chỉ thiếu ẢNH** (đã có SĐT + địa chỉ): vẫn phải gửi tin hỏi ảnh (mục 2) VÀ gửi tin xác minh thông tin (mục 3) như thường;
   ghi `stall_reason` = `Thiếu: ảnh`. Web hiện thêm nút "Duyệt dù thiếu ảnh" → chủ shop duyệt luôn không cần chờ ảnh, nhưng
   quy trình xác minh với khách vẫn chạy; khách sửa thông tin thì ghi lại file dữ liệu + `data_hash` + `owner_note`.
3. **Khách im ≥ 4 giờ** (tính từ tin hỏi của shop hoặc tin cuối của khách; lượt quét nào tới trước trong khoảng 4–6 giờ):
   nhắc khách **1 lần duy nhất** (cờ `msg_remind_at` lên trước khi gửi): "Dạ shop nhắc nhẹ, bạn gửi giúp shop <thứ còn thiếu> để
   shop kịp gửi bù cho bạn nhé ạ". Web tự hiện cảnh báo "khách chưa phản hồi" — KHÔNG Telegram, KHÔNG đổi sang `stalled`.
4. Đủ ảnh + SĐT + địa chỉ → set `stall_reason` null → mục 3 (gửi tin xác minh + `approved` rồi tạo đơn luôn, mục 1h).
5. Mọi lượt quét (kể cả ban đêm) đều áp dụng — không bỏ qua phiếu `collecting` vì "đang ngoài giờ".

**Đánh giá xấu (1–3★) đã nhắn khách:** web hiện "đã nhắn khách lúc X, khách chưa phản hồi sau N giờ" khi ≥ 4 giờ, dựa vào
`messaged_at`. Khi lượt CSKH inbox thấy khách TRẢ LỜI tin đó trong chat → thêm chữ "khách đã phản hồi HH:MM" vào
`message_note` của dòng `cskh_reviews` (web đổi dòng cảnh báo thành "khách đã phản hồi — anh mở chat xem"). Không nhắc khách lần 2.
**Trả hàng thường:** chỉ nhắn khách 1 lần, không theo dõi, không nhắc.

## 1f. KHÔNG TỰ DỪNG ĐỂ CHỜ CHỦ SHOP; DẤU ✓/✗ CHO WEB (chốt 21/11/2026)

*Lý do:* phiếu #9 `ntt1072006` dừng ở `[chờ anh]` vì khách nói thiếu "đốm hồng size L" mà task thấy đơn "không có mẫu đốm hồng" —
nhưng task mới xem 2/3 món (web ghi "+1 mặt hàng (chưa xem)"), món thứ 3 chưa mở. Phiếu #8 cũng đứng ở `[chờ anh]` vì khách bấm hoàn tiền.
Chủ shop: "hệ thống phải chạy tới cùng, không dừng giữa chừng".

1. **Món thiếu không khớp đơn → TRƯỚC HẾT mở đủ MỌI món của đơn gốc** (kể cả mặt hàng bị gập/ẩn) rồi so lại. Vẫn không khớp thì
   HỎI KHÁCH 1 câu kèm danh sách món để khách chọn (mục 1c). KHÔNG chuyển sang `[chờ anh]` chỉ vì "chưa rõ món".
2. `[chờ anh]` chỉ dùng cho việc đúng là quyền chủ shop: lần duyệt sau khi có đơn SPX, hoàn tiền/tranh chấp, đọc ảnh không ra. Phiếu `collecting` mà
   dòng cuối là `[chờ anh]` thì web đưa vào nhóm "Duyệt gửi bù" (đừng ghi `stall_reason` không dấu: phải là `Thiếu: ...` có dấu).
3. **Dòng dấu tích cho web:** mỗi lần cập nhật phiếu, thêm/ghi lại dòng riêng trong `owner_note` (dòng CUỐI thắng):
   `☑ sdt=1 diachi=1 anh=0` (1 = đã có, 0 = chưa). SĐT/địa chỉ chỉ tính 1 khi ĐỦ dùng để tạo đơn (địa chỉ có phường/xã + tỉnh).
   Web hiện thành "✓ SĐT ✓ Địa chỉ ✗ Ảnh"; không có dòng này thì web tự đoán (kém chính xác).
4. **"Xong" = đã nhắn khách tin kèm link theo dõi đơn** (chủ shop chốt lại 21/11/2026, thay cho câu "chỉ xong khi khách nhận được đơn" — KHÔNG
   cần theo dõi SPX tới khi giao). Giữ nguyên cách đóng phiếu hiện tại.

5. **MỌI đơn liên quan giao thiếu phải hiện trên sổ (chủ shop bắt buộc, 21/11/2026)** — từ chat, đánh giá, trả hàng, hay khách tự bấm
   hoàn tiền/khiếu nại trên sàn: phải có phiếu `resend_cases` + dòng `▸` đầu tiên, không bỏ sót. Khách ĐÃ bấm "Hoàn tiền / Trả hàng và hoàn tiền"
   vì thiếu hàng (vd #8 obe9hvmo5o, Shopee 165.000đ) → thêm dòng riêng `⚑ hoantien=1` vào `owner_note` + dòng `▸ [chờ anh]` nói rõ
   số tiền, giờ khách bấm, khách hỏi gì; web hiện nhãn đỏ "Khách đang yêu cầu hoàn tiền vì thiếu". Chủ shop vào kiểm rồi quyết hoàn tiền hay gửi bù.
   Hết yêu cầu hoàn tiền (khách rút) thì ghi `⚑ hoantien=0`.
6. **Mẫu thiếu mà đơn có 3 món (phiếu #9, 21/11/2026):** chủ shop xác nhận món thiếu `Chất Lông-Đốm Hồng L` CÓ trong đơn (món thứ 3, bị ẩn sau
   nút "Ẩn bớt/Xem thêm" ở khung đơn hàng chat TikTok). Phải bấm mở rộng danh sách mặt hàng trước khi kết luận "đơn không có món X".

## 1i. Phiếu có `⚑ hoantien=1` → MỖI LƯỢT mở trang Trả hàng/Hoàn tiền của sàn kiểm trạng thái (chủ shop chốt 25/11/2026, cả Shopee + TikTok)

*Lý do (sự cố thật):* phiếu #8 `obe9hvmo5o` (Shopee, đơn 261114AGT3DCNC). Khách bấm hoàn tiền 165.000đ vì thiếu 1 quần; Shopee
**đã hoàn xong** (yêu cầu `2611200RAT0MJE6` = "Đã hoàn tiền cho Người mua") nhưng từ 21/11 tới 25/11 hơn 30 lượt quét chỉ đọc
chat rồi ghi "khách vẫn đang yêu cầu hoàn tiền, chờ anh quyết" — không lượt nào mở trang trả hàng. Chủ shop tưởng còn phải
quyết, suýt gửi bù thêm cho khách đã nhận lại tiền. Chat KHÔNG cho biết yêu cầu hoàn tiền đã kết thúc thế nào.

Mọi lượt quét gặp phiếu mở (`collecting` / `wait_approve_*` / `approved`, chưa `creating`) có `⚑ hoantien=1`, TRƯỚC khi ghi
dòng `▸ [chờ anh]`:

1. **Mở trang trả hàng của ĐÚNG sàn, tìm theo mã đơn gốc** (`orig_order_code`):
   - **Shopee** (Chrome Shopee): `https://banhang.shopee.vn/portal/sale/returnrefundcancel` → ô "Tìm yêu cầu" gõ mã đơn →
     "Tìm kiếm". Một đơn có thể có NHIỀU yêu cầu (khách bấm lại) — đọc hết, cột "Trạng thái" + "Phương án cho Người mua".
     `get_page_text` trang này không ra bảng; dùng `find`/chụp màn hình.
   - **TikTok** (Chrome TikTok): `https://seller-vn.tiktok.com/order/return` → ô tìm "ID đơn hàng trả lại, ID đơn hàng…" gõ
     mã đơn; xem cả tab "Đã giải quyết" (`&tab=1100`). `get_page_text` đọc được cả danh sách.
2. **Đã hoàn tiền xong** — Shopee: "Đã hoàn tiền cho Người mua"; TikTok: "Yêu cầu hoàn tiền đã hoàn tất" → **KHÔNG gửi bù**.
   PATCH `status=cancelled` (điều kiện theo trạng thái cũ), `stall_reason` = `Đã hoàn tiền <số tiền> trên <sàn> — không gửi bù`,
   thêm `▸ [xong] …` ghi mã yêu cầu + số tiền + chữ trạng thái đọc được, và `⚑ hoantien=0`. Không nhắn khách, không Telegram.
3. **Yêu cầu bị huỷ / đóng mà KHÔNG hoàn tiền** — Shopee: "Yêu cầu bị huỷ"; TikTok: "Đã đóng yêu cầu" (kiểm thêm chi tiết
   yêu cầu xem tiền có thật sự được hoàn không — chữ này chưa đối chiếu trên case gửi bù thật nào, 25/11/2026) và không còn
   yêu cầu nào khác đang mở → ghi `⚑ hoantien=0` + `▸` nói rõ, rồi **chạy tiếp luồng gửi bù bình thường** (mục 1c/1h).
4. **Còn đang chờ xử lý** (chờ shop / chờ sàn quyết) → giữ `[chờ anh]`, nhưng dòng `▸` phải ghi **chữ trạng thái đọc được trên
   trang trả hàng + hạn phản hồi nếu có**, không ghi chung chung "khách vẫn đang yêu cầu hoàn tiền".
5. Không mở được trang (lỗi tải, đăng xuất) → ghi rõ "chưa kiểm được trang trả hàng lượt này", KHÔNG suy trạng thái từ chat.
6. Gửi bù qua SPX khi khách đã được sàn hoàn tiền = mất cả tiền lẫn hàng → trước khi tạo đơn SPX (pha A 15h) cho phiếu từng
   có `hoantien=1` cũng kiểm lại bước 1 một lần nữa.

## 1j. Khách còn YÊU CẦU TRẢ HÀNG / HOÀN TIỀN ĐANG MỞ trên sàn → nhờ khách RÚT, KHÔNG tạo đơn (chủ shop chốt 17/12/2026)

*Lý do (2 case thật, chủ shop xem lại trên Sổ Vận Hành 17/12/2026):*
- **#30 an.le2k7** (TikTok `587731593815099036`, đặt 2 × Chất Lông-Shin 03 M, kho gửi 1): khách gửi đủ SĐT + địa chỉ từ 22:10 16/12
  nhưng phiếu KẸT vì khách còn yêu cầu **"Chỉ hoàn tiền" 297.160đ đang mở** (mở 21:33 15/12). Nhân viên phải nhắn tay nhờ khách
  rút; khách "Hok bt rút" → hướng dẫn → đóng ~10:20 17/12 → 11:08 mới gửi được tin xác minh. Thêm nữa **số tiền yêu cầu = tiền
  CẢ 2 quần trong khi thực tế chỉ thiếu 1** → chủ shop muốn sổ hiện ngay "SAI với thực tế".
- **#27 thaiung000** (TikTok `587764338705990669`, đặt 2 × Chất Lông-Shin 02 M, kho gửi 1): khách bấm "Chỉ hoàn tiền" 143.042đ
  (đã đóng 15/12), rồi mở **"Trả hàng và hoàn tiền" 286.083đ cho CẢ ĐƠN** vì quần ngắn, "trả xong mới đủ tiền đặt lại".
  Lượt trước tư vấn đổi size (Case 4) là SAI hướng — xem mục 1k.

### Quy tắc

1. **Mỗi lượt quét phiếu mở** (`collecting` / `wait_approve_1` / `approved`): mở trang Trả hàng của đúng sàn (cách mở ở mục 1i
   bước 1) tìm theo mã đơn gốc, đọc **TẤT CẢ** yêu cầu của đơn (TikTok tab "Tất cả" `&tab=100`; 1 đơn có thể có 2–3 yêu cầu),
   rồi ghi **1 dòng `⚑` cho MỖI yêu cầu** vào `owner_note` theo "Định dạng dòng ⚑" dưới đây. Yêu cầu đã có dòng (cùng `yc` + `mo`)
   mà trạng thái đổi → ghi THÊM dòng mới (web lấy dòng có trạng thái muộn hơn), không sửa dòng cũ.
2. **Còn bất kỳ yêu cầu nào `tt=mo`** (Chỉ hoàn tiền hay Trả hàng và hoàn tiền):
   - **KHÔNG** chuyển phiếu sang `approved`, **KHÔNG** gửi tin xác minh, **KHÔNG** tạo đơn SPX. Web tự giấu nút Duyệt khi
     thấy `tt=mo` (chốt 17/12/2026) — không được lách bằng cách bỏ ghi dòng ⚑.
   - Khách **đã gửi đủ SĐT + địa chỉ + ảnh** (☑ đủ) → gửi **1 lần** tin *Nhờ khách rút yêu cầu* (Case 5 trong
     [hau-mai-mau-tin-moi-nhat.md](../../../shared/hau-mai-mau-tin-moi-nhat.md)), ghi `▸ [chờ khách] Đã nhờ khách rút yêu cầu <loại>
     <số tiền> (mở <giờ>) — rút xong mới tạo đơn`. Khách nói không biết rút → gửi câu hướng dẫn rút (cùng Case 5). Không nhắc
     quá 1 lần / 4 giờ.
   - Khách còn thiếu thông tin → hỏi như 1c/1e, **ghép luôn** câu nhờ rút yêu cầu vào cùng tin.
   - Khách trả lời **muốn hoàn tiền / trả hàng chứ không nhận gửi bù** → giữ `tt=mo`, ghi `▸ [chờ anh] Khách chọn hoàn tiền thay vì
     gửi bù — anh quyết (duyệt yêu cầu trên sàn / thương lượng)`, Telegram theo mục 1i.
3. **Yêu cầu đã đóng / rút** (TikTok "Đã đóng yêu cầu", Shopee "Yêu cầu bị huỷ") và không còn yêu cầu nào mở → ghi dòng ⚑
   `tt=dong dong=<giờ đọc được, không có thì giờ lượt quét>` + `hoantien=0`, rồi **chạy tiếp luồng nhanh 1h ngay trong lượt đó**
   (gửi xác minh + tạo đơn) — đừng để khách chờ thêm 1 lượt như case #30.
4. **Số tiền / số lượng sai với thực tế** (yêu cầu ghi N sản phẩm, thực thiếu M, N≠M; hoặc số tiền = cả đơn): vẫn làm bước 2, ghi
   `sl=N thieu=M` để web hiện "⚠ SAI VỚI THỰC TẾ"; trong tin nhờ rút nói rõ shop gửi bù đúng M sản phẩm thiếu.
5. **Hạn sàn tự duyệt** (TikTok hiện "còn X giờ" cạnh trạng thái): ghi `han=DD/MM HH:MM`. Còn < 12 giờ mà khách chưa rút →
   `▸ [chờ anh]` + Telegram 1 dòng (kiểm log trước, không báo trùng).

### Định dạng dòng ⚑ (từ 17/12/2026, thay cho `⚑ hoantien=1/0` trơn — dòng cũ web vẫn hiểu là "có yêu cầu mở, chưa rõ loại")

```
⚑ hoantien=1 yc=tra_hang_hoan_tien tt=mo mo=15/12 11:06 tien=286083 sl=2 thieu=1 han=18/12 08:00 huong=tra_hang
⚑ hoantien=0 yc=chi_hoan_tien tt=dong mo=15/12 21:33 dong=17/12 10:20 tien=297160 sl=2 thieu=1
```
| Khoá | Giá trị |
|---|---|
| `hoantien` | `1` nếu yêu cầu này đang mở, `0` nếu đã đóng / hoàn xong (giữ để web cũ còn hiểu) |
| `yc` | `chi_hoan_tien` (khách giữ hàng, đòi tiền) · `tra_hang_hoan_tien` |
| `tt` | `mo` đang mở · `dong` đã đóng / khách rút / bị từ chối · `hoan_xong` sàn đã hoàn tiền |
| `mo` / `dong` | giờ mở / giờ đóng `DD/MM HH:MM` đọc trên thẻ yêu cầu (giờ đóng không có thì lấy giờ lượt quét thấy đóng) |
| `tien` | số tiền yêu cầu, chỉ số (`297160`) |
| `sl` / `thieu` | số SP trong yêu cầu / số SP thực thiếu theo chat + đơn |
| `han` | hạn sàn tự duyệt nếu shop không phản hồi (chỉ khi `tt=mo`) |
| `huong` | `tra_hang` = khách muốn trả cả đơn, không đổi (mục 1k) |
| `ghi` | ghi chú ngắn không dấu cách: `hang-mau-KOC`, `huy-giao` (2 loại này web không tính là chỉ hoàn tiền, chốt 24/12/2026), `san-tu-duyet` |

Web (`cskh.js` → `cskhReqParse`) đọc các dòng này để: giấu nút Duyệt khi còn `tt=mo`; hiện "mở lúc / đóng lúc / hiện tại ra sao";
cảnh báo `sl≠thieu`; xếp đơn vào khu **"Chỉ hoàn tiền"** khi yêu cầu mới nhất là `chi_hoan_tien` (đang mở hoặc đóng < 7 ngày).
Cùng định dạng này cũng ghi vào `cskh_returns.message_note` (skill review-return-check).

## 1k. Khách muốn TRẢ CẢ ĐƠN khi đơn đang giao thiếu → tư vấn TRẢ HÀNG, không tư vấn đổi (chủ shop chốt 17/12/2026, case #27 thaiung000)

- Khách nói kiểu "cho em trả hàng luôn", "trả xong mới đủ tiền đặt lại", hoặc đã mở "Trả hàng và hoàn tiền" cho cả đơn →
  **KHÔNG gửi Case 4 (đổi size) nữa**. Gửi Case 6 *Tư vấn trả cả đơn khi đơn giao thiếu* (cùng file mẫu): xin lỗi vì giao thiếu,
  xác nhận shop duyệt trả hàng, bảo khách **giữ nguyên yêu cầu đang mở** (không bắt đổi lý do), hướng dẫn đưa hàng cho shipper.
- *(28/12/2026: thay bằng mục 1l.(4), chuyển sang mục Trả hàng rồi đóng phiếu gửi bù.)* Phiếu gửi bù **không huỷ ngay**: ghi `⚑ … huong=tra_hang` và `▸ [chờ anh] Khách trả cả đơn — không gửi bù; anh duyệt yêu cầu trả
  hàng trên sàn. LƯU Ý KHO: lệnh trả ghi <N> SP, hàng về chỉ có <N−M> vì mình giao thiếu`. Case **vẫn là lỗi kho · giao thiếu**
  (vẫn Ghi Sổ Kho — phiếu có nút), vẫn xếp Chat → Đánh giá → Trả hàng như thường (chủ shop chốt 17/12/2026).
- Chủ shop duyệt trả hàng xong → phiếu `cancelled`, `stall_reason` = `Khách trả cả đơn — không gửi bù`, dòng `▸ [xong]`.
- Khách hỏi "hoàn tiền phần thiếu rồi đặt lại được không" (thaiung000 10:38 17/12) → đó là *Chỉ hoàn tiền phần thiếu*: chủ shop
  quyết (`[chờ anh]`), task không tự hứa.

## 1h. LUỒNG NHANH — gửi xác minh cho khách ĐỒNG THỜI đưa chủ shop duyệt (chốt 21/11/2026, THAY mục 3 + 4 + 5 cũ)

> **Lịch sử 21/11/2026:** từng bỏ hẳn bước xác minh (cdaa392) rồi chủ shop yêu cầu THÊM LẠI cùng ngày. Bản hiện hành = mục này: tin xác minh gửi NGAY khi đủ thông tin, chạy song song với duyệt lần 1.

*Lý do:* chủ shop: "chờ khách xác nhận rồi mới sang a duyệt là bị chậm". Hai việc chạy SONG SONG, bên nào xong trước thì đi tiếp.

> **⭐ CHỐT 24/12/2026 — CÒN 1 LẦN DUYỆT (thay "duyệt lần 1 + lần 2").** Chủ shop: "phần duyệt gửi bù giờ làm khá đúng, sửa thành chỉ
> duyệt duy nhất 1 lần thứ 2 thôi là sẽ đẩy đơn vào sổ kho luôn". Task **tự tạo đơn SPX khi đủ điều kiện**, chủ shop chỉ duyệt khi đã có
> PDF + kết quả đối chiếu; bấm Duyệt là web ghi đơn vào Sổ Kho ngay. Đây là uỷ quyền thường trực của chủ shop cho việc tạo đơn SPX gửi bù.
> Chỗ nào trong skill còn ghi "duyệt lần 1" / `wait_approve_1` là bước bình thường → hiểu theo mục này.

1. **Điều kiện tự tạo đơn — ĐỦ CẢ 5, thiếu 1 là giữ `collecting`:** (a) khách đã gửi ảnh, và ảnh/lời khách **khớp với đơn gốc** (đúng đơn,
   số món nhận ít hơn số món đặt) — trước đây chủ shop nhìn ảnh ở lần 1, nay task phải tự đối chiếu và ghi rõ vào `item_evidence`;
   (b) SĐT + địa chỉ đủ dùng; (c) món thiếu chắc chắn `item_confidence=high` (medium/low → hỏi khách chọn món, mục 1c);
   (d) không còn yêu cầu nào `tt=mo` trên sàn (mục 1j); (e) đã ghi file dữ liệu chốt + `data_hash`.
   Ảnh mâu thuẫn với lời khách, hoặc khách nhắn từ nick khác chưa chắc là cùng người → `▸ [chờ anh]`, KHÔNG tạo đơn.
2. **Đủ 5 điều kiện**, trong CÙNG lượt: gửi tin xác minh cho khách rồi PATCH **thẳng `status=approved`** kèm `msg_verify_at`, `run_date` = hôm nay,
   `customer_confirmed_at` = null, để `approved_at` trống (không ai bấm). Ghi `▸ [đang làm] Đủ thông tin, đã gửi khách xác minh — đang tạo đơn SPX`.
   Làm luôn Pha A trong [resend-run-1500.md](resend-run-1500.md), **không chờ khách trả lời, không chờ chủ shop** (hàng chưa đi đâu cho tới khi chủ shop duyệt).
3. **Khách trả lời "đúng/ok"** lúc nào cũng được → chỉ ghi `customer_confirmed_at` + gửi tin ghi nhận (cờ `msg_ack_at` lên trước), không đổi trạng thái.
   Web hiện "✓ Khách đã xác nhận" / "Khách chưa trả lời tin xác minh" ngay trên thẻ chờ duyệt.
4. **Khách SỬA thông tin sau tin xác minh:**
   - Chưa `creating` → ghi lại file + `data_hash`, gửi tin xác minh mới, giữ `approved`.
   - Đã có đơn SPX, đang `wait_approve_2` → KHÔNG tạo đơn mới. PATCH `check_ok=false`, thêm vào `check_result` 1 dòng
     `✗ Khách sửa <mục> lúc HH:MM sau khi đã tạo đơn, đơn SPX đang sai`, ghi `▸ [chờ anh] Khách sửa thông tin sau khi tạo đơn — anh đừng duyệt, cần huỷ đơn SPX cũ`.
   - Đã `finalizing`/`done` → `▸ [chờ anh]` như trên + Telegram 1 dòng (hàng có thể sắp đi sai địa chỉ).
5. **Lượt chạy bị chặn không tạo được đơn** (chế độ quyền từ chối — từng gặp phiếu #36, #37 ngày 21/12/2026): KHÔNG tìm cách lách. PATCH
   `status=wait_approve_1` (điều kiện `status=in.(collecting,approved)`), ghi `▸ [chờ anh] Đủ thông tin nhưng lượt tự động bị chặn tạo đơn — anh bấm "Cho tạo đơn"`.
   Đây là chỗ DUY NHẤT còn dùng `wait_approve_1`.
6. **Phiếu cũ đang `wait_approve_1`:** đủ 5 điều kiện → chuyển `approved` rồi tạo đơn; `msg_verify_at` còn trống thì gửi tin xác minh trước (cờ lên trước).

## 1l. BỐN CHỖ TỪNG LÀM PHIẾU KẸT Ở "CHỜ ANH" (chủ shop chốt 28/12/2026, "làm hết luôn")

*Lý do:* 4 phiếu #34, #39, #40, #42 nằm im 3–4 ngày. Không phiếu nào hỏng thật: đều dừng ở `[chờ anh]` / `stalled` mà không có bước tự đi tiếp, cũng
không ai nhắc chủ shop. Khách #39, #40 phải tự nhắn hỏi "bh về", "shop ship cho e ch a?".
Áp dụng MỌI lượt quét, **cả phiếu cũ mà dòng cuối đang là `[chờ anh]`** thuộc 1 trong 4 loại này. Mâu thuẫn với chỗ khác trong skill thì theo mục này.

**(1) SPX đăng xuất → KHÔNG `stalled`** (thay "đủ 3 lần → stalled" cho riêng lỗi đăng nhập; #40 `ngabinh_27`: SPX đăng nhập lại rồi mà phiếu vẫn treo).
Giữ `status=approved`, không tính vào `attempts`; có SPX lại là lượt sau tự tạo đơn. Cách làm: bước A0b trong [resend-run-1500.md](resend-run-1500.md).

**(2) SĐT khách gửi KHÁC phần SĐT còn hiện trên đơn → hỏi khách 1 câu** (thay "báo Telegram / chờ anh"; #39 `_moshimoshi4`).
- Đọc lại ảnh SĐT (phóng to) trước, chắc là không đọc nhầm số.
- Gửi 1 lần: "Dạ mình nhận hàng bù ở số có đuôi <2 số cuối> đúng không ạ?" Thêm `sdtkhac@HH:MM` vào `hoi=` của dòng `☑` TRƯỚC khi gửi; đã có thì không
  gửi lại. Ghi `▸ [chờ khách] SĐT khác số trên đơn, đã hỏi khách xác nhận số đuôi <..>`. Khách im thì nhắc như mục 1e.
- Khách xác nhận **trong đúng hội thoại của nick đã đặt đơn đó** → tính là đủ SĐT, chạy tiếp mục 1h; ghi vào `item_evidence` "khách xác nhận nhận ở số
  khác số trên đơn, HH:MM". Khách đưa số khác → dùng số mới, gửi tin xác minh như thường.
- **Vẫn `[chờ anh]`** khi khách nhắn từ nick khác nick đặt đơn, hoặc cả tỉnh trong địa chỉ cũng khác đơn gốc (tránh người lạ lấy hàng bù).

**(3) Kho nói đóng đủ, khách nói thiếu → hỏi size ngay, camera giao cho kho, hạn 24 giờ** (#42 `phamtuanvu48`).
- Chưa rõ gửi bù món/size nào → hỏi khách ngay (mục 1c), không chờ camera. Khách xin đổi size món bù (L → M) và đã "đúng rồi ạ" thì sửa `item_summary`
  theo size MỚI, ghi rõ "đơn gốc thiếu L, khách xin bù M".
- Tra lượt quét đóng đơn để kho tìm đúng đoạn camera: `warehouse_outbound_checks?code=eq.<orig_tracking>&select=staff,co_staff,scanned_at` (giờ trả về là
  UTC, +7).
- Giao kho **1 lần/phiếu**: tìm `warehouse_notices` đã có `order_code` = mã vận đơn gốc + `category=thong_bao_chung` chưa; chưa có thì insert (`done=false`):
  `Xem camera đóng đơn <mã vận đơn>, <người quét> quét lúc HH:MM DD/MM: đủ <N> quần chưa? Báo lại anh Minh trong hôm nay`.
- Ghi `▸ [chờ anh] Đã giao kho xem camera lúc HH:MM, hạn 24 giờ`. KHÔNG tạo đơn, KHÔNG nhắn khách "đang xử lý đơn gửi bù" khi chưa có kết quả
  (25/12 #42 đã lỡ nhắn câu này trong lúc shop còn chưa quyết).
- Có kết quả: thiếu thật → `item_confidence=high`, chạy tiếp 1h. Đóng đủ, hoặc quá 24 giờ không ai xem → chủ shop quyết (tin nhắc sáng sẽ nêu).
- **Riêng phiếu #42: chờ chủ shop chốt hướng, lượt tự động KHÔNG tự làm bước nào ở mục (3) này** cho tới khi `owner_note` có dòng "Anh chốt".

**(4) Khách chọn trả hàng / hoàn tiền, không nhận gửi bù → chuyển sang mục Trả hàng rồi đóng phiếu gửi bù** (thay "phiếu gửi bù không huỷ ngay" ở
mục 1k, chốt 17/12; #34 `__dphgthao` bị ghi ~45 dòng "vẫn chờ" mà không có việc gì để làm). Làm theo thứ tự, thiếu bước nào thì CHƯA đóng:
1. Mở trang Trả hàng của sàn (mục 1i bước 1), thấy đúng yêu cầu của đơn này. Chưa có yêu cầu nào trên sàn → chưa đóng.
2. Dòng `cskh_returns` cùng `platform` + `order_code` phải có (chưa có thì tạo theo skill review-return-check): `shop_error_kind=giao_thieu`; còn mở thì
   `needs_action=true`. Nối vào `message_note` dòng `⚑` ĐỦ khoá, **bắt buộc `han=DD/MM HH:MM` khi sàn đang đợi SHOP phản hồi**, và dòng
   `▸` có lưu ý kho "lệnh trả N món, hàng về chỉ N−M món (tên món)".
3. Lỗi kho đã ghi sổ (phiếu có `✎ sokho=`) → không ghi lại. Chưa ghi → đặt `errlog_status=suggest` ở dòng `cskh_returns` để nút Ghi Sổ Kho còn hiện.
4. PATCH phiếu `status=cancelled`, `stall_reason='Khách chọn trả hàng / hoàn tiền — theo dõi ở mục Trả hàng'`, thêm `▸ [xong] …`.
Từ đó lượt review-return-check 08h/20h theo dõi yêu cầu; `scripts/watchdog.py` nhắn Telegram khi hạn `han=` còn ≤ 24 giờ. Khách đổi ý muốn nhận gửi bù
và đã rút yêu cầu → đưa phiếu về `collecting`.

**Nhắc chủ shop (thay "KHÔNG Telegram" 21/11/2026, chỉ cho đúng 2 loại tin này):** `scripts/watchdog.py` gửi **1 tin gộp mỗi sáng** (từ 08:30) các phiếu đang chờ
anh quá 24 giờ, và 1 tin khi hạn sàn của đơn giao thiếu còn ≤ 24 giờ. Task CSKH không tự nhắn Telegram thêm cho các việc này.

## 1g. SỔ KIỂM "KHÁCH ĐÃ GỬI GÌ" = dòng `☑` — CẤM hỏi lại thứ khách đã gửi (chốt 21/11/2026, case #9)

*Lý do (sự cố thật):* phiếu #9 `ntt1072006` (TikTok). 20/11 khách đã gửi **địa chỉ bằng chữ** và **SĐT bằng ảnh
chụp màn hình** (TikTok chặn gõ số). Lượt 22:15 không mở ảnh, ghi vào ghi chú "khách từ chối gửi SĐT". Lượt sáng
21/11 (09:36, `msg_remind_at`) tin vào ghi chú đó, soạn tin theo mẫu gộp "xin họ tên, SĐT và địa chỉ" → khách bị hỏi
lại cả thứ đã gửi. Chủ shop: "khách có gửi SĐT và địa chỉ rồi mà vẫn hỏi lại".

Gốc rễ: trước 21/11 phiếu **không có chỗ ghi "khách đã gửi gì"**. Mỗi lượt 15 phút tự đọc lại chat (hay bỏ qua tin
ảnh) rồi suy "còn thiếu gì" từ câu chữ tự do của lượt trước (`stall_reason`, `owner_note`) — một lượt đọc sai là các
lượt sau sai theo. **Nguồn sự thật duy nhất từ nay là dòng `☑` trong `owner_note`** (định dạng ở mục 1f.3, dòng cuối
thắng), mở rộng thêm phần "đã hỏi":

```
☑ sdt=1 diachi=1 anh=0 hoi=anh@22:15
```
`hoi=` liệt kê mục shop ĐÃ gửi tin hỏi (`sdt`, `diachi`, `anh`) kèm giờ gửi, cách nhau dấu phẩy; không có thì bỏ.
Web chỉ đọc 3 cặp `sdt/diachi/anh`, phần `hoi=` dành cho các lượt quét.

Quy tắc, áp dụng MỌI lượt quét có phiếu `collecting`:

1. **Đọc chat → ghi dòng `☑` ngay**, không chờ đủ. Khách gửi mục nào (bằng chữ HOẶC ảnh) thì ghi `=1` mục đó ngay
   lượt đó + cập nhật `recipient_masked` từng phần (có SĐT thì thêm `09******00`, có địa chỉ thì thêm `Tỉnh / Phường`).
   Tin ảnh của khách **bắt buộc mở ra đọc (phóng to)** trước khi kết luận thiếu gì — chưa mở ảnh thì chưa được hỏi.
2. **Trước khi soạn BẤT KỲ tin hỏi/nhắc → đọc dòng `☑` của phiếu.** Chỉ được nhắc tới mục `=0`. Mục `=1` →
   **cấm xuất hiện trong tin**, dù lượt trước ghi gì trong `stall_reason`/`owner_note`. Mẫu tin theo tổ hợp thiếu ở
   [resend-flow-batch-2026-11-17.md](resend-flow-batch-2026-11-17.md) mục "Hỏi thông tin nhận hàng — theo phần còn
   thiếu". Mẫu gộp "SĐT và địa chỉ" chỉ dùng khi **cả `sdt=0` và `diachi=0`** (bỏ chữ "họ tên" — tên lấy trên sàn, mục 1e).
3. **Mục đã hỏi (có trong `hoi=`) mà khách chưa trả lời → không hỏi lại**; chỉ nhắc 1 lần ở mốc 4h theo 1e.3, và tin
   nhắc cũng chỉ nêu mục còn `=0`. Gửi tin hỏi xong thì thêm mục đó vào `hoi=` cùng lượt.
4. **Ghi chú tự do không phải nguồn sự thật.** Thấy ghi chú lượt trước kiểu "khách từ chối gửi SĐT" / "chưa có SĐT"
   nhưng `sdt=0` và trong chat có tin ảnh chưa đọc → mở ảnh đọc lại trước, sửa dòng `☑`, rồi mới quyết hỏi hay không.
   Ghi dòng `▸` nói rõ "đã đọc ảnh HH:MM: có SĐT/địa chỉ" để lượt sau không đọc lại.
5. `stall_reason` khi còn thiếu ghi **đúng định dạng có dấu** `Thiếu: <SĐT|địa chỉ|ảnh, nối bằng " + ">` — chỉ liệt kê
   mục `=0`, không chèn thêm câu chữ về mục đã có. Đủ 3 mục `=1` → `stall_reason` null → mục 3 (tin xác minh).
6. Phiếu mở TRƯỚC 21/11 chưa có dòng `☑`: lượt đầu gặp phải đọc lại cả hội thoại (mở mọi ảnh) rồi ghi dòng `☑` trước
   khi làm gì khác.

## 2. Hỏi thông tin (`collecting`)

### ⚠️ Ảnh bằng chứng — BẮT BUỘC (chủ shop chốt lại 18/11/2026)

*(24/12/2026: không còn duyệt lần 1; task tự đối chiếu ảnh trước khi tạo đơn, chủ shop xem lại ảnh ở lần duyệt duy nhất. Ảnh vẫn BẮT BUỘC.)*
Lý do: chủ shop **mở chat khách, xem ảnh bằng mắt** xem có đúng
là thiếu / giao sai không, rồi mới duyệt. Không có ảnh = chủ shop không có gì để
đối chiếu. Hôm 17/11 case `vlbd_aivri` (Shopee) bị bỏ qua bước này vì file flow mới
làm rơi mất mẫu xin ảnh (lệch giữa các file) — không được lặp lại, kể cả khi đơn Shopee
tự tra được món/mã vận đơn.

- **Đọc lại cả hội thoại TRƯỚC khi xin ảnh** (chốt 18/11/2026 tối): khách ĐÃ gửi ảnh
  sản phẩm/gói hàng nhận được (thấy được là thiếu/sai), hoặc ảnh vỏ đơn → **KHÔNG gửi
  Tin xin ảnh vỏ đơn nữa**, ảnh đó đã đủ làm bằng chứng cho chủ shop duyệt; chỉ gửi tin
  xin họ tên/SĐT/địa chỉ, và đặt `msg_photo_at` = giờ khách gửi ảnh (để lượt sau không xin).
  Ảnh tem KHÔNG bắt buộc riêng — mã đơn/mã vận đơn tự tra được (khung đơn hàng webchat
  Shopee, `order_to_tracking.sh`). *Lý do:* case `obe9hvmo5o` 18/11 — khách đã gửi ảnh túi
  hàng chỉ có 1 quần lúc 22:26, vẫn bị xin "ảnh vỏ đơn" lúc 23:29; chủ shop: "khách đã gửi
  ảnh sp rồi mà sao còn hỏi lại" → bỏ.
- **Thứ tự tin của case (chủ shop chốt lại 23/11/2026, thay bản 22/11 "xin lỗi → xin ảnh"): Tin xin ảnh (không xin lỗi, chờ khách
  gửi) → Tin XIN LỖI → tin hướng xử lý "gửi bù miễn phí" → tin xin SĐT/địa chỉ + sản phẩm thiếu.** Khách có ảnh sẵn → bắt đầu từ tin xin lỗi.
  Tin xin lỗi ("Dạ, shop xin lỗi vì bên mình vừa có bạn ở kho mới vào làm nên đóng hàng bị thiếu ạ. Về vấn đề này mình chắc chắn sẽ note và báo lại anh quản lý để cải thiện ngay, mình xin phép đề xuất hướng xử lý như sau ạ.", mẫu + điều kiện bỏ qua ở
  [resend-flow-batch-2026-11-17.md](resend-flow-batch-2026-11-17.md)) gửi 1 lần/case, ghi `xl@HH:MM` vào `hoi=` trước khi gửi.
- Chưa có ảnh nào → gửi **Tin xin ảnh vỏ đơn** (mẫu ở [resend-flow-batch-2026-11-17.md](resend-flow-batch-2026-11-17.md))
  ĐẦU TIÊN (trước tin xin lỗi — 23/11/2026); khách gửi ảnh rồi mới tới tin xin lỗi, hướng xử lý, xin họ tên/SĐT/địa chỉ. Cờ `msg_photo_at` lên trước khi gửi (quy tắc chung).
- **Chưa có ảnh khách gửi trong chat → KHÔNG gửi tin xác minh, KHÔNG chuyển `approved`,
  KHÔNG đưa chủ shop duyệt** (trừ khi anh bấm "Duyệt dù thiếu ảnh"). Giữ `collecting`; nhắc khách theo mục 1e (4h, 1 lần).
  Cột `msg_photo_at` chưa có trên DB (chủ shop chưa chạy SQL) thì kiểm lịch sử chat
  xem đã xin ảnh chưa, đừng xin lại.
- Khi khách gửi ảnh: ghi vào `item_evidence` "khách gửi ảnh vỏ đơn/ảnh sản phẩm nhận được lúc HH:MM" (web hiện để anh
  mở chat xem ảnh rồi duyệt; KHÔNG Telegram — chốt 21/11/2026).

Cần đủ: ảnh bằng chứng (ảnh vỏ đơn HOẶC ảnh sản phẩm/gói hàng nhận được), món thiếu (mẫu, size, SL), SĐT, địa chỉ (tên lấy trên sàn). Thiếu mục nào hỏi
ĐÚNG mục đó (mẫu theo phần còn thiếu ở file flow-batch). Món thiếu chưa rõ → mở đủ mọi món của đơn (1f.1), vẫn chưa rõ thì hỏi khách 1 câu kèm
danh sách món (1c) — không báo chủ shop trừ khi khách không trả lời được.

Khi khách gửi ảnh: đọc ra tên, SĐT, địa chỉ; ghép SĐT với SĐT bị che trong đơn
(prefix/suffix phải khớp, xem Step 2 của SKILL.md). Tra mã vận đơn gốc:
`scripts/order_to_tracking.sh <mã đơn gốc>` → ghi `orig_tracking`.

Xác định món thiếu: từ lời khách + danh sách món của đơn gốc → `item_summary`,
`item_confidence` (high = khách nói rõ đúng 1 món; medium = suy từ lời nhân viên
hoặc đơn có nhiều món cùng loại; low = đoán), `item_evidence` (1-2 câu),
`order_items`.

## 3. Gửi tin xác minh → `approved` → tạo đơn luôn (mục 1h, chốt 24/12/2026; KHÔNG còn `verifying`, `wait_approve_1`)

1. Ghi **file dữ liệu chốt** cục bộ (NGOÀI git): `C:\sokho\resend-data\<platform>_<handle>_<mã đơn gốc>.json`
   với `name`, `phone` (dạng liền, vd `0900000000`), `address`, `item_name`
   (tên sản phẩm SPX theo `.claude/shared/notice_naming.md`), `item_summary`,
   `qty`, **`price`** (giá bán 1 món thiếu trên đơn gốc, số nguyên đồng, vd 150284 — SPX bắt khai "giá sản phẩm"), `orig_order_code`, `orig_tracking`.
   **BẮT BUỘC có thêm mảng `items` — mỗi món khác phân loại hoặc khác size là 1 phần tử (sửa lỗi 25/11/2026, lý do ở `notice_naming.md` mục 1):**
   ```json
   "items": [
     {"name": "Gửi bù - 587275116939019871 - Quần Chất Lông-Shin L",    "qty": 1, "price": 156800},
     {"name": "Gửi bù - 587275116939019871 - Quần Chất Lông-Shin 02 L", "qty": 1, "price": 156800}
   ]
   ```
   Đơn thiếu 1 món vẫn ghi `items` với 1 phần tử. `name` của 1 phần tử **không bao giờ chứa ` + `**; `qty` là số lượng của riêng món đó,
   `price` là giá 1 chiếc của món đó. `item_name` / `qty` cũ chỉ còn để đọc file cũ: `item_name` = tên phần tử đầu, `qty` = tổng số chiếc.
   Trong tin xác minh, mỗi món ghi 1 dòng `- Sản phẩm gửi bù: ...` riêng.
2. Gửi tin xác minh (mẫu duy nhất ở `SKILL.md` Step 2b; gửi thành 1 tin, xuống dòng bằng Shift+Enter, không Enter từng dòng) — các trường lấy từ **chính file này**.
3. PATCH: `status=approved`, `run_date` = hôm nay, `customer_confirmed_at` = null, `msg_verify_at`, `item_*`, `recipient_masked`,
   `orig_tracking`, `data_hash` = SHA-256 của file
   (`python -c "import hashlib,sys;print(hashlib.sha256(open(sys.argv[1],'rb').read()).hexdigest())" <file>`).

Khách sửa thông tin → ghi lại file, gửi tin xác minh mới, cập nhật `data_hash`
(đặt `msg_verify_at` mới). Cờ lên trước khi gửi như quy tắc chung.

## 4. Khách trả lời "đúng" tin xác minh (phiếu ở bất kỳ bước nào sau `msg_verify_at`)

Khách trả lời đúng ("đúng rồi", "ok"...) → gửi **Tin ghi nhận** (không hứa giờ, mẫu ở
[resend-flow-batch-2026-11-17.md](resend-flow-batch-2026-11-17.md); chốt 18/11/2026), PATCH `customer_confirmed_at`, `msg_ack_at` (cờ lên trước
khi gửi). KHÔNG đổi `status` (mục 1h.3, chốt 24/12/2026). Đơn đã xong, khách đã nhận mã vận đơn → chỉ ghi `customer_confirmed_at`, không gửi tin ghi nhận nữa.

Khách trả lời mà không rõ có xác nhận không → không đoán, đọc lại cả hội thoại;
vẫn không rõ thì hỏi lại 1 câu ngắn "Thông tin trên đã đúng chưa bạn nhỉ ạ?".

## 5. Nhắc / treo

- `collecting` im ≥ 4 giờ → nhắc 1 lần theo mục 1e (chỉ nêu mục còn `=0`). Khách chưa trả lời tin xác minh thì KHÔNG
  nhắc (đã gửi đủ rồi; đơn đi tiếp, không cần khách).
- Quá 72h vẫn im ở `collecting` → `status=stalled`, `stall_reason='Khách im > 72h'`. Chủ shop xử lý trên web.
- Phiếu chờ duyệt (`wait_approve_2`) gần 15h10: web tự hiện hạn + cảnh báo (KHÔNG Telegram, chốt 21/11/2026 thay cho Telegram nhắc 14h30/14h50). Duyệt muộn vẫn được,
  chỉ đi ngày mai; không còn "trượt phiên" hay tin xin lỗi riêng (chốt 18/11/2026).

## Telegram ngoài ý muốn

*(28/12/2026: bỏ "SĐT không khớp phần che" khỏi mục này, hỏi khách theo mục 1l.(2); SPX đăng xuất theo mục 1l.(1).)*
Lỗi lặp, kẹt hộp quyền, đọc ảnh không ra → báo Telegram
1 tin ngắn nêu rõ case nào, lỗi gì; đặt `stalled` nếu không tự gỡ được.

## Khách gửi SĐT bằng ẢNH chụp màn hình = ĐÃ gửi SĐT (chốt 21/11/2026, case #9 ntt1072006)

TikTok chặn khách gõ SĐT trong chat; khách làm theo hướng dẫn thì chụp màn hình rồi gửi ảnh ("số điện thoại em ko gửi
dc, shop xem ảnh giúp em"). Lượt quét 20/11 22:15 hiểu nhầm thành "khách từ chối gửi SĐT". Quy tắc: tin ảnh của khách luôn
PHẢI mở ra đọc (phóng to) — thấy SĐT/địa chỉ trong ảnh thì tính là đã có. Đọc không ra số thì KHÔNG ghi "khách từ chối";
hỏi lại 1 lần bằng câu "ảnh hơi mờ" (chốt 16/12/2026), vẫn không ra thì ghi "SĐT nằm trong ảnh, task đọc không ra — chủ shop mở chat xem" và đẩy lên Sổ Vận Hành.

## GHI TIẾN ĐỘ MỖI BƯỚC (chốt 21/11/2026) — bắt buộc

Mọi bước ở trên (phát hiện, hỏi khách, nhắc, gửi xác minh, khách xác nhận, báo chủ shop...) phải kèm 1 dòng `▸` thêm vào
`owner_note` của phiếu theo [tien-do-xu-ly.md](../../../shared/tien-do-xu-ly.md) (có bảng các bước + nhãn `[đang làm]/[chờ khách]/[chờ anh]/[xong]`).
Web đo thời gian ở bước cuối và hiện ⚠ khi kẹt; chủ shop theo dõi tiến độ trên Sổ Vận Hành, không dùng Telegram.
Phiếu nào phát hiện giao thiếu từ BẤT KỲ nguồn nào cũng phải mở ngay + ghi dòng đầu tiên, để hiện lên sổ.

## Khách gửi SĐT bằng ẢNH chụp màn hình = ĐÃ gửi SĐT (chốt 21/11/2026, case #9 ntt1072006)

TikTok chặn khách gõ SĐT trong chat; khách làm theo hướng dẫn thì chụp màn hình rồi gửi ảnh ("số điện thoại em ko gửi
dc, shop xem ảnh giúp em"). Lượt quét 20/11 22:15 hiểu nhầm thành "khách từ chối gửi SĐT" → ghi sai "Thiếu: SĐT".
Quy tắc: tin ảnh của khách luôn PHẢI mở ra đọc (phóng to ảnh) — thấy SĐT/địa chỉ trong ảnh thì tính là đã có. Đọc không ra
số thì KHÔNG ghi "khách từ chối"; hỏi lại 1 lần bằng câu "ảnh hơi mờ" (chốt 16/12/2026), vẫn không ra thì ghi "SĐT nằm trong ảnh, task đọc không ra — chủ shop mở chat xem" và đẩy lên Sổ Vận Hành.
