# Chrome nào dùng cho sàn nào (Claude in Chrome)

Xác minh thật ngày **2026-10-22** bằng cách mở trang seller của từng sàn trên
từng browser và đọc nội dung trang.

**Trước đó file này KHÔNG tồn tại**, dù 7 skill đều viết "dùng `select_browser`
deviceId TikTok / deviceId Shopee" và link tới một tài liệu tên
`reference_chrome_browsers` bằng kiểu wiki-link.
Hậu quả: mỗi phiên phải tự đoán, đoán trượt thì tưởng là "bị chặn không vào được
TikTok" (gặp thật 22/10).

## ⭐ Chrome này không được thì THỬ SANG CHROME KIA (chủ shop chốt 31/12/2026, áp dụng MỌI việc, cả 2 chiều)

Chủ shop: "toàn bộ việc gì nếu gg vàng không được thì sang gg minh và ngược lại, vì nhiều khi bị lỗi".
Mục này **thắng** các câu "cấm mở Shopee trên Chrome Minh", "đừng mở TikTok trên Chrome Minh" ở bên dưới: vẫn mở Chrome chính
trước theo bảng tra, nhưng Chrome chính lỗi thì Chrome kia là dự phòng, không bỏ việc giữa chừng.

1. **Trước khi kết luận "đăng xuất / lỗi": chạy `list_connected_browsers` xem `inUse` đang là deviceId nào.** Phiên có thể TỰ NHẢY sang
   Chrome khác giữa chừng dù đã `select_browser` từ đầu; dấu hiệu: tab cũ báo "not in Claude's tab group".
   Nhảy nhầm thì `select_browser` lại đúng deviceId rồi mở lại trang.
2. Đúng Chrome chính mà vẫn đăng xuất / không kết nối / trang lỗi → `select_browser` sang Chrome kia (vàng `14db4f42…` ↔ Minh
   `40800ac7…`), mở lại đúng trang đó. Vào được thì làm tiếp bình thường.
3. **Cả 2 Chrome đều không được** mới báo chủ shop, nói rõ đã thử cả 2. Không tự nhập mật khẩu.
4. Đổi Chrome giữa việc đang gửi tin / tạo đơn: kiểm lại tin hoặc đơn đã đi chưa rồi mới làm tiếp, tránh gửi trùng, tạo trùng.
5. CAPTCHA không phải lỗi Chrome: không đổi Chrome để né, làm theo quy tắc CAPTCHA đang có.

*Sự cố thật 31/12/2026:* đang gửi bù `_ant.doraemon_`, phiên tự nhảy từ Chrome vàng sang Chrome Minh, thấy trang đăng nhập SPX nên báo
nhầm "SPX đăng xuất"; bên Chrome vàng SPX vẫn đăng nhập bình thường.

## ⚠️ Từ 17/12/2026 (chủ shop nhắc lại 24/12/2026): MỌI việc TikTok chạy ở Chrome vàng

**Chốt lại 24/12/2026:** chủ shop báo "TikTok trên Chrome Minh bị lỗi, sang Chrome SOME.TIME màu vàng cho các
tác vụ trên TikTok". Tức quy tắc 17/12 bên dưới **vẫn đang áp dụng, không còn coi là vài ngày**: đừng mở TikTok
trên Chrome Minh, đừng nhắc chủ shop đăng nhập TikTok bên Chrome Minh. Kiểm thật 18:05 ngày 24/12: Chrome vàng
mở `seller-vn.tiktok.com/homepage` vào thẳng trang chủ Seller Center (đã đăng nhập).
Cùng ngày đã sửa nốt các chỗ còn ghi TikTok = Chrome Minh: tin nhắc hết hạn phiên của `scripts/watchdog.py`
(trưa 24/12 nó vẫn nhắc "đăng nhập lại trên Chrome Minh"), `C:\Users\Admin\.claude\scheduled\run-job.ps1`
(ngoài repo), bảng tra + mục "Cách dùng" bên dưới, và các skill `daily-chat-digest`, `check-koc`,
`review-followup-tiktok-dm`, `resend-missing-item`, `notice_naming`, `reference_ads_cost`.
Phiên TikTok 7 ngày (mục dưới) giờ tính theo lần đăng nhập ở **Chrome vàng**: hết hạn thì chủ shop đăng nhập lại
ở Chrome vàng rồi bấm `Da dang nhap lai TikTok.bat`.

