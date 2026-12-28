---
name: resend-missing-item
description: Handle a customer report of a missing item from their order ("giao thiếu", "thiếu hàng", "gửi thiếu 1 cái...") -- runs on schedule every 15 minutes to scan the inbox for customers reporting missing items and handle them proactively (ask for order photo + phone/address/missing item via the canned message, then notify the shop owner on Telegram before creating the SPX order); also use whenever the shop owner says they shipped an order short and need to send the missing piece, or pastes a screenshot of an order showing a missing-item complaint. Covers tracking down the customer's full phone number (often masked in the platform's order view), creating a replacement shipment on SPX Express, logging it in Sổ Kho Pyjama (including the easy-to-miss step of actually uploading the label PDF to storage, not just the filename), and sending the customer a final delivery-info confirmation with the standard message template.
---

# Gửi bù hàng giao thiếu

> **Câu chữ nhắn khách mới nhất (chốt 23/11/2026):** tin xin lỗi + lý do, tin hướng xử lý "gửi bù miễn phí", tin xin ảnh,
> tin xin thông tin gộp sản phẩm thiếu, cách 3 tờ giấy — ở [../../shared/hau-mai-mau-tin-moi-nhat.md](../../shared/hau-mai-mau-tin-moi-nhat.md)
> mục "Case 1". Lệch với câu nào trong skill này thì theo file đó. Tiến độ ghi Sổ Vận Hành, không Telegram cho việc thu thập.

> **Lấy SĐT / địa chỉ khách (chốt 16/12/2026) — đọc [lay-thong-tin-khach-16-12.md](references/lay-thong-tin-khach-16-12.md) trước khi xin thông tin:** Shopee xoá ảnh + tin có SĐT dạng số;
> ảnh tem Shopee đã có sẵn tên + địa chỉ nên chỉ xin SĐT viết bằng chữ; cách đọc SĐT lóng; ảnh mờ thì hỏi lại 1 lần; khách NÓI RÕ
> mua sàn kia (hiếm, luôn tra đơn trên sàn đang chat trước) thì xin mã đơn "sàn cam" / "sàn đen", không nói tên sàn đối thủ, và nhắn mã vận đơn đúng nơi khách đang chat.

> **Kho gửi TRÙNG / THỪA → tạo đơn SPX cho shipper qua nhà khách lấy hàng về shop (chốt 18/12/2026):** người gửi = khách
> (thêm qua "Sổ địa chỉ → + Địa chỉ mới", KHÔNG bấm "Chỉnh sửa"), người nhận = kho, "Người nhận thanh toán phí", gửi khách mã
> để ghi lên túi — [lay-hang-thua-ve-shop.md](references/lay-hang-thua-ve-shop.md).

## ⛔ BƯỚC 0 — CHỈ CHẠY TRÊN MÁY WINDOWS (bắt buộc, làm trước mọi thứ)

Chạy `hostname`. Nếu kết quả **không phải `DESKTOP-N7T8LNP`** (vd máy Mac)
→ **DỪNG NGAY**: không mở trình duyệt, không nhắn khách, **không gửi
Telegram**, chỉ trả lời 1 câu "Bỏ qua: việc này chỉ chạy trên máy Windows."
Chủ shop chốt 2026-10-21: mọi công việc chạy trên Windows, tránh 2 máy làm
trùng (khách bị nhắn 2 lần, Telegram nhận 2 báo cáo).


## What this is for

Shop owner ships an order short (quên bỏ 1 món vào gói) and finds out when
the customer complains. This skill covers the whole resend flow end to end:
find the order → get the customer's real phone number → create a
replacement shipment on SPX Express → log it in Sổ Kho Pyjama → send the
customer a screenshot + message to double-check the delivery info.

Trigger:
- **Chạy theo lịch 15 phút/lần, cả ngày** (chốt 2026-10-13): tự quét inbox
  tìm khách báo thiếu hàng, thấy là chủ động xử lý luôn — xem Step 0.
- Hoặc shop owner says something like "a gửi thiếu cho khách 1 cái X",
  pastes an order screenshot with a missing-item context, or says "gửi bù"
  for an order.

