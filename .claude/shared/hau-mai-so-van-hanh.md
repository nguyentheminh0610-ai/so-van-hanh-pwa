# Tab "Hậu mãi" trên Sổ Vận Hành — hợp đồng dữ liệu cho các task CSKH

Chốt 19/11/2026 (chủ shop yêu cầu gộp tab "Đánh giá & Trả hàng" + "Gửi bù" cho gọn).
Code web: `cskh.js` (tab Hậu mãi + tab Thống kê), `resend.js` (thẻ + nút gửi bù).
Mục này chỉ nói **web đọc gì** để các skill CSKH ghi đúng. Cách CSKH nhắn khách, đánh
giá mức lỗi Nhẹ/Vừa/Nặng, đề xuất % hoàn... là việc riêng của CSKH, web không đụng.

## CHỐT 29/12/2026 — góp ý của khách qua chat: ghi dòng `gop_y` để nuôi khối Insight

Khách nhắn điều gì về sản phẩm / dịch vụ mà shop rút ra được điều để sửa (vd "quần mặc ok nhưng dễ rớt
lông"), **kể cả khi khách không đòi gì** → task CSKH ghi 1 dòng vào `cskh_chat_errors` với
`case_type = 'gop_y'`, `evidence = '[nhóm/chủ-đề] ý chính'`, `needs_action = false`. Dòng này KHÔNG hiện
ở tab Hậu mãi, không đếm vào "Lỗi báo qua chat", không báo Telegram riêng; nó chỉ hiện ở khối Insight
của tab Thống kê. Danh mục nhãn, mẫu JSON và lý do: [insight-khach-hang.md](insight-khach-hang.md).
Dòng chat là case hậu mãi thật (lỗi sản phẩm, giao nhầm...) cũng nên mở đầu `evidence` bằng
`[nhóm/chủ-đề]` theo cùng danh mục.

**Thêm 30/12/2026:** câu khách HỎI TRƯỚC KHI MUA cho thấy nhu cầu hoặc nỗi lo ("có hình Doraemon không",
"quần có túi không", "nam mặc được không", "giặt có rụng lông không") cũng ghi 1 dòng, với
`case_type = 'hoi_truoc_mua'`, `evidence = '[hoi/...] ý chính'` hoặc `'[lo/...] ý chính'`. Cũng không hiện
ở tab Hậu mãi. Hỏi size và hỏi còn hàng thì KHÔNG ghi.

## CHỐT 24/12/2026 — khu "Chỉ hoàn tiền" chỉ dành cho khách GIỮ HÀNG ĐÒI TIỀN

Chủ shop chỉ ra khu này đang gom nhầm 2 loại. Đã mở Seller Center đối chiếu cả 7 thẻ lúc đó: 7/7 không phải khách giữ hàng đòi tiền.
Thay cho mục 17/12 điểm 3 chỗ "kể cả hàng mẫu KOC sàn tự hoàn" và "dòng có `chi_hoan_tien` luôn thành thẻ". Code: `cskhReqAuto` (`cskh.js`).

| Loại | Dấu hiệu trên sàn | Ghi dòng ⚑ | Web |
|---|---|---|---|
| Mẫu KOC đủ tiêu chí | TikTok, lý do "Chúc mừng bạn đã đáp ứng các tiêu chí đối với hàng mẫu có thể hoàn tiền", trạng thái "Yêu cầu hoàn tiền đã hoàn tất" | `tt=hoan_xong ghi=hang-mau-KOC` | không thành thẻ, không đếm |
| Khách huỷ trước khi nhận hàng | Shopee, phương án "Hoàn tiền ngay", **số tiền hoàn ₫0 hoặc "-"**, trang chi tiết ghi "Đơn hàng đã được hủy giao theo yêu cầu của Người mua" | `tt=hoan_xong tien=0 ghi=huy-giao` | không thành thẻ, không đếm |
| Chỉ hoàn tiền THẬT | có số tiền > 0 (vd "Chưa nhận được hàng" 304.200đ, "Hàng bể/vỡ" 116.333đ, thiếu hàng) | như cũ | vào khu "Chỉ hoàn tiền" |

- Phân biệt bằng **số tiền**, không chỉ bằng chữ "Hoàn tiền ngay": đơn thật cũng ghi "Hoàn tiền ngay".
- "Huỷ trước khi nhận" ở đây là hãng **đã lấy hàng**, kiện đang quay về shop (kho phải quét "Tích đơn hoàn"). Khác nhãn "Huỷ trước giao" bên kho
  (hãng CHƯA lấy, xem [quy-trinh-don-ton-kho.md](quy-trinh-don-ton-kho.md)).
- `thieu=` chỉ ghi khi khách báo THIẾU hàng. `thieu=0` từng làm web báo "SAI VỚI THỰC TẾ: yêu cầu 1 SP, thực thiếu 0" trên mọi thẻ; giờ web chỉ so
  khi `thieu ≥ 1`.
- Yêu cầu đã ghi `tt=mo` phải được **kiểm lại mỗi lượt** (review-return-check mục 2 bước 5): q.pb99 hoàn xong mà sổ vẫn ghi mở 6 ngày,
  ducnguyenhong123 huỷ yêu cầu 23/12 12:13 mà sổ vẫn ghi mở.

## CHỐT 16/12/2026 — đọc mục này trước, mâu thuẫn với phần dưới thì theo mục này

Chủ shop xem lại tab và duyệt 4 điểm (code ở `cskh.js`, hàm `cskhCare`, `cskhReturnIsFault`, `cskhBuildCases`):

1. **Đánh giá xấu phải đủ 2 bước chăm sóc mới được rời sổ.** Bước 1 = nhắn chat TikTok Shop / Shopee; bước 2 = nhắn TikTok
   cá nhân khi khách im > 24h (Shopee không có bước 2). Thẻ hiện rõ từng bước đã nhắn lúc nào / chưa nhắn / vì sao không nhắn được.
   - Bấm **Ghi Sổ Kho** chỉ là ghi lỗi. Chưa đủ 2 bước, hoặc khách đã trả lời mà việc chưa `[xong]` → thẻ **ở lại**, có dấu
     "✓ đã ghi Sổ Kho". Ghi lỗi rồi VÀ đã đủ bước mà khách im thêm 24h (hoặc `[xong]`) → tự rời. Bấm **Xong** → rời ngay.
   - Khách trả lời ngay ở bước 1 → không cần bước 2. Đánh giá 4–5★ không nhắn khách nên ghi lỗi xong là rời.
   - Thay cho quy tắc 22/11 "anh bấm Xong **hoặc Ghi Sổ Kho** là xong". Vì sao đổi: đơn `587252901909529851` ghi lỗi xong là mất
     thẻ dù mới nhắn bước 1.
2. **Khu Trả hàng chỉ hiện case liên quan lỗi kho / lỗi sản phẩm:** gửi sai, thiếu, rách, bẩn, hỏng, chất lượng kém, khác mô tả;
   hoặc task đã gắn `shop_error_kind` / `tra_hang_noi_dung_sp_kho`; hoặc khách chọn "đổi ý" nhưng lời ghi là hàng lỗi/giao nhầm.
   Đổi ý, đặt sai size, đổi địa chỉ, chưa nhận được hàng → không hiện, **kể cả đang tranh chấp** (thay quy tắc 22/11 "tranh chấp
   không tự ẩn" đối với các lý do này). Task vẫn ghi đủ mọi dòng vào `cskh_returns` cho tab Thống kê.
3. **1 mã đơn = 1 thẻ, xếp Chat → Đánh giá → Trả hàng** (thay thứ tự Chat → Trả hàng → Đánh giá ngày 22/11). Đơn có phiếu gửi bù
   đang mở thì phần đánh giá / trả hàng / chat của đơn đó gộp vào thẻ phiếu. Chat xong mà đánh giá chưa chăm xong → thẻ sang khu Đánh giá.
4. **Khu riêng đầu trang "Em chưa xử lý được, cần anh"** (chủ shop: "cần tách 1 số case em chưa xử lý được ra", ví dụ Shopee
   `2611246P4UX9N2`: khách báo ví chưa có tiền hoàn, chưa có mẫu trả lời). Vào khu này khi **dòng `▸` cuối là `[chờ anh]`**,
   `action_type` = `tranh_chap` / `lien_he_khach`, hoặc phiếu gửi bù có `last_error` / bước cuối `[chờ anh]`. Phiếu chờ duyệt
   vẫn ở khu Chat. Riêng "không nhắn được TikTok cá nhân" thì ở lại khu Đánh giá (khách chưa hỏi gì).
   → **Task gặp câu không có mẫu / không đủ quyền thì BẮT BUỘC ghi `▸ … · [chờ anh] <khách cần gì + em vướng gì>`**, không để `[chờ khách]`.

## CHỐT 17/12/2026 — yêu cầu trên sàn (dòng ⚑), khu "Chỉ hoàn tiền", danh mục vấn đề, Ghi Sổ Kho trên phiếu gửi bù

Chủ shop train bằng 2 case TikTok `587731593815099036` (an.le2k7, phiếu #30) và `587764338705990669` (thaiung000, phiếu #27). Code:
`cskh.js` (`cskhReqParse`, `cskhRefundZone`, `cskhReqHtml`, `CSKH_CATALOG`, `cskhCatKeys`, `cskhTicketWrite`), `resend.js`
(`resendErrBtns`, chặn `approve1`).

1. **Dòng `⚑` = 1 yêu cầu trả hàng / hoàn tiền trên sàn**, task ghi vào `resend_cases.owner_note` và `cskh_returns.message_note`:
   `⚑ hoantien=1|0 yc=chi_hoan_tien|tra_hang_hoan_tien tt=mo|dong|hoan_xong mo=DD/MM HH:MM dong=… tien=… sl=… thieu=… han=… huong=tra_hang ghi=…`
   (bảng khoá: skill gửi bù mục 1j). Web gộp mọi dòng của cùng đơn, cùng yêu cầu (`yc`+`mo`) thì dòng trạng thái muộn hơn thắng,
   hiện trên thẻ: *loại · ĐANG MỞ / đã đóng / đã hoàn xong · mở lúc · đóng lúc · số tiền cho N SP · hạn sàn tự duyệt*.
   `sl ≠ thieu` → "⚠ SAI VỚI THỰC TẾ". `huong=tra_hang` → nhãn "tư vấn TRẢ cả đơn, hàng về kho sẽ thiếu".
2. **Còn yêu cầu `tt=mo` → phiếu gửi bù KHÔNG duyệt được lần 1**: nút Duyệt thay bằng "⛔ chờ khách rút", bấm cũng bị chặn. Task
   nhờ khách rút (Case 5), rút xong ghi `tt=dong` thì nút hiện lại. Lý do: an.le2k7 gửi đủ SĐT từ 22:10 16/12 mà kẹt tới 11:08 17/12.
3. **Khu "Chỉ hoàn tiền"** (sau khu "cần anh", trước Chat): mọi đơn mà yêu cầu MỚI NHẤT là `chi_hoan_tien` đang mở, hoặc đóng / hoàn
   xong trong 7 ngày — kể cả phiếu gửi bù (an.le2k7) ~~và hàng mẫu KOC sàn tự hoàn~~ (bỏ 24/12/2026, xem mục đầu file). Đơn có yêu cầu *Trả hàng và hoàn tiền* mới hơn
   (thaiung000) vẫn xếp Chat → Đánh giá → Trả hàng như thường (chủ shop chốt). Dòng `cskh_returns` có `chi_hoan_tien` luôn thành
   thẻ (không cần là lỗi shop); đang mở thì không tự ẩn.
4. **Danh mục vấn đề** — bản ĐỀ XUẤT chờ chủ shop duyệt: [hau-mai-danh-muc-van-de.md](hau-mai-danh-muc-van-de.md).
   Chủ shop chốt (17/12/2026, lần 2): nhãn nằm **trong từng kênh của thẻ** (khối `cskhIssuesHtml`: dòng Chat / Đánh giá / Trả hàng /
   Gửi bù), mỗi dòng = tên kênh + ngày · nhãn `Nhóm · Mục` · **lý do chi tiết theo đúng lời khách** (chat `evidence`, trả hàng
   `customer_note` rồi `reason`, đánh giá `content`). Nhãn suy từ `shop_error_kind`, `case_type`, `action_type`, `stars`, lời khách,
   dòng ⚑. Không có cột mới. → **Task phải ghi `evidence` / `action_note` thành câu cụ thể** (món gì, thiếu mấy, nhầm thành gì),
   vì câu đó hiện nguyên trên thẻ.
5. **Nút Sổ Kho trên PHIẾU gửi bù** ("Sổ Kho: giao thiếu" + "khác…" để đổi loại) cho case lạ không gửi bù được (khách trả
   cả đơn, khách chọn hoàn tiền). **Chốt lần 3 (17/12/2026, chủ shop: "thu gọn lại"):** mọi thẻ chỉ 1 nút Sổ Kho = loại web cho
   là đúng nhất (task đề xuất > nhãn danh mục: giao thiếu / giao nhầm / lỗi sản phẩm) + "khác…"; bỏ "Chi tiết N bước" / "Lịch sử
   N bước"; bỏ nút Sửa món / Dừng trên phiếu (cần thì nhắn task); bỏ tag "Thiếu: SĐT…" (đã có ✓/✗); hộp nhập khi ghi sổ chỉ 2 dòng. Ghi `warehouse_error_log` theo `orig_tracking` (không có → tra `platform_returns_feed` → hỏi),
   chống trùng theo mã; kết quả ghi dòng `✎ sokho=<loại> id=<id> luc=DD/MM HH:MM` vào `owner_note`. Dòng `✎` không hiện trong
   "ghi chú" (lọc như ▸ ☑ ⚑). Phiếu `done` không có nút (luồng tự ghi lúc xong).
6. **Ghi chú kho khi khách trả cả đơn giao thiếu:** lệnh trả ghi N SP, hàng về N−M — task ghi vào dòng `▸ [chờ anh]`, web hiện qua `huong=tra_hang`.

## Nguyên tắc hiển thị

- **1 đơn = 1 thẻ** (gộp theo `platform + order_code`): đơn nhiều sản phẩm có 4 đánh
  giá + 1 trả hàng vẫn chỉ ra 1 thẻ, ghi "4 đánh giá + 1 trả hàng".
- **1 thẻ = 1 việc cho chủ shop**, quyết bằng 1 nút, bấm xong thẻ rời danh sách:

| Nhóm | Điều kiện web dùng | Nút |
|---|---|---|
| Ghi lỗi Sổ Kho | `errlog_status='suggest'` + `shop_error_kind` ∈ {giao_nham, san_pham_loi} + `errlog_code` (mã vận đơn) | Ghi Sổ Kho / Không phải lỗi shop |
| Duyệt gửi bù | `resend_cases.status` ∈ wait_approve_2 (từ 24/12/2026 chỉ duyệt 1 lần, `wait_approve_1` chỉ khi lượt tự động bị chặn), verifying, stalled | Duyệt → vào Sổ Kho / Chưa ổn |
| Anh xử lý với khách | `needs_action=true` và `acked_at` rỗng, `action_type` khác 2 loại "chỉ xem" | Đã xử lý |
| Chỉ cần xem | `needs_action=true`, `action_type` ∈ {danh_gia_van_de, tra_hang_noi_dung_sp_kho} | Đã xem |

- Hết việc khi 4 nhóm về 0 ("Không còn việc tồn"). Làm nhầm → mục "Đã xong 7 ngày" → Mở lại.
- **Giao thiếu từ mọi nguồn chỉ hiện 1 lần**, ở nhóm Duyệt gửi bù: dòng cskh có
  `shop_error_kind='giao_thieu'` hoặc `errlog_status='owned_resend'` mà đã có phiếu
  `resend_cases` cùng `platform + orig_order_code` thì web ẩn dòng đó.

## Đã giải quyết 19/11 (chủ shop chốt luồng)

Cả hai mục 1 và 2 bên dưới đã được ghi vào skill: review-return-check mục B2 + 4.2 (giao thiếu
qua trả hàng/đánh giá → mở phiếu gửi bù `collecting`; nhầm/lỗi → bắt buộc `errlog_code`,
`needs_action` bật khi khách gửi bằng chứng hoặc sau 24h). Dòng cũ vẫn thiếu mã sẽ được bổ sung
ở lượt chạy kế tiếp.

## Điều CSKH cần làm để web đúng (việc còn thiếu thấy khi rà dữ liệu 19/11)

1. **Khách báo giao thiếu trong thẻ trả hàng / đánh giá** (vd TikTok `l04032006llcd`,
   đơn `586840445960685090`): hiện chưa có phiếu `resend_cases`, web đang hiện thẻ cảnh
   báo "giao thiếu nhưng chưa có phiếu gửi bù". Task gửi bù nên mở phiếu cho các đơn này
   (hoặc chủ shop tự xử lý rồi bấm Đã xem).
2. **Đề xuất lỗi shop phải kèm `errlog_code` (mã vận đơn) và `shop_error_kind`**, nếu
   thiếu web không dựng được nút Ghi Sổ Kho mà chỉ báo "anh kiểm tay". Hiện nhiều dòng
   trả hàng `suggest` đang thiếu mã vận đơn (lấy từ `platform_returns_feed.outbound_tracking`).
3. Chat: tiếp tục ghi `cskh_chat_errors` như cũ. Giao thiếu từ chat đã có phiếu gửi bù
   thì web tự ẩn dòng chat (không cần xoá).
4. Đừng đổi/ghi đè `acked_at` và `errlog_status` ('written','dismissed','dup') — đó là
   quyết định của chủ shop trên web.

---

## VÒNG ĐỜI CASE: xong → 3 ngày sau tự ẩn, có nút Xong (chốt 22/11/2026)

Chủ shop yêu cầu 22/11/2026: (1) **toàn bộ** case hậu mãi phải hiện trên tab này — kể cả giao nhầm/hàng lỗi/đổi size task
đã tự hướng dẫn khách — để theo dõi và ghi Sổ Kho nếu là lỗi kho/sản phẩm; (2) case xong thì **3 ngày sau biến mất**, có
**nút Xong** bấm là biến mất luôn; (3) phải chạy ổn định. Phần này thay cho dòng "Hết việc khi 4 nhóm về 0 / Đã xong 7 ngày"
ở trên; bảng 4 nhóm phía trên vẫn đúng, thêm nhóm thứ 5 "Đang theo dõi".

**Nguyên tắc ổn định:** việc ẩn thẻ do **web tự tính lúc mở trang** từ dữ liệu sẵn có (ngày, `messaged_at`, dòng `▸` cuối,
`acked_at`). KHÔNG có task "dọn thẻ" nào → không có gì để kẹt; PC tắt, Chrome mất đăng nhập thì thẻ vẫn ẩn đúng hạn.

### Trang xếp theo 3 KHU VỰC nguồn (chốt 22/11/2026 tối — thay cho 4 nhóm "Ghi lỗi Sổ Kho / Duyệt gửi bù / Anh xử lý / Chỉ xem")

Chủ shop: "không muốn bị trùng mục đích ở 2 khu khác nhau, kết hợp luôn vào 3 nguồn thì càng tốt". Vì vậy **không còn khu
"Ghi lỗi Sổ Kho" riêng** — nút ghi lỗi nằm ngay trên từng thẻ.

| Khu | Thẻ nào vào | Thứ tự trong khu |
|---|---|---|
| Chat | đơn có dòng `cskh_chat_errors` đang mở + mọi phiếu gửi bù (`resend_cases`) | phiếu cần anh duyệt → việc của anh → task đang theo dõi → phiếu gửi bù đang chạy |
| Đánh giá | đơn chỉ có dòng `cskh_reviews` đang mở | việc của anh → đang theo dõi → chỉ xem |
| Trả hàng | đơn có dòng `cskh_returns` đang mở (không có chat đang mở) | như trên |
| Vừa xong / Đã ẩn (gập) | case xong ≤ 3 ngày / quá 3 ngày (giữ 30 ngày) | Mở lại |

*(Thứ tự này đã đổi 16/12/2026: Chat → Đánh giá → Trả hàng, xem mục CHỐT 16/12 đầu file.)* 1 đơn chỉ nằm ở 1 khu: có chat đang mở → Chat; không thì Trả hàng; không thì Đánh giá. Thẻ vẫn ghi "1 trả hàng + 1 chat".

**Nút trên MỌI thẻ:** `Ghi Sổ Kho: lỗi kho` · `Ghi Sổ Kho: lỗi sản phẩm` · `Xong`.
- **Chủ shop tự chọn loại lỗi sau khi tự xác minh** (chốt 22/11/2026 tối). Lý do: khách chọn "Chất lượng kém" mà không ảnh,
  không chi tiết thì KHÔNG được tự quy là lỗi sản phẩm; lỗi kho vận cũng vậy. Task chỉ được **đề xuất** (`errlog_status='suggest'`
  + `shop_error_kind`) khi có bằng chứng — web tô đậm nút tương ứng và ghi "Task đề xuất: ...", quyết vẫn là chủ shop.
- Bấm ghi: web tìm mã vận đơn (`errlog_code` → `platform_returns_feed.outbound_tracking` → hỏi chủ shop), hỏi 1 câu mô tả,
  dò trùng theo mã vận đơn rồi ghi 1 dòng `warehouse_error_log` (lỗi kho = `kho_van`/`giao_nham`; lỗi sản phẩm = `san_pham`/`san_pham_loi`).
- `Xong` = đóng thẻ, **không** ghi lỗi (đề xuất của task chuyển `dismissed`, có hỏi lại 1 lần).

### BẢNG XÁC MINH "THẾ NÀO LÀ XONG" — chia 3 khu vực theo nguồn (chủ shop yêu cầu chia lại 22/11/2026)

Bản đề xuất 22/11/2026 — chủ shop chưa sửa gì thì chạy theo bảng này. Quy tắc chung cho cả 3 khu vực: anh bấm **Xong** →
rời danh sách NGAY, nằm ở "Vừa xong" 3 ngày; khách nhắn lại → thẻ tự mở lại.

**Khu vực 1 — CHAT** (bảng `cskh_chat_errors` + phiếu `resend_cases`; task CSKH inbox 15 phút/lần)

| Loại case | Web coi là XONG khi | Sau đó |
|---|---|---|
| Giao thiếu (gửi bù) | phiếu `status='done'` = đã nhắn khách mã vận đơn; hoặc anh Dừng / Chưa ổn | 3 ngày ở "Vừa xong" rồi ẩn |
| Giao nhầm / hàng lỗi | task ghi `[xong]` (đã hướng dẫn đổi/trả + gửi mã 10k, hoặc đã từ chối) **VÀ** anh đã quyết Ghi Sổ Kho / Không phải lỗi shop | 3 ngày rồi ẩn |
| Đổi size / đổi mẫu | task ghi `[xong]` (đã hướng dẫn đủ) | 3 ngày rồi ẩn |
| Trả hàng hoàn tiền, đòi hoàn tiền giữ hàng | task ghi `[xong]` (đã hướng dẫn / đã từ chối) | 3 ngày rồi ẩn |
| Đang `[chờ khách]` (mọi loại trừ gửi bù) | khách im lặng đủ 3 ngày kể từ bước cuối | ẩn luôn |

**Khu vực 2 — ĐÁNH GIÁ** (bảng `cskh_reviews`; skill review-return-check 08:00 & 20:00)

**Chốt 22/11/2026 tối (chủ shop sửa bản đề xuất): đánh giá CHỈ ẩn khi anh bấm** — không tự ẩn theo 3 ngày, kể cả khi task
đã ghi `[xong]`. Thay cho bản đề xuất cùng ngày ("3 ngày khách không phản hồi thì ẩn").

| Loại case | Web coi là XONG khi | Sau đó |
|---|---|---|
| Mọi đánh giá lên sổ (1–3★, 4–5★ có nhắc vấn đề) | anh bấm **Xong**; hoặc đã Ghi Sổ Kho VÀ chăm khách đủ 2 bước (đổi 16/12/2026) | 3 ngày ở "Vừa xong" rồi ẩn |

**Khu vực 3 — TRẢ HÀNG** (bảng `cskh_returns`; skill review-return-check 08:00 & 20:00)

**Chốt 22/11/2026 tối (chủ shop sửa bản đề xuất): trả hàng lý do ảnh hưởng shop phải NHẮN KHÁCH XONG mới tính là xong**, rồi
3 ngày sau mới ẩn. Chưa nhắn → thẻ ghi "chưa nhắn khách · không tự ẩn". Web coi là đã nhắn khi `messaged_at` có giá trị, hoặc
`message_note` bắt đầu bằng chữ "đã nhắn". → **skill phải ghi `messaged_at` mỗi khi đã nhắn khách**, kể cả khi nhắn ở thread
của đơn khác cùng khách (khi đó ghi `message_note` bắt đầu bằng "đã nhắn ... ở đơn <mã>").

| Loại case | Web coi là XONG khi | Sau đó |
|---|---|---|
| Trả hàng lý do ảnh hưởng shop, không tranh chấp | **đã nhắn khách** + 3 ngày không có gì mới | ẩn luôn |
| Trả hàng task đề xuất giao nhầm / hàng lỗi | anh bấm Ghi Sổ Kho hoặc Xong | 3 ngày rồi ẩn |
| Trả hàng vì thiếu hàng | theo phiếu gửi bù (khu vực 1) | — |
| Tranh chấp / khách hỏi tiền hoàn | chỉ khi anh bấm Xong | 3 ngày ở "Vừa xong" |
| Trả hàng nói về SP / kho (chỉ xem) | 3 ngày kể từ ngày yêu cầu | ẩn luôn |

**KHÔNG BAO GIỜ tự ẩn — chỉ anh đóng được** (thẻ ghi "chờ anh · không tự ẩn"), vì ẩn nhầm là mất tiền/mất số liệu:
- Đề xuất ghi lỗi Sổ Kho chưa quyết (ẩn = mất thống kê lỗi nhân viên / nhà cung cấp).
- Phiếu gửi bù chưa `done` (quy tắc chủ shop 21/11: "đơn gửi bù chưa hoàn thành thì luôn hiện").
- Giao thiếu chưa có phiếu gửi bù.
- `action_type` = `tranh_chap` hoặc `lien_he_khach`.
- Bước cuối `[chờ anh]`.
- Mọi thẻ Đánh giá (chốt 22/11/2026 tối).
- Trả hàng lý do ảnh hưởng shop mà CHƯA nhắn khách (chốt 22/11/2026 tối).

**Tự mở lại:** thẻ đã đóng/đã ẩn mà task ghi thêm 1 dòng `▸` mới (khách nhắn lại) → thẻ quay lại danh sách, không cần ai bấm.

### Hợp đồng dữ liệu cho dòng chat (`cskh_chat_errors`, cột mới 22/11/2026)

Cần chạy 1 lần phần "22/11/2026" cuối `scripts/cskh-tables.sql` trên Supabase (web chạy được cả trước và sau).

| Cột | Ai ghi | Giá trị |
|---|---|---|
| `case_type` | task | `giao_nham` · `san_pham_loi` · `giao_thieu` · `doi_size` · `tra_hang_hoan_tien` · `hoan_tien_giu_hang` · `khac` |
| `progress_note` | task | nhật ký `▸ DD/MM HH:MM · [trạng thái] ...`, nối dòng mới ở CUỐI (định dạng ở [tien-do-xu-ly.md](tien-do-xu-ly.md)) |
| `needs_action` | task | `true` khi cần anh; về `false` khi hết cần |
| `action_type` | task | tuỳ chọn, như 2 bảng kia (`tranh_chap`, `lien_he_khach`) |
| `acked_at` | **chỉ web** | anh bấm Xong. Task không gửi cột này trong payload upsert |

`dedup_key` của case không phải lỗi shop: `platform|order_code|chat_date|<case_type>`. 1 đơn 1 dòng cho 1 loại; khách nhắn
tiếp về cùng việc thì nối `▸` vào dòng cũ, không tạo dòng mới.

### SẼ KẸT KHI NÀO → phương án (rà 22/11/2026)

| # | Kẹt khi | Hậu quả | Phương án |
|---|---|---|---|
| 1 | Máy quét không chạy: Chrome treo duyệt quyền (19–22/11, 5 lượt liên tiếp), mất đăng nhập sàn, PC tắt | case mới KHÔNG lên sổ, danh sách nhìn "sạch" giả | Web hiện băng đỏ "⚠ Máy quét đang kẹt" đầu tab khi lượt gần nhất `blocked` hoặc > 14 giờ; watchdog vẫn báo Telegram. Gốc rễ: task phải chạy chế độ Auto (review-return-check, chốt 22/11) |
| 2 | Lượt CSKH inbox 15 phút dừng (chưa có "nhịp tim" riêng trên sổ) | case chat đứng im | Thẻ `[đang làm]` ≥ 1 giờ tự nhảy lên "Anh xử lý" kèm ⚠. **Chưa làm:** ghi nhịp tim inbox vào `cskh_run_log` để băng đỏ bắt được cả khi không có case nào đang mở |
| 3 | Task quên ghi `[xong]` | thẻ nằm mãi | `[chờ khách]` 3 ngày im lặng tự ẩn; `[đang làm]` ≥ 1 giờ lên nhóm cần anh; anh bấm Xong |
| 4 | Task ghi `[xong]` sớm (khách còn đang chờ) | thẻ ẩn oan | `[xong]` chỉ ghi khi hết phần của shop; thẻ còn ở "Vừa xong" 3 ngày; khách nhắn lại → dòng `▸` mới → tự mở lại |
| 5 | Anh bấm Xong rồi task lại nhắn khách | làm trùng, thẻ nhảy lại | Dòng có `acked_at` = đã đóng: task không nhắn/ghi thêm trừ khi khách gửi tin mới |
| 6 | Chưa chạy SQL thêm cột mà task đã ghi cột mới | Supabase báo `PGRST204`, mất luôn dòng đề xuất lỗi | Task gặp `PGRST204` thì ghi lại không kèm cột mới + tạm báo Telegram việc `[chờ anh]` |
| 7 | Cùng 1 đơn có nhiều dòng (chat + đánh giá + trả hàng) | đóng 1 dòng mà thẻ vẫn còn | Thẻ gộp theo sàn + mã đơn; Xong đóng mọi dòng đang mở của đơn; thẻ chỉ xong khi mọi dòng xong |
| 8 | Bấm Ghi Sổ Kho khi task còn đang hướng dẫn khách | thẻ biến mất giữa chừng | Ghi Sổ Kho chỉ chốt phần lỗi; dòng còn `▸` chưa `[xong]` chuyển sang "Đang theo dõi" |
| 9 | Case chat không có mã đơn | không gộp được, có thể ra 2 thẻ | Chấp nhận: mỗi dòng 1 thẻ; task cố lấy mã đơn trước khi ghi |
| 10 | Thẻ đề xuất lỗi thiếu mã vận đơn / loại lỗi | không có nút Ghi Sổ Kho, thẻ không tự ẩn | Nằm ở "Anh xử lý" kèm chữ "anh kiểm tay"; lượt quét sau bổ sung mã, hoặc anh bấm Xong |
| 11 | Dòng `▸` sai định dạng (thiếu ngày giờ / nhãn) | web không đọc được bước | Dòng đó bị bỏ qua, thẻ hiện "chưa có cập nhật"; giữ đúng mẫu `▸ DD/MM HH:MM · [nhãn] nội dung` |
| 12 | Supabase sập `PGRST002` | cả tab không tải | Xem [reference_supabase_pgrst002_su_co.md](reference_supabase_pgrst002_su_co.md) |
| 14 | Khách báo lỗi trong CHAT nhưng task không ghi dòng lên sổ (rà 22/11: từ 15/11 lọt 6 khách báo rách / giao nhầm, có trong `cskh-log` nhưng không có trên sổ) | lỗi kho/sản phẩm không bao giờ được ghi Sổ Kho | **Đã làm 22/11/2026 (chủ shop duyệt):** script đối soát `scripts/doi_soat_chat.py`, Task Scheduler `Claude - Doi soat chat hau mai` 30 phút/lần — xem mục "ĐỐI SOÁT NGUỒN CHAT" bên dưới |
| 15 | Script đối soát chết (Python lỗi, mất mạng, task bị gỡ) | lưới an toàn nguồn chat mất mà không ai biết | mỗi lượt ghi 1 dòng vào `logs\doi-soat-chat.log` (`OK ...` hoặc `LOI: ...`); lượt sau tự nhìn lại 7 ngày nhật ký nên nghỉ vài ngày vẫn bù được, không mất case. Chưa có cảnh báo trên web cho script này |
| 16 | Bộ lọc từ khoá của script bắt nhầm / bắt sót (khách tả lỗi bằng từ lạ, hoặc lượt CSKH xếp sai `category`) | thẻ thừa (anh bấm Xong là hết) hoặc sót | thêm từ vào `RE_SP` / `RE_KHO` trong script; chạy `--dry-run` xem trước |
| 13 | Điện thoại giữ bản web cũ | không thấy nút/nhóm mới | Đã tăng phiên bản cache `sw.js` (v65); mở lại app 1–2 lần |

---

## ĐỐI SOÁT NGUỒN CHAT (chốt 22/11/2026 — chủ shop duyệt "Làm script")

**Vì sao:** chủ shop muốn không sót lỗi kho / lỗi sản phẩm nhưng không vẽ thêm khu mới. Trả hàng và đánh giá đã kín (thẻ
không tự mất trước khi anh xem). Riêng chat thì lượt CSKH ghi mọi cuộc vào `C:\sokho\cskh-log\*.jsonl` nhưng hay quên đẩy
lên sổ khi chưa chắc là lỗi shop. Script này là **lưới an toàn phía sau khu Chat**, không tạo khu mới, không quy lỗi.

- File: `scripts/doi_soat_chat.py` (chạy qua `scripts/run-doi-soat-chat.ps1`, cài bằng `scripts/setup-doi-soat-chat-task.ps1`).
  Không mở trình duyệt, không tốn token, không nhắn khách, không gửi Telegram. Chỉ chạy trên PC (nhật ký chỉ có ở PC).
- **Bắt gì:** dòng nhật ký 7 ngày gần nhất, `category` ∈ `khieu_nai / doi_tra / hau_mai / sau_mua`, và `last_msg` + `context`
  có từ tả **hàng lỗi** (rách, thủng, lủng, bung chỉ, bẩn, ố, phai màu...) hoặc **giao nhầm** (giao/gửi nhầm, sai mẫu, sai màu...).
- **Không bắt:** giao thiếu (luồng gửi bù lo); khách tự "đặt nhầm / mua nhầm"; phàn nàn size rộng/dài.
- **Coi là đã có trên sổ → bỏ qua** khi cùng sàn + cùng khách (hoặc cùng mã đơn) đã có: dòng `cskh_chat_errors`, phiếu
  `resend_cases`, hoặc dòng trả hàng / đánh giá **đang là thẻ** (có `needs_action`, có đề xuất ghi lỗi, hoặc anh đã đóng).
  Dòng trả hàng không thành thẻ (vd khách chọn "Đổi ý" nhưng trong chat nói quần rách — case `hihibuy1` 20/11) thì KHÔNG
  tính là đã có: script thêm thẻ chat mang đúng mã đơn đó để gộp 1 đơn 1 thẻ.
- **Ghi gì:** 1 dòng / khách, `dedup_key = platform|<mã đơn hoặc @khách>|<ngày đầu>|doi_soat`, `shop_error_kind = null`,
  `errlog_status = 'none'`, `case_type` = điều KHÁCH nói (`giao_nham` / `san_pham_loi`, chỉ là nhãn, không phải kết luận),
  `needs_action = true`, `progress_note` 1 bước `[chờ anh]` → thẻ **không tự ẩn**, anh bấm Ghi Sổ Kho hoặc Xong.
  Supabase chưa có cột mới (PGRST204) thì ghi kiểu cũ `errlog_status='suggest'` + `shop_error_kind=null` để thẻ vẫn hiện.
- **Lượt CSKH gặp lại khách này:** tìm dòng có `dedup_key` kết thúc `|doi_soat` của cùng sàn + khách và **cập nhật dòng đó**
  (bổ sung `order_code`, `has_photo`, nối `progress_note`), KHÔNG tạo dòng mới — tránh 1 khách 2 thẻ.
- Lần chạy đầu 22/11/2026 đã thêm 6 khách: `thiingaatieuu`, `soncotu25`, `ben.bantumlum`, `trwn.baozx`, `hihibuy1`, `isywp_`.
- Chạy tay: `python scripts/doi_soat_chat.py --dry-run` (chỉ xem) · bỏ `--dry-run` để ghi · `--days 14` để nhìn lại xa hơn.

## TỰ ĐIỀN MÃ ĐƠN + MÃ VẬN ĐƠN CHO THẺ HẬU MÃI (chốt 04/12/2026)

**Vì sao:** 04/12 chủ shop hỏi "sao thẻ soncotu25 không có mã đơn" — 10 thẻ (đa số thẻ "Đối soát
nhật ký chat") thiếu mã đơn / mã vận đơn vì thẻ chỉ có mã khi dòng nhật ký tình cờ chép mã. Chủ shop
chốt: **thẻ nào cũng phải có đủ mã đơn + mã vận đơn, anh không tự đi tìm nữa.**

**Cách làm (0 token):** `scripts/doi_soat_chat.py` chạy 30 phút/lần, sau phần đối soát có thêm phần
`fill_codes()`: dòng nào ở `cskh_chat_errors` (và dòng lỗi shop / đang chờ xử lý ở `cskh_returns`,
`cskh_reviews`) còn trống `errlog_code` thì tự tra rồi điền:
- thiếu mã đơn → tìm trong mọi dòng nhật ký của khách đó; Shopee tra thêm Sapo theo tên khách.
  Chỉ điền khi ra **đúng 1 đơn**; nhiều đơn thì để trống (không đoán).
- có mã đơn → tra Sapo ra mã vận đơn, ghi vào `errlog_code` (đúng mã mà nút "Ghi Sổ Kho" dùng).

**Việc của lượt CSKH (để script có cái mà tra):** khi ghi nhật ký `cskh-log` một hội thoại loại
`khieu_nai` / `doi_tra` / `sau_mua` (khách báo rách, bẩn, giao nhầm, giao thiếu...), **luôn chép mã
đơn ở khung "Đơn hàng" bên phải khung chat vào trường `context`** (vd "Đơn 587082905675662638, ...").
Khách TikTok có nhiều đơn mà nhật ký không ghi mã thì script không tự tra được (Sapo không lưu tên
TikTok) → thẻ sẽ thiếu mã.

**Điền tay khi cần:** mã đơn → mã vận đơn bằng
`.claude/skills/resend-missing-item/scripts/order_to_tracking.sh <mã đơn>`, rồi PATCH `order_code` +
`errlog_code` vào dòng tương ứng.

## Đổi size thông thường KHÔNG hiện trên web (chủ shop chốt 29/12/2026)

Chủ shop: "đổi size bỏ không hiển thị, chỉ trường hợp nào đặc biệt có vấn đề thì đẩy lên".
Lý do: ô "Lỗi báo qua chat" tháng 12/2026 ghi 107 trong khi lỗi thật chỉ 44 — 53 dòng là khách đổi
size bình thường, task đã hướng dẫn đổi xong, không phải lỗi và không cần chủ shop làm gì.

- `cskh.js` → `cskhChatDangHien()`: dòng `cskh_chat_errors` có `case_type = doi_size` **và**
  `needs_action = false` bị bỏ ngay lúc tải → không hiện ở tab Hậu mãi, không đếm ở tab Thống kê.
- Đổi size **có vấn đề** (khách bực, quá hạn, sàn từ chối, cần chủ shop quyết…) → task đặt
  `needs_action = true` thì thẻ hiện lên như cũ.
- Task vẫn GHI dòng `doi_size` vào bảng như trước (để nhớ bối cảnh, chống nhắn trùng) — chỉ web không hiện.