Chiều 17/12/2026 TikTok Seller trên Chrome Minh (`40800ac7…`) bị đăng xuất, chủ shop đăng nhập TikTok
bên **Chrome vàng** (`14db4f42-cf48-4668-9bbb-633ede2a6d7f`) và chốt chuyển tạm CSKH, rồi "chuyển luôn"
các task TikTok còn lại. Mục này **thắng** mọi chỗ trong skill ghi TikTok = Chrome Minh / `40800ac7…`.

- Chrome vàng: TikTok (Seller, Affiliate, quảng cáo, tiktok.com) + Shopee + SPX, mỗi trang 1 tab riêng.
- Chrome Minh: chỉ còn Sapo.
- Đã mở thử trên Chrome vàng 17/12 và vào được: inbox Seller, đánh giá sản phẩm, Hàng mẫu Affiliate,
  quảng cáo GMV Max, tin nhắn tiktok.com/business-suite.
- Tin Telegram của `scripts/watchdog.py` trước 24/12/2026 ghi "đăng nhập lại trên Chrome Minh" (hiểu là Chrome vàng);
  từ 24/12 đã sửa thành "Chrome vàng (SOME.TIME)".

**Về như cũ** chỉ khi chủ shop nói rõ chuyển TikTok về Chrome Minh: xoá mục này, trả lại bảng tra + các chỗ sửa
24/12 ở trên, và xoá khối
`TAM-TIKTOK-CHROME-VANG` trong 6 file `C:\Users\Admin\.claude\scheduled-tasks\<task>\SKILL.md`:
`cskh-inbox-day`, `review-return-check-twice-daily`, `check-koc-nightly`, `resend-create-1500`,
`resend-finalize-1545`, `tai-ads-tiktok-hang-thang`.

## Bảng tra

| Browser | deviceId | Máy | Dùng cho | Shortcut trên desktop PC |
|---|---|---|---|---|
| Browser 2 | `40800ac7-074b-4077-be62-257ed7e08ef7` | Windows (PC trực) | **Chỉ còn Sapo** (trước 17/12/2026 là TikTok Shop Seller + Sapo; TikTok ở đây lỗi/mất phiên, xem mục đầu) | "Minh - Chrome" (icon xanh, chữ M) |
| — | `14db4f42-cf48-4668-9bbb-633ede2a6d7f` | Windows (PC trực) | **TikTok (Seller, Affiliate, quảng cáo, tiktok.com) từ 17/12/2026 + Shopee Seller (banhang.shopee.vn) + SPX** — Shopee dùng cái này từ 29/10/2026. Đã đăng nhập Shopee. Hiện tên "DESKTOP-N7T8LNP" trong `list_connected_browsers` | "Minh (SOMETIME) - Chrome" (icon vàng) = `--profile-directory="Profile 1"` (xác nhận 03/11/2026) |
| Browser 3 | `81a996d1-12b5-4382-98bf-5f4cad64cb1d` | Windows (PC trực) | Shopee — **29/10/2026 không còn kết nối**, trước đó bị chặn domain | "SOMETIME Chrome" (icon vàng) |
| Browser 1 | `af1ae8fc-e64d-4535-8f38-2c363921db7d` | macOS (máy Mac) | Chỉ có quyền `banhang.shopee.vn` — **không vào được TikTok** | — |

