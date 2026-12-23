# Luồng gửi bù (chốt 17/11/2026; từ 24/12/2026 còn 1 LẦN DUYỆT)

> **⭐ CHỐT 24/12/2026:** bỏ duyệt lần 1. Đủ thông tin là task gửi tin xác minh + tự tạo đơn SPX; chủ shop duyệt 1 lần khi đã có PDF + đối chiếu, bấm là đơn
> vào Sổ Kho luôn. Điều kiện tự tạo đơn + xử lý khi khách sửa thông tin: mục 1h [resend-collect-verify.md](resend-collect-verify.md). *Lý do:* chủ shop thấy
> phần gửi bù đã làm đúng, duyệt 2 lần là thừa.

**Trạng thái (17/11/2026): ĐÃ TRIỂN KHAI, CHƯA CHẠY THẬT CASE NÀO.** Có: SQL
`scripts/resend-tables.sql` (chủ shop đã chạy trên Supabase), tab "Gửi bù"
(`resend.js`), quy trình [resend-collect-verify.md](resend-collect-verify.md) (4 task
CSKH đã trỏ vào), [resend-run-1500.md](resend-run-1500.md) (task `resend-create-1500`
cron 15:00 & 15:20, `resend-finalize-1545` cron 15:45 & 18:45). Task nằm ở
`C:\Users\Admin\.claude\scheduled-tasks\` (ngoài git). Chưa thử đủ vòng với khách thật:
chưa rõ task chạy nền xử lý được hộp "Giữ thông tin bí mật" của TikTok khi gửi tin có SĐT.

Lý do làm: hôm 16/11/2026 chủ shop và Claude làm tay 2 case (`q.a.n.h_`,
`_phuonganh1811`), chủ shop muốn có cơ chế phát hiện + duyệt tập trung, ổn
định, tiết kiệm limit.

## Luồng

| Bước | Ai | Việc |
|---|---|---|
| 1 | Task CSKH (sẵn có) | Phát hiện khách báo thiếu, mở dòng `resend_cases`, hỏi thông tin |
| 2 | Task CSKH | Đủ ảnh + SĐT + địa chỉ + món thiếu, không còn yêu cầu mở trên sàn → **chốt dữ liệu**, gửi **tin xác minh** |
| 3 | Task CSKH, cùng lượt | Tạo đơn SPX, tải PDF, tự đối chiếu với dữ liệu đã chốt, soạn sẵn dòng Sổ Kho, báo chủ shop |
| 4 | Chủ shop | **Duyệt (1 lần duy nhất)**: xem ảnh khách gửi, PDF, kết quả đối chiếu. Bấm xong đơn **vào Sổ Kho ngay** |
| 5 | Lượt CSKH kế tiếp | Ghi sổ lỗi, nhắn khách ảnh chụp + mã vận đơn + **ngày đi** (hôm nay/ngày mai) |

Kho đóng hàng muộn nhất **16h**, nên đơn muốn đi trong ngày phải có **PDF trong Sổ Kho
trước 15h30** để kho kịp in (chốt 18/11/2026, thay cho mốc cũ "xong trước 16h").

**Chốt 18/11/2026 — thay cho "phiên tạo đơn cố định 15h":** tạo đơn NGAY khi đủ thông tin (24/12/2026, trước là "sau duyệt lần 1"),
do lượt CSKH phát hiện. Hai task `resend-create-1500` / `resend-finalize-1545` giữ làm
dự phòng (cổng rẻ nên không tốn).

## Quy tắc đã chốt

- **Tạo đơn chỉ chép từ dữ liệu đã chốt** ở bước 2 (đúng nội dung tin xác minh
  khách đã đồng ý), không đọc lại ảnh, không suy luận lại. Khách sửa thì gửi tin
  xác minh mới và chốt bản mới. Đối chiếu PDF cũng so với bản chốt này.
- Dữ liệu đầy đủ (SĐT, địa chỉ) **không đưa vào Supabase hay git** (khóa nằm
  trong repo public). Bảng chỉ giữ SĐT che + tỉnh/phường. Bản đầy đủ nằm ở file
  cục bộ trên PC (ngoài git) và trong Telegram gửi chủ shop.
- Khách chưa trả lời tin xác minh vẫn tạo đơn (24/12/2026, thay "chưa xác nhận thì không tạo"); khách sửa sau đó → mục 1h.4 collect-verify.
- **Chống trùng:** khóa duy nhất (sàn, handle khách, mã đơn gốc) ngay ở database;
  trước khi mở case mới kiểm `resend_cases`, Sổ Kho (`gui_don_bu`), SPX theo SĐT
  trong 7 ngày, lịch sử chat. Khách hỏi lại thì trả lời theo trạng thái hiện tại
  (đã tạo: gửi mã vận đơn; chưa tạo: nhắc giờ), không mở case mới. Món khác cùng
  đơn: gộp nếu chưa tạo đơn, mở case phụ nếu đã tạo.
- **Đang tạo đơn thì khóa:** đổi `approved` -> `creating` có điều kiện; lưu mã
  vận đơn ngay sau khi tạo; case kẹt `creating` quá 30 phút thì KHÔNG tự tạo lại,
  tra SPX theo người nhận rồi báo chủ shop.
- Mỗi tin nhắn khách có cờ riêng (`msg_sent`), gửi tin nào tick tin đó, chạy lại
  chỉ gửi tin chưa tick.
- Lỗi Chrome/SPX: thử tối đa 3 lần/lượt, vẫn lỗi thì giữ `approved`, ping
  Telegram 1 lần, không loop trong 1 lượt. Có thêm 1 lượt chạy lại.
- Khách im lặng: nhắc 1 lần sau 24h, 72h chuyển `stalled` và báo chủ shop.
- Khung giờ lấy hàng SPX chọn theo giờ hiện tại (tránh khung đã qua).
- Giờ xác nhận của khách tính theo **giờ khách nhắn trên sàn**, không phải giờ
  task đọc tin.
- **Món gửi bù đang hết hàng (chủ shop chốt 22/11/2026):** vẫn tạo đơn bình thường, kho tự thu xếp hàng. Không chặn, không hỏi khách đổi món.
- **Khách muốn hoàn tiền thay vì nhận gửi bù (22/11/2026):** hướng dẫn khách bấm hoàn tiền trên sàn, đẩy lên Sổ Vận Hành (`⚑ hoantien=1`), chủ shop duyệt trên sàn — chi tiết ở collect-verify mục 1.

## Mốc giờ (chốt 18/11/2026)

- Khách KHÔNG được báo ngày đi cho tới khi biết chắc: **Tin "đang tạo đơn"**
  không nói ngày; **ngày đi chỉ báo ở tin sau khi chủ shop duyệt**.
- Quy tắc chọn ngày đi: ghi Sổ Kho xong (PDF đã có trong Sổ Kho) **trước 15h30** ->
  "đơn đi hôm nay"; sau 15h30 -> "đơn đi ngày mai". Nên chủ shop duyệt muộn vẫn
  không sao, tin vẫn đúng sự thật; chỉ ngày đi lùi sang mai.
- Để kịp "hôm nay", gợi ý hạn: chủ shop duyệt trước ~15h10.
- Khung giờ lấy hàng SPX chọn theo giờ hiện tại (không chọn khung đã qua).
- Bỏ phân biệt Tin 2a / 2b theo giờ khách xác nhận (cũ, 17/11/2026: trước/sau 14h).
  Cột `confirm_slot` không còn dùng để chọn tin; ngày đi do giờ ghi Sổ Kho quyết định.

## Mẫu tin nhắn khách (chủ shop chốt 17/11/2026)

**THỨ TỰ CHỐT LẠI 23/11/2026 (thay "xin lỗi trước mọi tin hỏi" ngày 22/11):** **tin xin ảnh vỏ đơn ĐẦU TIÊN, không xin lỗi**
→ khách gửi ảnh → tin xin lỗi + lý do → tin hướng xử lý → tin xin thông tin. Giống giao nhầm / hàng lỗi: xin bằng chứng trước,
lời xin lỗi đi kèm lý do sau khi có bằng chứng. Khách đã gửi ảnh từ đầu → bắt đầu luôn từ tin xin lỗi.

**Tin XIN LỖI** — 1 tin riêng (không gộp), gửi khi đã có ảnh, ngay trước tin hướng xử lý:

```
Dạ, shop xin lỗi vì bên mình vừa có bạn ở kho mới vào làm nên đóng hàng bị thiếu ạ. Về vấn đề này mình chắc chắn sẽ note và báo lại anh quản lý để cải thiện ngay, mình xin phép đề xuất hướng xử lý như sau ạ.
```
(Chủ shop duyệt 23/11/2026: nêu lý do "bạn ở kho mới vào làm nên đóng hàng bị thiếu" + kết bằng "đề xuất hướng xử lý" giống giao nhầm/hàng lỗi.)

**Tin hướng xử lý — gửi NGAY SAU tin xin lỗi** (thêm 23/11/2026 vì chủ shop muốn giao thiếu cũng có đề xuất hướng xử lý;
câu Claude soạn theo mẫu "đổi hàng miễn phí" của giao nhầm, chủ shop chưa duyệt từng chữ):
```
Mình sẽ gửi bù miễn phí sản phẩm còn thiếu cho bạn ạ.
```
Thứ tự case mới: tin xin ảnh (nếu chưa có, chờ khách gửi) → tin xin lỗi → tin hướng xử lý → tin xin thông tin. Cờ `xl@HH:MM` phủ tin xin lỗi + tin hướng xử lý.

- **Chỉ gửi 1 lần/case**, ghi `xl@HH:MM` vào `hoi=` trong dòng `☑` của `owner_note` TRƯỚC khi gửi (cờ chống trùng, không cần cột mới).
- **Không gửi** nếu trong chat đã có lời xin lỗi của shop/nhân viên cho đúng vụ này (đọc lại cả hội thoại, mục 2
  của collect-verify), hoặc phiếu mở từ lượt review-return-check đã gửi tin xin lỗi sau Tin 3a (xem `.claude/shared/mau-tin-nhan-tra-hang.md`, Tin 3b giao thiếu).
- Khách đã gửi ảnh bằng chứng (nên bỏ tin xin ảnh) thì mở đầu luôn bằng tin xin lỗi, rồi hướng xử lý, rồi hỏi SĐT/địa chỉ.
- Khách đang tranh chấp/đòi hoàn tiền: không thuộc luồng này (xem collect-verify mục 1), đừng gửi.

**Xin ảnh vỏ đơn / ảnh bằng chứng** (BẮT BUỘC có ảnh bằng chứng mọi case, chốt lại 18/11/2026; khách ĐÃ gửi ảnh sản phẩm/gói hàng nhận được thì KHÔNG gửi tin này — chốt 18/11/2026 tối — xem mục "Ảnh bằng chứng" trong
[resend-collect-verify.md](resend-collect-verify.md)). Nguyên văn chủ shop soạn 13/10/2026:

```
Để shop kiểm tra và hỗ trợ gửi bù sản phẩm còn thiếu cho bạn nhanh nhất, bạn chụp giúp shop 1 tấm ảnh phần vỏ đơn hàng (tem/mã vận đơn dán bên ngoài túi/hộp) gửi qua đây giúp shop nhé ạ.
```
Giao sai hàng: nhờ khách chụp thêm sản phẩm nhận được (không có mẫu chốt riêng → dùng câu trên, thêm "và sản phẩm bạn nhận được" ngay sau "vỏ đơn hàng").

**Hỏi thông tin nhận hàng** (thay Tin 1 cũ; vì sàn chặn SĐT/địa chỉ dạng chữ):

> ⚠️ **Từ 16/12/2026 các mẫu dưới đây CHỈ dùng cho TikTok.** Shopee xoá cả ảnh có SĐT → dùng câu ở
> [lay-thong-tin-khach-16-12.md](lay-thong-tin-khach-16-12.md) mục 2 (có ảnh tem thì chỉ xin SĐT viết bằng chữ).

**Chốt 23/11/2026 (thay bản 22/11 liệt kê 3 cách):** báo ngắn lý do sàn chặn, chỉ đưa 2 cách ảnh; GỘP luôn câu hỏi sản
phẩm thiếu (tên mẫu, size, số lượng) — thường khách đã nói, thiếu phần nào thì hỏi đúng phần đó trong ngoặc:
```
Dạ bạn cho shop xin họ tên, SĐT, địa chỉ nhận hàng và sản phẩm bị thiếu (tên mẫu, size, số lượng) để shop gửi bù nhé ạ. Vì sàn không cho gửi SĐT và địa chỉ qua tin nhắn, bạn gửi giúp shop thông tin đó bằng ảnh nhé ạ (ảnh chụp màn hình ghi chú điện thoại, hoặc ảnh chụp phần thông tin giao hàng của đơn trên sàn).
```
- Khách đã nói đủ tên mẫu + size + số lượng → bỏ đoạn "và sản phẩm bị thiếu (tên mẫu, size, số lượng)".
- Khách nói thiếu một phần (vd chỉ nói tên mẫu) → chỉ giữ phần còn thiếu trong ngoặc, vd "(size, số lượng)".
- **Cách 3 — CHỈ gửi khi khách nói không biết làm / không gửi được ảnh:**
  `Dạ bạn có thể ghi họ tên, SĐT, địa chỉ ra 1 tờ giấy rồi chụp ảnh gửi shop cũng được ạ.`

Lưu ý: SĐT trong đơn trên TikTok bị che; cách chụp thông tin giao hàng chỉ có
ích khi khách tự mở đơn của họ. Cả 2 cách đều là ảnh nên **bắt buộc gửi tin xác
minh lại** (đọc ảnh dễ nhầm số).

**Hỏi thông tin nhận hàng — theo phần còn thiếu** (chốt 21/11/2026, case #9 `ntt1072006` bị hỏi lại
SĐT/địa chỉ đã gửi). Chọn mẫu theo dòng `☑ sdt= diachi= anh=` của phiếu (mục 1f.3 + 1g file collect-verify); mẫu gộp ở trên
**chỉ dùng khi cả SĐT và địa chỉ đều chưa có**, và bỏ chữ "họ tên" (tên lấy trên sàn):

| Còn thiếu | Tin gửi khách |
|---|---|
| Chỉ SĐT (**TikTok**) | `Dạ bạn cho shop xin thêm số điện thoại nhận hàng để shop tạo đơn gửi bù cho bạn nhé ạ. Sàn hay chặn gõ số, bạn chụp màn hình ghi chú có số gửi shop, hoặc gõ cách bằng dấu chấm (vd 09.12.345.678), hoặc ghi ra tờ giấy rồi chụp ảnh gửi shop giúp shop ạ.` |
| Chỉ SĐT (**Shopee**, 16/12/2026) | `Dạ bạn cho shop xin số điện thoại nhận hàng nhé ạ. Sàn hay xoá tin có số điện thoại, bạn viết bằng chữ giúp shop, ví dụ "không chín tám bảy..." ạ.` |
| Chỉ địa chỉ | `Dạ bạn cho shop xin địa chỉ nhận hàng đầy đủ gồm số nhà, phường/xã, tỉnh/thành để shop gửi bù đúng chỗ cho bạn nhé ạ.` |
| Địa chỉ thiếu phường/xã hoặc tỉnh | `Dạ địa chỉ bạn gửi shop còn thiếu <phường/xã | tỉnh/thành>, bạn bổ sung giúp shop để shop tạo đơn gửi bù nhé ạ.` |
| SĐT + địa chỉ (**TikTok**; Shopee: câu xin 2 tin riêng ở file 16-12) | mẫu gộp ở trên, bỏ "họ tên": `Dạ bạn cho shop xin SĐT và địa chỉ nhận hàng để shop gửi bù nhé ạ. ...` |
| Chỉ ảnh | tin "Xin ảnh vỏ đơn" ở trên — KHÔNG kèm câu xin SĐT/địa chỉ |

Trong tin **không nhắc tới** mục khách đã gửi (không viết "shop đã nhận địa chỉ, giờ xin thêm SĐT" — ngắn gọn là
đủ). ~~Trên Shopee... (Shopee không chặn số)~~ — SAI từ 12/2026: Shopee xoá mọi tin/ảnh có SĐT dạng số, theo
[lay-thong-tin-khach-16-12.md](lay-thong-tin-khach-16-12.md).

**Tin xác minh:** mẫu duy nhất nằm ở `SKILL.md` Step 2b (chốt 22/11/2026 — không
chép lại ở đây nữa để khỏi lệch). Gửi thành 1 tin, xuống dòng bằng Shift+Enter.

**Tin ghi nhận** (ngay khi khách xác nhận thông tin, cờ `msg_ack_at`; không hứa giờ):

```
Dạ shop đã ghi nhận ạ, shop xử lý ngay cho bạn nhé ạ.
```

**Tin "đang tạo đơn"** (cờ `msg_creating_at`; KHÔNG nói ngày đi, KHÔNG nhắc chuyện duyệt. Từ 24/12/2026 KHÔNG gửi ngay sau tin xác minh —
2 tin liền nhau khách thấy rối; chỉ gửi khi khách đã trả lời xác minh mà chưa nhận Tin ghi nhận):

```
Dạ ok ạ. Bạn yên tâm các đơn gửi bù bên mình sẽ ưu tiên trước hết ạ, shop đang tạo đơn cho bạn, có mã vận đơn shop gửi bạn liền nhé ạ.
```

**Dòng ngày đi** (thêm vào tin mã vận đơn sau khi chủ shop duyệt, chọn theo giờ ghi Sổ Kho):

- Trước 15h30: `Đơn của bạn sẽ được gửi đi trong hôm nay ạ.`
- Sau 15h30: `Hôm nay đơn vị vận chuyển đã qua giờ lấy hàng nên đơn sẽ được gửi đi vào ngày mai ạ, mong bạn thông cảm giúp shop nhé ạ.`
  (Lúc quá 0h đổi "ngày mai" thành "hôm nay (ngày ...)". Lý do chọn câu "đã qua giờ lấy hàng":
  có thật, không đổ lỗi ai, không nhắc tới kho.)

## Chưa làm / cần theo dõi

- Chạy thử toàn vòng với 1 case thật rồi chỉnh quy trình theo thực tế.
- Tin xin lỗi khi case trượt qua 15h (chưa có câu chữ chốt nên task không tự gửi).
- Bucket `notices-pdf` đang public mà tem có tên/SĐT/địa chỉ khách (chủ shop chưa quyết).
- Sapo không tự trừ tồn khi gửi bù trực tiếp qua SPX (chưa kiểm).
