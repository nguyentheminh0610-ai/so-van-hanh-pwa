> **⭐ CHỐT 24/12/2026 — CÒN 1 LẦN DUYỆT:** phiếu `approved` = đủ 5 điều kiện ở mục 1h [resend-collect-verify.md](resend-collect-verify.md), task tạo đơn
> luôn, KHÔNG chờ chủ shop. Chủ shop duyệt 1 lần ở `wait_approve_2`; bấm Duyệt là **web tự ghi Sổ Kho** (`warehouse_notices`), Pha B chỉ dò lại, ghi
> sổ lỗi và nhắn khách. "duyệt lần 2" bên dưới = lần duyệt duy nhất này.
>
> **Cập nhật 18/11/2026:** bước tạo đơn / hoàn tất nay do CHÍNH lượt CSKH làm ngay sau khi
> chủ shop duyệt (đầu mỗi lượt chạy cổng rẻ bên dưới; có việc mới mở Chrome vàng). Hai
> task 15h/15h45/18h45 giữ làm dự phòng. Thêm: sau A1 gửi **Tin "đang tạo đơn"** (cờ
> `msg_creating_at`, không nói ngày đi); B2 thêm **dòng ngày đi** (hôm nay nếu Sổ Kho xong
> trước 15h30, ngược lại ngày mai). Xem resend-flow-batch-2026-11-17.md.

# Giai đoạn 3-6: phiên 15h tạo đơn + phiên 15h45/18h45 hoàn tất (chốt 17/11/2026)

Hai task riêng trên PC, **không chạy trong lượt CSKH**:
- `resend-create-1500` — cron 15:00 và 15:20 (15:20 là lượt thử lại): **tạo đơn**
  (pha A).
- `resend-finalize-1545` — cron 15:45 và 18:45: **hoàn tất** sau khi chủ shop duyệt
  lần 2 (pha B). 15:45 là mốc kịp trước giờ kho in đơn lần cuối (16:00).

Luồng + quy tắc chung: [resend-flow-batch-2026-11-17.md](resend-flow-batch-2026-11-17.md).
Thao tác chi tiết SPX / Sổ Kho / ảnh chụp đơn: Step 3, 4, 5 trong SKILL.md.

## Bước 0 — CỔNG RẺ, bắt buộc làm đầu tiên (không mở trình duyệt, không nạp skill nào)

Chỉ chạy 1 lệnh curl hỏi Supabase (anon key trong `init.js`):

- Pha A: `resend_cases?select=id,handle,status,run_date,spx_tracking,creating_since&or=(status.eq.approved,status.eq.creating)`
  Việc cần làm = dòng `approved` có `run_date` null hoặc `<= hôm nay`; hoặc dòng
  `creating` kẹt quá 30 phút (xem "Case kẹt" bên dưới).
- Pha B: `resend_cases?select=*&status=eq.finalizing`.

Không có việc → kết thúc im lặng, 1 dòng, KHÔNG báo Telegram.
(Chạy lại dòng đã xong nhiều lần cũng vô hại — mọi bước đều có cờ chống trùng.)

## Pha A — tạo đơn (mỗi case lần lượt, trong 1 phiên Chrome)

**A0. Kiểm lại trước khi tạo (chốt 24/12/2026, vì không còn người nhìn trước bước này).** Đọc `item_evidence`, dòng `☑` và `⚑` cuối: đủ 5 điều kiện mục
1h.1 mới làm tiếp. Còn yêu cầu `tt=mo`, `anh=0` (trừ khi `approved_override=true`, chủ shop đã bấm "Duyệt dù thiếu ảnh") hoặc món chưa chắc → trả về
`collecting`, ghi `▸` nêu thiếu gì, không tạo đơn. Riêng phiếu có `approved_at` (chủ shop tự bấm) thì chỉ kiểm yêu cầu `tt=mo`.