Chủ shop còn 1 Chrome thứ 3 trên PC ("SOMETIME Chrome (2)", cũng icon vàng, cũng
là Shopee) nhưng lúc xác minh **không thấy kết nối** — nếu sau này
`list_connected_browsers` trả về 4 browser thì cái mới là nó.

## ⚠️ Chrome vàng đóng / extension rớt = task KHÔNG thấy Shopee (sự cố 03/11/2026)

Chrome vàng "Minh (SOMETIME)" (Profile 1) mà **đóng cửa sổ, hoặc extension Claude
trong đó rớt kết nối** thì `14db4f42…` biến khỏi `list_connected_browsers`
(`select_browser` báo "No connected browser"). Trước đây task CSKH không ghi rõ
deviceId nên dễ rơi về Chrome Minh (TikTok, chưa đăng nhập Shopee) → thấy trang
login → báo nhầm "Shopee đăng xuất". Các ghi chú "Shopee đăng xuất" 29/10–03/11
nhiều khả năng là lỗi này.

**Cách khôi phục (làm thật 03/11/2026):** mở Chrome vàng → mở tab
`banhang.shopee.vn` → bấm icon extension **Claude** (có dấu chấm than cam = chưa
kết nối) → đăng nhập/kết nối trong panel. Quyền site phải là "Trên mọi trang web".
Chỉ mở cửa sổ Chrome là CHƯA đủ, extension phải được kích hoạt bằng tay.

Hai task `cskh-inbox-day` / `cskh-inbox-night` đã có bước 0 ghi rõ: Shopee chỉ dùng
`14db4f42…`, cấm mở Shopee trên Chrome Minh *(31/12/2026: thay bằng thử sang Chrome Minh, xem mục ⭐ đầu file)*, không kết nối được thì bỏ qua Shopee
và báo "Chrome vàng chưa mở / extension mất kết nối" (không phải đăng xuất).

## ⚠️ `navigate` không kèm tabId sẽ mở Shopee ở Chrome Minh (sự cố 04/11/2026)

Lượt CSKH 10:50 ngày 04/11: đã `select_browser` 14db4f42 (vàng) nhưng `navigate`
Shopee **không kèm tabId** lại chạy trên đúng tab TikTok đang có sẵn (cùng tabId)
bên Chrome Minh → Shopee mở ở Chrome xanh, ra trang login, dễ báo nhầm "đăng xuất".
Các lượt khác cùng ngày (6/7 lượt đo được) vẫn tạo tab mới ở Chrome vàng đúng —
nên lỗi chập chờn. Cách làm chắc: `select_browser` → `tabs_context_mcp
{createIfEmpty:true}` → `navigate` **kèm tabId** lấy từ đó; tabId trùng tab TikTok
thì là nhầm Chrome. Tên "Browser N" trả về không đáng tin. Đã ghi vào bước 0 của
các task `cskh-inbox-*`.

## ⚠️ Phiên TikTok Seller tự hết hạn sau ĐÚNG 7 NGÀY (chốt 04/12/2026)

TikTok Seller Center trên Chrome Minh **tự đăng xuất đúng 7 ngày sau lần đăng nhập gần nhất**
(hộp "登录过期，请重新登录" / bị đẩy về `/account/login`). Đây là quy định của TikTok, không
phải lỗi Chrome hay lỗi task, và Claude không được nhập mật khẩu nên **chỉ chủ shop đăng nhập
lại được**. Đối chiếu cờ `C:\sokho\cskh-log\*tiktok-logout*.flag`:

| Hết hạn | Đăng nhập lại | Khoảng cách tới lần hết hạn kế |
|---|---|---|
| 28/10 00:34 | — | 7 ngày → 04/11 00:41 |
| 18/11 21:11 | ~22:00 18/11 | 7 ngày → 25/11 21:42 |
| 25/11 21:42 | ~00:20 26/11 | 7 ngày → 03/12 00:26 |
| 03/12 00:26 | ~11:30 03/12 | dự kiến ~11:30 10/12 |