> **Gửi bù LUÔN tạo trực tiếp trên SPX, không qua Sapo (chủ shop chốt 25/11/2026):** đơn gốc của khách trên sàn đã trừ kho
> thật rồi, tạo đơn Sapo nữa là trừ kho 2 lần. Ngược lại đơn gửi mẫu KOC thì tạo qua Sapo để trừ kho thật — bảng ở
> [notice_naming.md](../../shared/notice_naming.md) mục đầu.
>
> **Phiếu có khách bấm hoàn tiền (`⚑ hoantien=1`):** mỗi lượt phải mở trang Trả hàng/Hoàn tiền của sàn (Shopee + TikTok) kiểm
> trạng thái, đã hoàn xong thì đóng phiếu, không gửi bù (chốt 25/11/2026) — [resend-collect-verify.md](references/resend-collect-verify.md) mục 1i.
>
> **Khách còn yêu cầu hoàn tiền / trả hàng ĐANG MỞ (chốt 17/12/2026, case #30 an.le2k7):** KHÔNG tạo đơn, KHÔNG xác minh,
> nhờ khách RÚT yêu cầu trước (Case 5 mẫu tin); ghi mỗi yêu cầu 1 dòng `⚑ yc=… tt=mo|dong mo=… dong=… tien=… sl=… thieu=…` để sổ
> hiện mở/đóng khi nào + "sai với thực tế" khi số SP yêu cầu ≠ số thiếu — mục 1j. **Khách muốn trả CẢ ĐƠN** (case #27 thaiung000):
> tư vấn trả hàng, không tư vấn đổi, vẫn là lỗi kho giao thiếu, ghi chú kho "hàng về thiếu" — mục 1k.

## ✅ LUỒNG HIỆN HÀNH (từ 17/11/2026) — đọc trước, thay cho phần "Hard rule" và Step 0 dưới đây

**⭐ CHỐT 24/12/2026: chỉ còn 1 LẦN DUYỆT** (thay "duyệt 2 lần" 17/11). Đủ ảnh + SĐT + địa chỉ + món thiếu, không còn yêu cầu mở trên sàn → task tự
tạo đơn SPX ngay trong lượt; chủ shop duyệt 1 lần trên tab "Hậu mãi" của Sổ Vận Hành (bảng `resend_cases`) khi đã có PDF + đối chiếu, bấm là
đơn vào Sổ Kho luôn. Điều kiện đầy đủ: mục 1h [resend-collect-verify.md](references/resend-collect-verify.md). Chi tiết:

| Việc | Ai làm | Tài liệu |
|---|---|---|
| Phát hiện, hỏi thông tin, gửi tin xác minh, chốt dữ liệu, ping Telegram | task **CSKH inbox** (4 task) | [resend-collect-verify.md](references/resend-collect-verify.md) |
| Tạo đơn SPX, tải PDF, tự đối chiếu | lượt CSKH làm ngay; task `resend-create-1500` (15h, 15h20) dự phòng | [resend-run-1500.md](references/resend-run-1500.md) pha A |
| Ghi Sổ Kho (web tự ghi lúc bấm Duyệt) + nhắn khách | lượt CSKH; task `resend-finalize-1545` (15h45, 18h45) dự phòng | [resend-run-1500.md](references/resend-run-1500.md) pha B |
| Tổng quan, mẫu tin khách, quy tắc chống trùng | — | [resend-flow-batch-2026-11-17.md](references/resend-flow-batch-2026-11-17.md) |

**⭐ CHỐT 28/12/2026 — 4 chỗ từng làm phiếu kẹt** (SPX đăng xuất, SĐT khác đơn, kho nói đóng đủ thì vẫn gửi bù không chờ camera, khách chọn trả hàng): mục 1l
[resend-collect-verify.md](references/resend-collect-verify.md) + bước A0b [resend-run-1500.md](references/resend-run-1500.md).

Hệ quả cần nhớ:
- Task CSKH **tự tạo đơn SPX** khi đủ điều kiện mục 1h.1 (chốt 24/12/2026, thay "task CSKH KHÔNG tạo đơn"), không xin "ok" qua
  Telegram/PushNotification. Hàng chỉ đi khi chủ shop bấm nút Duyệt trên web.
- Các Step 1b/2/2b/3/4/5 bên dưới vẫn là **hướng dẫn thao tác chi tiết** (tìm đơn,
  ghép SĐT, form SPX, Sổ Kho, ảnh chụp đơn), nhưng mẫu tin xin thông tin / xác minh
  / sau xác nhận lấy ở file flow-batch (đã đổi giọng văn 17/11/2026).
- Dùng tay khi chủ shop nhờ trực tiếp trong chat ("gửi bù cho khách X"): vẫn làm
  như hôm 16/11 được, nhưng **nên mở dòng `resend_cases`** để tab web và chống trùng
  thấy case này.

## (CŨ — đã thay bằng luồng hiện hành ở trên) Hard rule: confirm before clicking "Tạo đơn" on SPX

Creating the SPX shipment submits the customer's personal data (phone,
address) and is a real shipment the shop pays for. Fill in the whole form,
then **stop and show a summary** (recipient, phone, address, item, COD
y/n, who pays shipping) and wait for an explicit "ok" before clicking
"Tạo đơn". Khi chạy theo lịch **trong phiên Claude Code mở liên tục**
(cách chính, chốt 2026-10-13): gửi `PushNotification` ngắn về điện thoại
("Duyệt gửi bù đơn <mã gốc>: <SKU>, <tên khách>"), viết bản tóm tắt đầy đủ
ngay trong phiên, rồi chờ chủ shop gõ "ok" trong phiên đó. Dự phòng (phiên
chạy headless, không ai trả lời được): gửi bản tóm tắt đó + ảnh form qua Telegram ([reference_telegram_bot](../daily-warehouse-report/references/reference_telegram_bot.md)), kèm mã đơn gốc
và dòng "Trả lời: ok <mã đơn gốc> để tạo đơn". Các lượt quét 15 phút sau
đọc tin trả lời Telegram (`getUpdates`); thấy "ok <mã đơn gốc>" thì điền lại
form và bấm "Tạo đơn". Chưa có "ok" thì không làm gì với case đó.
- Chỉ tính "ok" gửi từ đúng chat của chủ shop (`chat_id` 1874515158). Tin
  từ chat khác bỏ qua.
- Mã đơn trong "ok" phải khớp đúng case đang chờ. "ok" trống không kèm mã
  thì không tạo đơn, nhắn lại hỏi mã nào.
- Telegram chỉ giữ tin chưa đọc khoảng 24 tiếng, và `getUpdates` không
  dùng được nếu bot đang gắn webhook — lần đầu cài phải chạy thử. This matches the general policy in
[feedback_confirm_before_pricing](../../shared/feedback_confirm_before_pricing.md) — order-creation counts as the kind of
thing to confirm first; the Sổ Kho logging afterward does not (internal
bookkeeping, just do it and report).

## Quick reference

**Supabase (Sổ Vận Hành + Sổ Kho Pyjama share one project):**
- URL: `https://dyvublxyrldmmnsrfvpz.supabase.co`
- anon key: `SUPABASE_ANON_KEY` in `so-van-hanh-pwa/init.js` — same key
  works for both `apikey` and `Authorization: Bearer` headers, and for
  both REST (`/rest/v1/...`) and Storage (`/storage/v1/...`) endpoints.
- Tables: `warehouse_error_log` (shop's own mistake log) and
  `warehouse_notices` ("📌 Việc cần làm" — staff tasks). Full column
  reference: `references/sokho_fields.md`.
- Storage bucket: **`notices-pdf`** (public) — see Step 4, this is the
  part that's easy to forget.

**Sapo (để đổi mã đơn hàng của sàn sang mã vận đơn):** key ở
`~/.config/sapo/credentials.json`, dùng qua
`scripts/order_to_tracking.sh`. Bắt buộc chạy trước khi ghi sổ lỗi —
xem Step 4 và `references/sapo_tracking_lookup.md`.

**SPX Express (create a replacement shipment manually, outside the
marketplace's own fulfillment):** `https://spx.vn/spx-admin/single-order/create`
→ "Single Create". Needs an already-logged-in SPX session in the browser
(check for the account name top-right, e.g. "ng\*\*\*\*"); sender is
already saved as "Sometime".

**TikTok Shop Seller Center chat** (to find the order/customer and send
the confirmation message):
`https://seller-vn.tiktok.com/chat/inbox/current?oec_seller_id=7494594978743617682&shop_region=VN`

**Message templates (Google Sheet "Chính sách xử lý lỗi SP, DV",
id `1X08EPdWfJeiP4aQGzcA35UGtmTjzbUYcC0jidU-05WE`, tab "Mau tin nhan"):**
row 33 = post-resend confirmation message ("Đưa ra hướng xử lý" / "Sau
khi gửi bù hàng") — asks the customer to double-check delivery info, with
the `spx.vn/track` tracking link. Use this tab the same way
[project_koc_inbox_messaging_rules](../../shared/project_koc_inbox_messaging_rules.md) uses the KOC "inbox" tab — read the
live row, don't paraphrase from memory, the shop owner edits these over
time.

**Sổ Kho Pyjama app (where the "Xem PDF" button lives):**
`https://nguyentheminh0610-ai.github.io/so-kho-pyjama`

## Step 0 (chạy theo lịch): quét inbox tìm khách báo thiếu hàng

1. **Dùng Claude in Chrome** cho cả 2 sàn — KHÔNG dùng built-in browser
   (built-in browser không có session đã đăng nhập):
   - **TikTok Shop**: `select_browser` deviceId TikTok ([reference_chrome_browsers](../../shared/reference_chrome_browsers.md)),
     rồi mở link inbox ở Quick reference.
   - **Shopee**: `select_browser` deviceId Shopee ([reference_chrome_browsers](../../shared/reference_chrome_browsers.md)),
     rồi mở `https://banhang.shopee.vn/webchat/conversations`.
   Xem các hội thoại có tin mới từ khách kể từ lượt quét trước (~15 phút).
   Danh sách Shopee hiện bên trái kèm giờ + preview tin cuối + chấm chưa
   đọc, đủ để phân loại mà không cần mở từng hội thoại (mở hội thoại sẽ
   đánh dấu đã đọc, tránh nếu được).
2. Chỉ xử lý tin nhắn khách **báo thiếu hàng** ("thiếu", "giao thiếu",
   "không có cái quần/áo", "thiếu 1 bộ"...). Mọi tin nhắn khác: bỏ qua,
   không trả lời, không đánh dấu đã đọc nếu tránh được.
3. Trước khi nhắn, đọc lại cả hội thoại:
   - Shop/người khác đã trả lời case này rồi → bỏ qua (đang có người xử lý).
   - Đã gửi tin hỏi thông tin (Step 1b) rồi → không gửi lại, chỉ kiểm tra
     khách đã trả lời đủ chưa.
   - Khách muốn HOÀN TIỀN thay vì nhận gửi bù (chốt 22/11/2026, thay cho "không trả lời, báo Telegram"):
     hướng dẫn khách tự bấm hoàn tiền trên sàn, đẩy lên Sổ Vận Hành — xem
     references/resend-collect-verify.md mục 1 ("Khách muốn hoàn tiền").
   - Khách bực/doạ đánh giá xấu nhưng KHÔNG đòi hoàn tiền → xử lý như case thường (chốt 22/11/2026).
   - Quá 15 ngày kể từ ngày "Đã giao" → từ chối khéo, không gửi bù; thiếu dây rút / tag mác trên 1 chiếc quần = hàng lỗi,
     không phải giao thiếu (cả 2 chốt 23/11/2026) — xem references/resend-collect-verify.md mục 1.
4. Case mới → Step 1b. Case khách đã gửi đủ thông tin → Step 2 trở đi.
5. Lượt quét không có gì mới → kết thúc im lặng, không gửi Telegram.

## Step 1b: hỏi khách ảnh đơn hàng + thông tin gửi bù

Cần đủ 4 thứ: (a) ảnh bằng chứng — ảnh vỏ đơn hàng (tem/mã vận đơn) HOẶC ảnh
sản phẩm/gói hàng khách nhận được (chốt 18/11/2026), (b) sản phẩm thiếu
(mẫu, size, số lượng), (c) họ tên + SĐT, (d) địa chỉ nhận hàng gửi bù.

Dùng **đúng nguyên văn 2 tin nhắn chủ shop đã soạn** (chốt 2026-10-13),
không tự diễn đạt lại. Thiếu mục nào thì chỉ gửi tin của mục đó:

**Tin 1 (hỏi thông tin nhận hàng + sản phẩm thiếu)** — **chỉ dùng cho TikTok từ 16/12/2026**; Shopee dùng câu ở
[lay-thong-tin-khach-16-12.md](references/lay-thong-tin-khach-16-12.md) mục 2. Chốt 23/11/2026, thay bản cũ; quy tắc bỏ/giữ phần sản phẩm và
"cách 3 tờ giấy" (chỉ khi khách không biết làm) ở references/resend-flow-batch-2026-11-17.md:
```
Dạ bạn cho shop xin họ tên, SĐT, địa chỉ nhận hàng và sản phẩm bị thiếu (tên mẫu, size, số lượng) để shop gửi bù nhé ạ. Vì sàn không cho gửi SĐT và địa chỉ qua tin nhắn, bạn gửi giúp shop thông tin đó bằng ảnh nhé ạ (ảnh chụp màn hình ghi chú điện thoại, hoặc ảnh chụp phần thông tin giao hàng của đơn trên sàn).
```

**Tin 2 (xin ảnh vỏ đơn)** — CHỈ khi khách chưa gửi ảnh nào. Khách đã gửi ảnh
sản phẩm/gói hàng nhận được thì KHÔNG gửi tin này (chốt 18/11/2026, xem
references/resend-collect-verify.md mục 2):
```
Để shop kiểm tra và hỗ trợ gửi bù sản phẩm còn thiếu cho bạn nhanh nhất, bạn chụp giúp shop 1 tấm ảnh phần vỏ đơn hàng (tem/mã vận đơn dán bên ngoài túi/hộp) gửi qua đây giúp shop nhé ạ.
```

**Tin 0 (xin lỗi)** — 1 tin riêng, 1 lần/case, gửi **SAU KHI khách đã có ảnh** (chủ shop chốt lại 23/11/2026, thay "gửi
trước mọi tin" ngày 22/11; mẫu + điều kiện bỏ qua ở references/resend-flow-batch-2026-11-17.md):
```
Dạ, shop xin lỗi vì bên mình vừa có bạn ở kho mới vào làm nên đóng hàng bị thiếu ạ. Về vấn đề này mình chắc chắn sẽ note và báo lại anh quản lý để cải thiện ngay, mình xin phép đề xuất hướng xử lý như sau ạ.
```

Ngay sau Tin 0 gửi **tin hướng xử lý** (23/11/2026): `Mình sẽ gửi bù miễn phí sản phẩm còn thiếu cho bạn ạ.`

**Thứ tự (chốt 23/11/2026):** case mới chưa có ảnh → gửi **Tin 2 (xin ảnh vỏ đơn) TRƯỚC, không xin lỗi**, chờ khách gửi ảnh;
có ảnh rồi → Tin 0 (xin lỗi), tin hướng xử lý, rồi Tin 1. Khách gửi ảnh ngay từ đầu → bắt đầu luôn từ Tin 0. Sản phẩm thiếu (b)
thường khách đã nói ngay trong tin báo thiếu. Chưa rõ mẫu/size/số lượng → **hỏi luôn trong Tin 1** (chốt 23/11/2026,
thay cho "không tự hỏi, báo Telegram").

TikTok chặn gửi SĐT dạng số, nên khách sẽ gửi ảnh chụp ghi chú (Shopee thì xoá cả ảnh, xem file 16-12). Đọc
ảnh đó, ghép với SĐT bị che trong đơn (Step 2) để xác nhận. Sau đó các lượt quét 15 phút tự kiểm tra khách đã trả lời
chưa — không cần `loop` riêng.

## Step 1: find the order and the missing item

From whatever the shop owner pasted/said, get: order code, the SKU/item
that's missing (name + size), and which platform/chat the customer is in
(TikTok Shop Seller Center chat is the usual place — search the inbox by
the customer's handle, or by the order code in "Đơn hàng" panel on the
right once a conversation is open).

## Step 2: get the customer's full phone number

The order detail view shows the phone **masked** (e.g. `(+84)03******50`
— first 2 and last 2 digits visible). Don't ask the shop owner for it
first — check the chat history instead:

1. Open the customer's conversation, scroll to see if CSKH already asked
   for the phone number ("dạ sdt nữa ạ") and whether the customer replied.
2. TikTok's chat blocks raw phone numbers in messages for "security"
   reasons, so customers find workarounds — e.g. dropping the leading
   `0` (`366006450` instead of `0366006450`), adding spaces/dashes, etc.
   **Reconstruct the real number** by matching what the customer sent
   against the masked pattern from the order view: prefix/suffix must
   line up (`03______50` + customer's `366006450` → `0366006450`).
3. If the customer hasn't replied yet: chạy theo lịch thì cứ kết thúc,
   lượt quét 15 phút sau tự kiểm tra lại. Khi được gọi tay trong chat thì
   đây là a genuine wait, not something to poll aggressively. Use the `loop` skill in dynamic
   self-pacing mode (no fixed interval), checking the chat every
   ~20-30 minutes, `noop: true` each time nothing changed. Stop the loop
   as soon as the number shows up and move to Step 3 in the same turn —
   don't make the shop owner re-trigger anything.
4. **Browser tabs can drop out of Claude's tab group** across a long
   `/loop` wait (observed: the chat tab silently closed between wakeups).
   Call `tabs_context_mcp` first on each wakeup and reopen/re-navigate if
   the tab is gone, rather than assuming it's still there.

**Don't wait on the recipient's real name the same way** (shop owner's
explicit call, 2026-10-07): phone number and address are the two fields
that actually matter for delivery — SPX still requires *something* in
the "Tên" field, so when it's not available (order view and order-detail
page both mask it, same as phone — no reveal option, confirmed), just use
the customer's **TikTok handle** (e.g. `tmth000`) as the name and move
straight to Step 3. Don't open a second ask-and-wait loop for the name
alone once phone + address are already in hand.

## Step 2b: nhắn khách xác minh lại thông tin — trước khi tạo đơn

Đủ tên, SĐT, địa chỉ, sản phẩm thiếu rồi thì **chưa tạo đơn ngay**. Gửi
khách tin xác minh dưới đây, điền đúng dữ liệu đã ghép được (chốt
2026-10-13). Phân loại ghi bằng tên trong `.claude/shared/sku_names.json`,
không ghi mã SKU.

```
Dạ shop xin lỗi bạn rất nhiều vì đơn hàng của bạn bị thiếu sản phẩm, mong bạn thông cảm cho shop ạ. Shop xác nhận lại thông tin gửi bù cho bạn nhé ạ:
- Người nhận: <tên>
- SĐT: <sđt>
- Địa chỉ: <địa chỉ>
- Sản phẩm gửi bù: <tên phân loại> - size <size> - số lượng <n>
Bạn kiểm tra giúp shop thông tin trên đã chính xác chưa ạ. Bạn xác nhận giúp shop để shop tạo đơn gửi bù cho bạn sớm nhất nhé ạ.
```
Thiếu nhiều món khác nhau → lặp dòng `- Sản phẩm gửi bù: ...` cho từng món, mỗi
món 1 dòng với số lượng riêng (25/11/2026), không gộp vào 1 dòng.

**Đây là mẫu DUY NHẤT của tin xác minh** (chốt 22/11/2026, thay cho 2 bản lệch
nhau từng có ở đây và ở `references/resend-flow-batch-2026-11-17.md`; bản trên
là bản 17/11 "giọng nhẹ hơn", đang được task dùng thật).

**Gửi thành MỘT tin duy nhất, đúng thứ tự dòng như mẫu** (chốt 22/11/2026).
*Lý do:* case `_ciara07_` 22/11 — tin xác minh hiện ra thành 5 bong bóng rời,
dòng Địa chỉ lên đầu, Người nhận/SĐT nằm sau Sản phẩm; khách khó đọc, trông
khác hẳn mẫu. Nguyên nhân nhiều khả năng: ô chat TikTok **gửi tin ngay khi
bấm Enter**, nên gõ từng dòng rồi Enter là mỗi dòng thành 1 tin (skill trước
đây không dặn cách xuống dòng). Cách làm:
- Xuống dòng trong ô chat bằng **Shift+Enter**, KHÔNG dùng Enter; chỉ bấm Enter
  một lần duy nhất sau khi đã gõ xong toàn bộ tin.
- Trước khi bấm gửi, chụp/đọc lại ô nhập: phải đủ 6 phần theo đúng thứ tự
  (lời xin lỗi → Người nhận → SĐT → Địa chỉ → Sản phẩm → câu đề nghị xác nhận).
- Sau khi gửi, đọc lại khung chat: nếu tin bị tách thành nhiều bong bóng hoặc
  sai thứ tự thì ghi `▸` vào sổ để chủ shop biết, và các lượt sau KHÔNG gửi lại
  bản thứ hai chỉ vì lý do hình thức (khách đã đọc được đủ thông tin).

- Sàn có thể chặn tin có SĐT dạng số liền. Lần đầu chạy, thử ghi SĐT có
  dấu cách (vd `0366 006 450`). Vẫn bị chặn thì gửi tin xác minh dạng ảnh
  (gõ nội dung vào khung ghi chú, chụp màn hình), rồi ghi lại cách nào
  dùng được vào đây.
- **Trên Shopee dòng SĐT ghi bằng chữ, không ghi số** (chốt 16/12/2026, [lay-thong-tin-khach-16-12.md](references/lay-thong-tin-khach-16-12.md) mục 5).
- Khách xác nhận đúng → sang Step 3.
- Khách sửa thông tin → cập nhật, gửi lại tin xác minh với thông tin mới.
- Khách chưa trả lời → chờ, các lượt quét 15 phút sau kiểm tra lại.
- Chỉ khi khách đã xác nhận mới báo chủ shop qua Telegram để duyệt tạo
  đơn (Hard rule).

## Step 3: create the replacement shipment on SPX Express

1. Go to `spx.vn/spx-admin/single-order/create` → "Single Create" (or
   reuse an already-open tab from earlier in the session).
2. In "2. Địa chỉ người nhận", paste `Tên, SĐT, Địa chỉ` as one line into
   the "Nhập tự động" box and click "Dán và nhập tự động" (label flips to
   "Tự động điền" after first use) — it parses phone/name/address and
   even auto-selects the right Tỉnh/Phường for the "Địa chỉ MỚI (2 cấp)"
   format (phường cũ đã gộp vào phường mới, vd Gia Cẩm → Phường Việt Trì — đây là ĐÚNG, xem resend-run-1500.md). Quick-check the parsed fields (số điện thoại, tên, tỉnh) rather than second-guessing the ward. The ward auto-select is reliable.
3. **"6. Thông tin gửi hàng" → "Thời gian lấy hàng" dropdown defaults to
   *today as of whenever the page first loaded in this session*.** If
   you fill the form, wait (e.g. across a loop checking for the phone
   number), and submit on a later day, this will still show the stale
   date — reopen the dropdown and pick today's actual date option before
   submitting, or SPX will reject/mis-schedule the pickup.
4. "4. Thông tin bưu gửi" → "Thêm sản phẩm mới", type the item name (free
   text, becomes a reusable saved product), fill giá sản phẩm.
   **Tên sản phẩm bắt buộc theo `.claude/shared/notice_naming.md`**:
   `Gửi bù - <mã đơn gốc> - Quần <tên phân loại> <size>`, vd
   `Gửi bù - 586437463013230236 - Quần Chất Lông-Shin XL`. Ô tên là dạng
   chọn/tạo: gõ xong phải bấm dòng "tạo mới" trong dropdown, đừng Escape
   (Escape xoá chữ), và **đừng chọn sản phẩm cũ gợi ý sẵn** (vd
   `Quần Lông Sometime - Chất Lông-Shin - XL`) — nhãn sẽ in tên sai. Đơn KOC
   thì ghi `Gửi KOC - <tên KOC> - Quần <tên phân loại> <size>`. Số lượng
   defaults to 1 (correct — you're sending the one missing piece).
   **Gửi bù / gửi KOC từ 2 món khác nhau trở lên (khác phân loại hoặc khác size): lặp lại
   "Thêm sản phẩm mới" cho TỪNG món, mỗi món 1 dòng riêng với số lượng riêng —
   CẤM gộp `Quần A + Quần B` vào 1 tên rồi để SL 2** (sửa lỗi 25/11/2026, đơn
   SPXVN06351246242B in nhãn gộp; xem `.claude/shared/notice_naming.md` mục 1).
   **Khối lượng (weight) field only accepts whole numbers** — typing
   `0.3` gets mangled (the `.` and leading digit get silently dropped).
   Just leave/set it to `1` kg, SPX doesn't need gram-precision for a
   single light garment.
5. "5. Dịch vụ" → leave "Tiền thu hộ (COD)" **unchecked** — the customer
   already paid on the original order, this is a free replacement.
6. "Thanh toán cước phí vận chuyển" → leave "Người gửi thanh toán phí"
   (shop pays, not the customer).
7. Stop here and confirm with the shop owner (see hard rule above). Only
   after an explicit "ok", click "Tạo đơn".

## Step 4: get the label PDF and log it in Sổ Kho — don't skip the upload

After "Tạo đơn" succeeds, the page shows the mã vận đơn + phí vận chuyển
(shop pays this in cash to the SPX driver at pickup, separate from the
Supabase note below).

1. Click "In vận đơn" → "Tải" in the panel that opens. This both opens a
   new tab with a preview URL *and* silently downloads the PDF to
   `~/Downloads` with a random hex filename — check `ls -lt ~/Downloads`
   for the newest `.pdf`, matched by file size if needed; no need to
   fight with the preview tab's fetch/base64 (truncates for files this
   size through the tool output).
2. Copy it into the scratchpad with a clear name, e.g.
   `<mã_vận_đơn>_guibu_<ten_khach>.pdf`.
3. **Tìm MÃ VẬN ĐƠN của đơn gốc trước khi ghi sổ lỗi — đừng dùng mã đơn
   hàng.** Sổ Kho quét mã vận đơn (`862…`/`854…`/`SPXVN…`/`VTPVN…`), còn
   màn hình đơn hàng của sàn thường chỉ cho thấy mã đơn hàng (TikTok
   `586…` 18 số hoặc `404…` 19 số). Ghi nhầm mã đơn hàng thì cột "Người
   đóng đơn" ở mục 5 và chỉ số lỗi theo nhân viên ở mục 3 ra `—`, không
   quy được trách nhiệm cho ai (9/13 ca lỗi T10/2026 đã hỏng đúng kiểu
   này). Chạy:
   ```bash
   .claude/skills/resend-missing-item/scripts/order_to_tracking.sh <mã đơn gốc>
   ```
   In ra `<mã đơn>  ->  <mã vận đơn>  ->  <ai đã quét>`. Script hỏi Sapo
   (`/admin/orders.json?query=…` → `fulfillments[].tracking_number`) rồi
   dò luôn sang `warehouse_outbound_checks`. Chi tiết + các bẫy:
   `references/sapo_tracking_lookup.md`.
   - Ra `KHÔNG TÌM THẤY TRONG SAPO` → mã gốc sai, kiểm tra lại, đừng đoán.
   - Ra `kho chưa quét mã này` → vẫn ghi sổ lỗi bằng mã vận đơn đó, nhưng
     **báo chủ shop**: đơn đã gửi đi mà không có trong Sổ Kho, tức là kho
     quên quét hoặc quét sai mã (gặp thật ngày 11/10/2026).
4. Insert into `warehouse_error_log`: `code` = **mã vận đơn của đơn gốc
   vừa tra được ở bước 3** (không phải mã đơn hàng của sàn),
   `error_type="kho_van"`, `detail_reason="giao_thieu"`, `reason` = short
   free text like `"giao thieu 1 <ten SKU>"`. Ghi xong mở mục 5 Sổ Kho
   kiểm lại: cột "Người đóng đơn" phải ra tên, ra `—` là mã vẫn sai.
5. Insert into `warehouse_notices`: `category="gui_don_bu"`,
   `order_code` = the **new SPX** mã vận đơn, `content` (chuẩn:
   `.claude/shared/notice_naming.md`) = `"<mã đơn gốc> - <SL> Quần <tên
   phân loại> <size>"`, vd `"586635843530425651 - 1 Quần Chất Lông-Shin XL"`
   — **không ghi lại chữ "Gửi bù"** (app đã hiện nhãn "Gửi đơn bù"), có số
   lượng, không ghi phí ship. Có dấu tiếng Việt: gửi JSON từ file
   UTF-8 (`--data-binary @file.json`), không gõ thẳng trong `-d`. Đơn KOC:
   `category="thong_bao_chung"`, content
   `"Gửi KOC - <tên KOC> - <SL> Quần <tên phân loại> <size>"`. `pdf_path` = the exact filename you're
   about to upload in the next step, `done=false`. **Trước khi upload, đọc
   PDF xác nhận mã vận đơn in trên nhãn trùng `order_code`** — đừng chỉ lấy
   "PDF mới nhất" trong Downloads (đã lấy nhầm 2026-10-20).
6. **⚠️ Upload the actual PDF to Supabase Storage — the `pdf_path` column
   alone does nothing.** The Sổ Kho Pyjama app's "Xem PDF" button builds
   the URL `https://dyvublxyrldmmnsrfvpz.supabase.co/storage/v1/object/public/notices-pdf/<pdf_path>`
   directly from that column; if no object exists there it 404s with
   `NoSuchKey` (hit this bug 2026-10-07 — sent the file fine over chat,
   but Sổ Kho's own link was broken until the upload below ran):
   ```bash
   curl -s -X POST "https://dyvublxyrldmmnsrfvpz.supabase.co/storage/v1/object/notices-pdf/<FILENAME>.pdf" \
     -H "apikey: <ANON_KEY>" -H "Authorization: Bearer <ANON_KEY>" \
     -H "Content-Type: application/pdf" \
     --data-binary "@<local path to the PDF>"
   ```
   Verify by opening `.../storage/v1/object/public/notices-pdf/<FILENAME>.pdf`
   in the browser and confirming the label actually renders (wait ~2s,
   first paint can look like a blank dark page in Chrome's PDF viewer).
7. Send the PDF to the shop owner too (`SendUserFile`). If they report
   "pdf bị lỗi" / a 404 on the chat-delivered copy specifically, that's a
   one-off transfer glitch — just resend (a different filename avoids
   any key collision); it's unrelated to the Sổ Kho storage upload above,
   which is a separate failure mode with a separate fix.

## Step 5: send the customer a final confirmation

> Chốt 16/12/2026: gửi ở **nơi khách đang chat** (dòng `💬 chat=` trong `owner_note` nếu có), không mặc định theo sàn có đơn. Gửi trên
> Shopee thì che SĐT người nhận chỉ để 2 số cuối và bỏ thẻ người gửi — [lay-thong-tin-khach-16-12.md](references/lay-thong-tin-khach-16-12.md) mục 5–6.

Shop owner wants the customer to double-check the delivery info before
the parcel ships: a screenshot of the order's **"Chi tiết đơn hàng" page**
(not the smaller "Thông tin người nhận" card on the create-success page —
tried that first 2026-10-07, shop owner asked for the fuller view
instead) showing all of: Địa chỉ người gửi, Địa chỉ người nhận, Thông tin
dịch vụ, and Thông tin bưu gửi (item/giá trị/trọng lượng) — cropped to
just those 4 cards, nothing from "Dịch vụ" downward (COD/fee detail isn't
for the customer). Plus the standard message + the tracking link
`https://spx.vn/track?<mã_vận_đơn>` (shown right on that same page under
"Tiến trình xử lý yêu cầu" → "Theo dõi hành trình đơn hàng tại").

Get to that page from the create-success screen via "Chi tiết đơn hàng",
or navigate straight to `spx.vn/spx-admin/order/trackings/<order-sn>`
(the `order-sn` from the success page's URL, a long alphanumeric code
distinct from the human-readable mã vận đơn).

**Cropping multiple cards cleanly:** the `zoom` action doesn't return an
`imageId` usable by `upload_image`, so isolate via DOM instead of pixel
coordinates:
1. `javascript_tool`: `document.querySelectorAll('.order-detail-v2-legend-card')`
   lists each card section in order (titles: Địa chỉ người gửi, Địa chỉ
   người nhận, Thông tin dịch vụ, Thông tin bưu gửi, Dịch vụ, Thông tin
   gửi hàng, Thông tin tạo, Chi tiết phí vận chuyển) — keep indices
   `[0,1,2,3]`, hide the rest. (On the create-success page instead, the
   equivalent single-card class is `.order-result-page-card` — find it by
   climbing from a header matched by exact text via
   `.order-result-block-info-title`, not by "ancestor text still contains
   X", which over-matches and grabs the whole page.)
2. Hide everything else too: walk from the shared parent container (e.g.
   `.order-detail-v2-page-body__left`) up to `<html>`, at each level set
   every *other* sibling's `style.display = 'none'`.
3. **Crop as tight as possible, not just isolate.** The `computer`
   screenshot action always captures the browser pane's full fixed
   canvas (observed 1440×778) — `resize_window` does NOT shrink that
   canvas, so isolating the card alone still leaves a lot of dead space
   if the card's natural box is much narrower than 1440px (this is what
   "ảnh vẫn hơi rộng" meant 2026-10-07, after Step 1's isolation alone).
   `zoom` *can* crop to an exact pixel region and looks perfect, but its
   output has **no `imageId`** — `upload_image` always errors
   `imageId: expected string, received undefined` for it, confirmed not
   a fixable oversight. So: make the isolated card itself bigger instead
   of cropping the canvas down to it — set `document.body.style.zoom`
   (not `transform: scale`, which doesn't trigger re-layout/re-wrap) to
   the largest factor where the card's `getBoundingClientRect()` still
   fits inside the canvas (`right ≤ ~1438`, `bottom ≤ ~776`), then also
   narrow the card's own `width`/`maxWidth` as far as it'll go without
   the *height* growing past the canvas either (narrower width → more
   text wrapping → taller card — there's a real tradeoff, iterate
   test-and-measure a couple of values rather than guessing one). This
   won't ever reach a true edge-to-edge crop like a manual OS
   screenshot — there's an unavoidable margin on the canvas's unused
   side — but it gets close with zero dead space in the other dimension.
4. Take the `computer` screenshot (not `zoom`) now — this one returns an
   `ID: ss_...` you can pass to `upload_image`.
5. In the TikTok chat, `find` the hidden file-input ("image upload button
   in message input toolbar") **fresh each time** — its `ref` id from an
   earlier `find` call can go stale after navigating away and back, don't
   reuse one blindly. `upload_image` with that `ref` + the screenshot's
   `imageId`. A click-to-preview lightbox may pop up over the real "Gửi
   hình ảnh" dialog right after upload — close it (X) first, the actual
   send dialog with "Hủy"/"Gửi" is underneath. Confirm "Gửi", then type +
   send the Step-33 message (with the tracking link appended) from "Mau
   tin nhan" right after.
   Then send one more short message (chốt 2026-10-13) so the customer
   knows they pay nothing on delivery:
   ```
   Đơn gửi bù này shop đã thanh toán phí ship rồi ạ. Khi nhận hàng bạn không cần trả thêm tiền hàng hay tiền ship nhé, vì đây là lỗi của shop nên shop xin chịu toàn bộ chi phí ạ. Shop xin lỗi bạn vì sự bất tiện này ạ ❤️
   ```
6. **Double-check you're in the right conversation before sending** — the
   inbox can land on a different chat than expected after navigating
   away and back (observed 2026-10-07: landed on an unrelated customer's
   thread). Re-`find` the customer's handle and click it immediately
   before opening the image-send dialog, every time, not just once per
   session.

## Reference

- `references/lay-thong-tin-khach-16-12.md` — sàn xoá SĐT, đọc tem / SĐT lóng / ảnh mờ, khách chat khác sàn mua.
- `references/sokho_fields.md` — column reference for
  `warehouse_error_log` / `warehouse_notices` + the `notices-pdf` bucket.
- `references/sapo_tracking_lookup.md` + `scripts/order_to_tracking.sh` —
  mã đơn hàng của sàn → mã vận đơn, và vì sao sổ lỗi bắt buộc dùng mã vận
  đơn.