**A0b. Kiểm SPX còn đăng nhập TRƯỚC khi khoá case (chốt 28/12/2026, phiếu #40 `ngabinh_27`).** Cờ: `C:\sokho\cskh-log\spx-logout-alert.flag`.
- Cờ có và mới hơn 60 phút → bỏ qua Pha A lượt này, không mở SPX (đỡ tốn token), không đổi phiếu.
- Mở `spx.vn/spx-admin/single-order/create` ở Chrome vàng. Ra trang đăng nhập → chọn lại Chrome vàng, chụp lại 1 lần cho chắc; vẫn vậy thì thử Chrome Minh (chốt 31/12/2026, mục ⭐ `.claude/shared/reference_chrome_browsers.md`).
- **Cả 2 Chrome vẫn là trang đăng nhập:** KHÔNG làm A1, KHÔNG tăng `attempts`, KHÔNG chuyển `stalled`; phiếu giữ `approved`. Cờ chưa có → Telegram 1 tin "SPX Chrome vàng
  đăng xuất, anh đăng nhập giúp, em tự tạo tiếp N đơn đang chờ". Tạo/cập nhật cờ. Ghi `last_error='SPX chưa đăng nhập'` + 1 dòng `▸ [chờ anh] SPX đăng xuất, anh
  đăng nhập là em tự tạo đơn` (dòng cuối đã là câu này thì không ghi thêm).
- **Vào được form tạo đơn:** xoá cờ nếu có, đặt `last_error=null`, làm tiếp A1. Chủ shop chỉ cần đăng nhập, không phải bấm gì trên sổ.

**A1. Khoá case.** PATCH `status=creating`, `creating_since=now`, `attempts=attempts+1`
với điều kiện `&status=eq.approved`. Không có dòng trả về → bỏ qua case này.

**A2. Kiểm dữ liệu chốt.** Đọc `C:\sokho\resend-data\<platform>_<handle>_<mã đơn gốc>.json`,
tính SHA-256, so với `data_hash`. Không khớp / thiếu file → `status=stalled`,
`stall_reason='dữ liệu chốt không khớp'`, Telegram, sang case khác. **Tạo đơn chỉ
chép từ file này**, không đọc lại ảnh hay suy luận lại.

**Nhiều món → nhiều dòng sản phẩm, KHÔNG gộp (sửa lỗi 25/11/2026; lý do + ví dụ ở `.claude/shared/notice_naming.md` mục 1):**
đọc mảng `items` trong file chốt; ở mục 4 form SPX bấm "Thêm sản phẩm mới" **một lần cho mỗi phần tử**, gõ đúng `name`, số lượng = `qty`,
giá = `price` của phần tử đó. File cũ chưa có `items`: nếu `item_name` chứa ` + ` hoặc `item_summary` có nhiều món (ngăn bằng `;` / `+`) thì
TỰ TÁCH thành từng món theo `item_summary` trước khi điền (mỗi món 1 dòng, tên `Gửi bù - <mã đơn gốc> - Quần <phân loại> <size>`), không điền
nguyên chuỗi gộp. Không tách được chắc chắn, hoặc form không cho thêm dòng thứ 2 → đặt lại `status=approved`, ghi `▸ [chờ anh]`, không tạo đơn.

**Giá sản phẩm (ô "giá sản phẩm" ở mục 4 của form SPX) — KHÔNG dừng vì thiếu giá (chốt 21/11/2026, phiếu #9):** lấy `price` trong file chốt; file
cũ chưa có `price` thì lấy GIÁ BÁN của món thiếu trên đơn gốc (khung đơn hàng chat / trang chi tiết đơn, vd Chất Lông-Đốm Hồng L = 150284) × số lượng.
Chỉ dừng + báo `[chờ anh]` khi không đọc ra được giá từ đơn gốc. Ghi dòng `▸` "khai giá <số> theo giá món trên đơn gốc" để anh thấy ở duyệt 2.

**A3. Tạo đơn SPX** (Chrome VÀNG — chọn bằng deviceId, xem
`.claude/shared/reference_chrome_browsers.md`) theo Step 3 của SKILL.md với dữ liệu
trong file. Khung giờ lấy hàng: chọn theo giờ hiện tại — phiên 15h thì chọn khung
hôm nay nếu SPX còn cho, không thì sáng hôm sau; **không bao giờ chọn khung đã qua**.
Không cần xin "ok" lần nữa: chủ shop uỷ quyền tạo đơn khi đủ điều kiện (chốt 24/12/2026, mục 1h.1; thay "duyệt lần 1").

**Địa chỉ trên SPX — chọn "Địa chỉ MỚI (2 cấp)", KHÔNG dừng vì "không có phường" (chốt 21/11/2026, phiếu #9 ntt1072006):**
sau sáp nhập, SPX chỉ có Tỉnh / Phường-Xã mới (2 cấp), phường cũ (vd "Gia Cẩm") không còn trong danh sách riêng — bị gộp vào phường mới
(vd Gia Cẩm → **Phường Việt Trì**). Cách làm: dán nguyên địa chỉ khách gửi (số nhà, đường, phường cũ, thành phố, tỉnh) vào ô **"Nhập tự động"** rồi bấm
**"Tự động điền"**; giữ nguyên tên phường cũ trong ô **"Địa chỉ chi tiết"**; ô "Tỉnh / Phường-Xã" lấy đúng kết quả tự điền (hoặc phường mới gộp). Điền
Điện thoại + Tên. Làm vậy là ĐÚNG, không cần hỏi chủ shop; chỉ ghi 1 dòng `▸` "địa chỉ: phường cũ X → SPX chọn phường Y" để anh đối chiếu ở duyệt 2.
Chỉ dừng khi tỉnh/phường tự điền ra khác hẳn địa chỉ khách gửi (khác tỉnh).

**A4. Ghi NGAY mã vận đơn mới** vào `spx_tracking` (và `spx_order_sn` từ URL) —
trước mọi bước khác. Đây là điểm chống tạo trùng.

**A5. Tải PDF** (cách chắc chắn: chạy JS trong tab preview — fetch blob → `<a download>` click;
nút "Tải" của SPX có lúc không lưu file). Đặt tên `<mã vận đơn>_guibu_<ten_khach>.pdf`,
kiểm file mở được và kích thước hợp lý; **upload ngay lên bucket `notices-pdf`**
(để nút "Xem PDF" trên tab "Gửi bù" xem được) rồi PATCH `label_pdf`. Máy chưa có
`pdftoppm` nên không đọc PDF thành chữ được — chủ shop xem PDF bằng mắt ở lần duyệt 2.

**A6. Tự đối chiếu** trang chi tiết đơn SPX (`spx.vn/spx-admin/order/trackings/<order-sn>`,
đọc bằng `get_page_text`, không chụp màn hình) với file dữ liệu chốt. Mỗi dòng 1 mục:
`✓ ...` hoặc `✗ ...` (mục lỗi bắt đầu bằng ✗ để tab hiện đỏ):
- mã vận đơn có trên trang;
- tên người nhận; SĐT (so 9 số cuối); các thành phần địa chỉ (số nhà, phường/xã, tỉnh);
- sản phẩm (sửa 25/11/2026): **số dòng sản phẩm trên trang = số phần tử `items`**; từng dòng đúng `name` và đúng `qty` của phần tử đó
  (ghi 1 dòng ✓/✗ cho mỗi món). Tên nào chứa ` + `, hoặc 1 dòng có SL bằng tổng nhiều món khác nhau → **✗** (không được ghi ✓ chỉ vì
  "khớp item_name" — đây là lý do đơn 23/11 lọt qua đối chiếu);
- COD = 0; người gửi thanh toán phí;
- khung giờ lấy hàng không nằm trong quá khứ.
PATCH `check_result` (các dòng nối bằng `\n`), `check_ok` (true nếu không có ✗).

**A6b. Soạn sẵn dòng Sổ Kho (BẮT BUỘC, chốt 24/12/2026).** Thêm vào `owner_note` 1 dòng riêng `✚ viec=<nội dung>`, nội dung đúng chuẩn
`.claude/shared/notice_naming.md`, vd `✚ viec=587934219268621897 - 1 Quần Chất Lông-Shin 03 L` (nhiều món ngăn bằng `; `). Nút Duyệt trên web lấy
nguyên dòng này + `spx_tracking` + `label_pdf` để ghi Sổ Kho ngay lúc bấm; thiếu dòng này thì đơn phải chờ lượt sau mới vào Sổ Kho.

**A7. Báo chủ shop.** PATCH `status=wait_approve_2` (điều kiện `status=eq.creating`).
Gửi Telegram: mã vận đơn mới, kết quả đối chiếu, hạn "duyệt trước 15h10 để đi hôm nay", và
gửi kèm file PDF (Bot API `sendDocument`). Chủ shop duyệt trên tab "Gửi bù".

**Lỗi trong pha A** (lỗi SPX đăng xuất không thuộc mục này, xem A0b; giữa chừng mới bị đăng xuất mà chưa có mã vận đơn → về `approved`, trả lại `attempts`):
- Trước A4 (chưa có mã vận đơn): đặt lại `status=approved`, ghi `last_error`. Đủ
  3 lần (`attempts>=3`) → `status=stalled` + Telegram. Lượt 15:20 thử lại các case này.
- Sau A4 (đã có mã vận đơn): KHÔNG tạo lại; giữ `creating` và tiếp tục từ A5.
- Chrome chuyển lỗi: tối đa 3 lần/lượt, không loop thêm (tốn limit).

**Case kẹt `creating`** (>30 phút từ `creating_since`):
- Có `spx_tracking` → làm tiếp từ A5 (an toàn).
- Chưa có `spx_tracking` → KHÔNG tự tạo lại. Tra danh sách đơn SPX theo SĐT người
  nhận (7 ngày). Thấy đơn → ghi `spx_tracking` rồi A5. Không thấy → `status=stalled`
  + Telegram để chủ shop quyết.

## Pha B — hoàn tất (`finalizing`, chủ shop đã duyệt lần 2)

Thứ tự: **Sổ Kho trước** (kho cần ghi chú để đóng hàng), nhắn khách sau.

**B1. Sổ Kho** (Step 4 của SKILL.md; `.claude/shared/notice_naming.md`):
- `orig_tracking` còn trống → `scripts/order_to_tracking.sh <mã đơn gốc>`.
- Bình thường web đã ghi `warehouse_notices` lúc chủ shop bấm Duyệt (`sokho_notice_id` có số) → bỏ qua phần notice, chỉ ghi `warehouse_error_log`.
  Giờ vào Sổ Kho để chọn dòng ngày đi = `created_at` của notice đó.
- Dò trước: `warehouse_notices?order_code=eq.<spx_tracking>` và
  `warehouse_error_log?code=eq.<orig_tracking>` — đã có thì KHÔNG insert lại,
  chỉ ghi lại id vào `sokho_notice_id` / `sokho_errlog_id`.
- Chưa có thì insert (`category=gui_don_bu`, `pdf_path` = `label_pdf`, `done=false`;
  error_log `kho_van` / `giao_thieu`) và PATCH 2 cột id.

**B2. Nhắn khách** (Step 5 của SKILL.md: ảnh chụp "Chi tiết đơn hàng" cắt 4 thẻ +
tin mẫu hàng 33 sheet "Mau tin nhan" + link `https://spx.vn/track?<mã>` + tin
"Đơn gửi bù này shop đã thanh toán phí ship rồi ạ..."). Cờ `msg_final_at` lên
trước; mở đúng hội thoại của khách (tìm lại handle ngay trước khi gửi ảnh).
**Nhắn ở nơi khách ĐANG CHAT** (chốt 16/12/2026, thay "Khách Shopee: nhắn trên Shopee"): `owner_note` có dòng `💬 chat=tiktok:<nick>` /
`💬 chat=shopee:<nick>` thì nhắn đúng sàn + nick đó; không có thì theo `platform`. TikTok và Shopee đều ở Chrome vàng, mỗi sàn 1 tab (từ 17/12/2026, chủ shop nhắc lại 24/12/2026; trước đó TikTok = Chrome Minh).
Nhắn trên Shopee: ảnh đơn che SĐT chỉ để 2 số cuối, bỏ thẻ người gửi ([lay-thong-tin-khach-16-12.md](lay-thong-tin-khach-16-12.md) mục 5–6).

**B3.** PATCH `status=done`. Telegram 1 dòng "Gửi bù xong: <handle> · <mã vận đơn>"
(không kèm SĐT/địa chỉ).

Lỗi ở B2 (không vào được chat...) → giữ `finalizing`, `last_error`, lượt 18:45 thử
lại; 2 lượt vẫn lỗi → Telegram nhờ chủ shop nhắn tay. Sổ Kho đã ghi rồi nên kho vẫn
đóng được hàng.

## Chủ shop bấm "Chưa ổn" (`blocked`)

Đơn SPX đã tạo nhưng chưa vào Sổ Kho nên kho không đóng. KHÔNG tự huỷ, KHÔNG tạo lại; ghi `▸ [chờ anh] Đơn <mã> cần huỷ trên spx.vn` và chờ chủ shop
quyết (24/12/2026: đơn nay tạo trước khi chủ shop xem nên case này sẽ gặp nhiều hơn).

## Việc nhân viên kho

Đọc ghi chú "Gửi đơn bù" trong Sổ Kho, tick `done` khi đã đóng — không liên quan task.