Vì chủ shop hay đăng nhập lại vào buổi tối/đêm nên lần hết hạn kế cũng rơi vào đêm → CSKH
TikTok chết cả đêm (03/12: 00:26 → 11:30, 11 tiếng) và lượt quét đánh giá/trả hàng 08:00 bị chặn.

**Cách phòng (đã cài 04/12/2026):**
1. `scripts/watchdog.py` (Task Scheduler `Claude - Watchdog`, 30 phút/lần, 0 token) tính
   mốc hết hạn = lần cuối còn thấy đăng xuất (mtime cờ `tiktok-logout-alert-*.flag`) + 7 ngày,
   nhắc Telegram **trước 36 giờ và trước 6 giờ** (chỉ trong khung 08–21h) để chủ shop đăng
   xuất rồi đăng nhập lại vào lúc tiện ban ngày.
2. Chủ shop chủ động đăng nhập lại sớm → bấm đúp `Da dang nhap lai TikTok.bat` trên Desktop
   (= `python scripts/watchdog.py --tiktok-login`) để watchdog tính lại mốc 7 ngày.
   (Giả định đăng nhập lại sớm sẽ mở phiên 7 ngày mới — chưa kiểm chứng; nếu sai thì phiên vẫn
   hết hạn theo mốc cũ, task CSKH báo "đăng xuất" như trước và cờ mới tự sửa lại mốc.)
3. Lượt quét bị chặn được tự chạy bù (xem `review-return-check/SKILL.md` mục "Tự chạy bù").

Task CSKH gặp TikTok đăng xuất vẫn làm như cũ: tạo/cập nhật cờ `tiktok-logout-alert-<ngày>.flag`,
báo Telegram tối đa ~1 giờ/lần. **Đừng đổi tên kiểu cờ này** — watchdog dựa vào nó.

## ⚠️ Hai phiên Claude chạy cùng lúc = bị nhảy Chrome giữa chừng (16/12/2026)

Tối 16/12 phiên gửi bù và phiên "Đăng sản phẩm lẻ TikTok" cùng chạy: phiên này vừa `select_browser` xong, phiên kia chọn Chrome khác, thao tác
kế tiếp rơi sang Chrome kia → hiện "登录过期" giả hoặc "Tab ... is not in Claude's tab group". Cách làm đã chạy được:
- Gọi `select_browser` **ngay trước MỖI cụm thao tác**, đặt liền trước `browser_batch` / `file_upload` trong cùng 1 lượt gọi (không nhét vào trong batch).
- Thấy trang đăng nhập → chọn lại đúng deviceId rồi chụp lại 1 lần. Vẫn ra trang đăng nhập mới kết luận "đăng xuất", đừng báo Telegram ngay.
- Trước khi gõ tin luôn đọc lại tên khách + đúng sàn.

## Cách dùng

```
select_browser  deviceId = 14db4f42-...   → rồi mở seller-vn.tiktok.com / banhang.shopee.vn / spx.vn (mỗi trang 1 tab)
select_browser  deviceId = 40800ac7-...   → chỉ Sapo
```

Luôn `select_browser` TRƯỚC khi mở trang. Không chọn thì rơi về browser mặc định
(thường là Chrome trên Mac) → vào TikTok sẽ thất bại và dễ kết luận nhầm là "mất
quyền / bị chặn".

## ⚠️ Tên "Browser N" KHÔNG ổn định — chỉ tin deviceId

Gặp thật **2026-10-22 15:08**: chỉ còn 2 Chrome kết nối (Chrome trên Mac đã
ngắt), nên danh sách đánh số lại — `select_browser` với deviceId Shopee
(`81a996d1-…`) lại báo **"Selected browser 'Browser 2'"**, đúng cái tên mà
bảng trên gán cho Chrome TikTok. Dễ tưởng chọn nhầm rồi đi chọn lại cho
"đúng tên" → mới thật sự vào nhầm Chrome.

**Quy tắc: deviceId là thật, tên hiển thị chỉ là số thứ tự theo danh sách
đang kết nối.** Chọn đúng deviceId là xong, kệ tên trả về. Muốn chắc thì
`list_connected_browsers` xem deviceId nào đang `inUse`, hoặc mở trang seller
rồi đọc nội dung (xem mục dưới).

## Khi deviceId không còn khớp

deviceId đổi nếu extension cài lại hoặc Chrome đổi profile. Lúc đó:
1. Chạy `list_connected_browsers` xem danh sách thật.
2. Xác minh bằng cách mở trang seller của sàn rồi đọc nội dung
   (`get_page_text`): TikTok hiện "Đơn hàng cần vận chuyển...", Shopee hiện menu
   "Kênh Người bán".
3. **Cập nhật lại bảng trên rồi commit + push ngay** (xem `CLAUDE.md`).

Tốt hơn nữa: dùng `switch_browser` rồi **đặt tên có ý nghĩa** cho từng Chrome
(vd "PC - TikTok + Sapo", "PC - Shopee") — khi đó `list_connected_browsers` trả
về tên thay vì "Browser 2/3" và không cần tra deviceId nữa.

## ⚠️ Quyền domain của extension có thể MẤT — kiểm lại trước khi kết luận

**Gặp thật 2026-10-29:** cả **3** browser đều trả về `Navigation to this domain
is not allowed` khi mở `banhang.shopee.vn` — kể cả Browser 1 (Mac) mà bảng trên
ghi là "chỉ có quyền banhang.shopee.vn". TikTok (`seller-vn.tiktok.com`) lúc đó
vẫn vào bình thường trên Chrome PC.

Nghĩa là: **quyền domain nằm ở extension của từng Chrome và có thể bị reset**,
độc lập với chuyện Chrome đó có đăng nhập sàn hay không.

**Phân biệt 3 lỗi, đừng gộp làm một:**

| Hiện tượng | Nguyên nhân | Cách xử lý |
|---|---|---|
| `Navigation to this domain is not allowed` | extension chưa/không còn quyền domain | chủ shop cấp quyền trong extension |
| Trang mở được nhưng nhảy về màn đăng nhập | Chrome đó chưa đăng nhập sàn | đổi sang Chrome đúng (bảng trên) |
| Trang mở được, hiện "Không có quyền" | gõ sai URL | đi lại bằng menu thật, đừng gõ URL đoán |

**Cách kiểm 10 giây xem có phải lỗi quyền domain không:** trên **chính Chrome
đang lỗi**, mở một domain khác chắc chắn đang chạy được. Làm thật 29/10 trên
Chrome `81a996d1`: `seller-vn.tiktok.com` mở OK, `banhang.shopee.vn` báo
`Navigation to this domain is not allowed` → kết luận chắc chắn là allowlist
domain của extension thiếu `banhang.shopee.vn`, không phải lỗi profile/đăng nhập.

Hôm đó chủ shop đã bật quyền nhưng vẫn chặn — nên nếu gặp lại, **đừng thử đi
thử lại nhiều lần**, báo ngay để chủ shop mở `banhang.shopee.vn` rồi bấm icon
extension **ngay trên trang đó** mà cấp quyền cho site.

### Hiện trạng đo được 29/10/2026 (cả 3 Chrome đều KHÔNG vào được Shopee)

| deviceId | Máy | TikTok | Shopee |
|---|---|---|---|
| `40800ac7…` | Windows | mở được, **đã đăng nhập SOME.TIME** | chặn domain |
| `81a996d1…` | Windows | mở được nhưng **chưa đăng nhập** | chặn domain |
| `af1ae8fc…` | macOS | — | chặn domain |

Chủ shop khẳng định TikTok và Shopee nằm ở 2 Chrome riêng. Vì không Chrome nào
trong 3 cái này vào được Shopee, khả năng cao **Chrome đang đăng nhập Shopee là
profile thứ 4 chưa nối extension vào Claude** (đúng cái "SOMETIME Chrome (2)"
ghi ở trên, lần 22/10 cũng không thấy kết nối).

**Việc cần làm khi gặp lại:** mở đúng Chrome đang đăng nhập Shopee → bật/kết nối
extension Claude trong chính profile đó → chạy `list_connected_browsers`, phải
thấy **4** browser thì mới đi tiếp được.

Cách gỡ: chủ shop mở extension Claude trong đúng Chrome đó và cấp quyền cho
domain, Claude không tự cấp được.

### ✅ ĐÃ GỠ ĐƯỢC — Chrome Shopee thứ 4 đã nối extension (09:35 ngày 29/10/2026)

Lượt CSKH 09:35 ngày 29/10/2026 chạy `list_connected_browsers` thấy đúng dự đoán
ở mục trên: `81a996d1…` biến mất, thay vào đó là một Chrome Windows **mới**
`14db4f42-cf48-4668-9bbb-633ede2a6d7f` (hiện tên "Browser 1", `onThisComputer`).
`select_browser` sang nó rồi mở `banhang.shopee.vn/webchat/conversations` thì
**vào thẳng webchat, đã đăng nhập (VN) SOMETIME, đọc được danh sách hội thoại** —
không còn `Navigation to this domain is not allowed`.

Vậy "Chrome thứ 4" chính là Chrome đang đăng nhập Shopee, và nay đã có extension.
**Từ nay dùng `14db4f42…` cho Shopee**, đừng dựa vào `81a996d1…` nữa.

Nhắc lại cái bẫy tên: lần này `14db4f42…` hiển thị là **"Browser 1"**, đúng cái
tên mà bảng cũ gán cho Chrome Mac. Chỉ tin deviceId, đừng tin tên.

### ⚠️ ĐÍNH CHÍNH 29/10/2026: quyền domain theo TỪNG PHIÊN, không theo Chrome

Mục trên kết luận "quyền nằm ở extension của từng Chrome" — **chưa đúng hẳn**.

Đo thật cùng ngày, sau khi phiên PC đã vào Shopee thành công bằng `14db4f42…`:
một **phiên Claude khác (trên Mac)** chọn **đúng deviceId `14db4f42…` đó**, mở
**đúng URL `banhang.shopee.vn/webchat/conversations` đó** → vẫn
`Navigation to this domain is not allowed`.

→ Quyền site của Claude in Chrome được cấp **cho từng phiên hội thoại**, không
phải cấp một lần cho Chrome rồi mọi phiên dùng chung. Chủ shop bật quyền trong
Chrome (menu "Tiện ích" của Chrome) là điều kiện cần, **chưa đủ**.

**Hệ quả thực dụng:** nếu một phiên bị chặn domain mà phiên khác vào được, đừng
đi sửa Chrome nữa — **giao việc đó cho phiên đang có quyền** (thường là phiên
chạy trên PC trực), hoặc nhờ chủ shop xuất file rồi gửi thẳng vào chat.

Ghi thêm: Chrome `81a996d1…` từng vào được `seller-vn.tiktok.com` ở phiên Mac
nhưng không vào được Shopee — nên "allowlist domain" là có thật, chỉ là nó được
xét **theo cặp (phiên × domain)**, không theo Chrome.

## Lưu ý an toàn

Trang nhạy cảm (vd Hồ Sơ Shop của Shopee) sẽ bật hộp "nhập mật khẩu Shopee để
xác nhận" — **không bao giờ nhập mật khẩu**, thoát ra và đi đường khác, hoặc
báo chủ shop tự thao tác.

## ⚠️ KHÔNG tạo tab mới bằng `tabs_context_mcp {createIfEmpty:true}` khi đã có tab đăng nhập (sự cố 12/11/2026)

Lúc làm gửi bù trên TikTok (Chrome Minh, deviceId `40800ac7…`), tab đầu tiên vào được
inbox bình thường. Sau đó 1 lệnh `screenshot` bị `Script injection timed out`, nhóm tab
của phiên "biến mất" (`tabs_context_mcp` báo "no tab group"). Phiên làm sai: gọi
`createIfEmpty:true` rồi `navigate` → tab mới này luôn hiện **"登录过期，请重新登录"**
(đăng nhập hết hạn) dù tab cũ của chủ shop vẫn đăng nhập bình thường. Tab mới không dùng
chung phiên đăng nhập với tab Minh → tưởng là hết phiên TikTok, báo nhầm cho chủ shop.

Cách làm đúng:
- Gặp "not in Claude's tab group" → chỉ gọi lại `tabs_context_mcp` (không createIfEmpty),
  thường vài giây sau tab cũ hiện lại. Dùng tabId cũ, **không mở tab mới**.
- Dồn các thao tác liên tiếp (click + screenshot) vào 1 `browser_batch` để khỏi bị văng giữa chừng.
- Chỉ kết luận "TikTok hết phiên" khi tab ĐÃ ĐĂNG NHẬP trước đó cũng ra trang login.
- Click vào ô nhập chat ngay sau khi đóng lightbox ảnh có thể không focus → click lần 2 rồi
  chụp ảnh kiểm tra "0/2000" trước khi gõ tiếp.
- Danh sách chat TikTok đổi thứ tự liên tục khi có tin mới: luôn chụp ảnh xác nhận tên khách
  ở đầu khung chat ngay trước khi gõ/gửi.
- Gửi tin xác minh có SĐT khách → TikTok hiện hộp "Giữ thông tin bí mật của bạn an toàn"
  (Vẫn gửi / Hủy). Chủ shop đã duyệt bấm "Vẫn gửi" cho tin xác minh gửi bù (12/11/2026).
- **Hội thoại TikTok đã đóng** (nhãn "Đã đóng" cạnh tên khách): lần bấm Gửi đầu tiên chỉ MỞ LẠI cuộc trò chuyện, tin KHÔNG đi, ô chat bị xoá trắng, khung chat
  trống (gặp thật 28/12/2026, `phamtuanvu48`). Tải lại inbox, mở lại khách: chỉ thấy dòng "đã bắt đầu cuộc trò chuyện", không có tin → gõ gửi lại. Thấy tin rồi thì thôi.

## SPX Express (spx.vn) đăng nhập ở CHROME VÀNG "Sometime", không phải Chrome Minh (xác nhận 12/11/2026)

Gửi bù trên SPX phải dùng deviceId `14db4f42-cf48-4668-9bbb-633ede2a6d7f` (Chrome vàng, profile
"Sometime"). Chrome Minh (`40800ac7…`) hiện trang đăng nhập SPX — đừng bắt chủ shop đăng nhập lại,
chỉ cần `select_browser` sang Chrome vàng. Quy trình gửi bù mỗi bước dùng 1 Chrome:
- Chat TikTok (đọc ảnh ghi chú, gửi tin xác minh): từ 17/12/2026 cũng Chrome vàng `14db4f42…`, tab riêng (trước đó Chrome Minh `40800ac7…`)
- Tạo đơn SPX + tải nhãn PDF: Chrome vàng `14db4f42…`
Mỗi lần đổi Chrome phải `select_browser` rồi `tabs_context_mcp` (không createIfEmpty khi đã có tab).
Trong form SPX: ô "Giá trị bưu gửi" tự điền theo giá sản phẩm — đừng gõ thêm (từng thành "163.708.163.708").
Ô "Thời gian lấy hàng" mặc định có thể là ngày hôm qua — mở dropdown chọn ngày hôm nay.
