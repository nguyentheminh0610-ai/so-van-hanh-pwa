# Phương án xin API NGƯỜI BÁN của TikTok Shop + Shopee cho shop SOME.TIME

Soạn 04/12/2026 theo yêu cầu chủ shop (anh Minh), tham khảo bài chia sẻ
"Antigravity + ChatGPT/Claude + API + Cloudflare" trong group. Số liệu tra lại từ
tài liệu chính thức + bài hướng dẫn 2026 (nguồn ở cuối file). **Chưa làm gì
thật** — đây là bản kế hoạch để anh duyệt rồi làm theo.

---

## 0. Khác bài tham khảo ở chỗ nào

| | Bài trong group | Shop mình |
|---|---|---|
| Vai | Người làm **affiliate** (tiếp thị liên kết) | **Người bán** (seller) |
| Cổng API Shopee | Shopee **Affiliate** API (GraphQL, affiliate.shopee.vn) | Shopee **Open Platform** (open.shopee.com) |
| Cổng API TikTok | không dùng | TikTok Shop **Partner Center** (partner.tiktokshop.com) |
| Dữ liệu | hoa hồng, link, click | đơn hàng, hoàn, phí sàn/thực nhận, tồn, KOC, đánh giá |
| Hạ tầng | Cloudflare Workers + D1 | **đã có**: Supabase + Vercel (Sổ Vận Hành) + PC trực chạy script |

→ Ý tưởng "mỗi sáng mở lên biết nên làm gì" giữ nguyên, nhưng **không cần dựng
lại hạ tầng**. Chỉ cần thêm nguồn dữ liệu API thay cho trình duyệt.

---

## 1. Tình trạng hiện tại và API giải quyết được gì

Hiện mọi dữ liệu sàn lấy bằng **trình duyệt** (Playwright tải Excel, hoặc Claude
in Chrome đọc trang). Điểm yếu: gãy khi sàn đổi giao diện, tốn token khi qua
Claude, phải đăng nhập lại. API chính thức sửa được phần **lấy số liệu**;
phần **nhắn khách** thì cả 2 sàn đều siết (xem mục 4).

| Việc đang chạy | Đang làm bằng | API thay được? |
|---|---|---|
| `thang-moi` tải 6 file tháng (đơn, trả hàng, tài chính 2 sàn) | Playwright bấm Export | ✅ TikTok: Order + Return + **Finance** (Statements, Order Statement Transactions, Payments). Shopee: order list/detail + **escrow_detail** (phí sàn, thực nhận) + returns. Tính thẳng, bỏ file. Phải **chạy song song với file 1–2 tháng** để khớp định nghĩa doanh thu đã chốt 20/10. |
| `daily-warehouse-report` (đơn đã đóng chờ shipper, 48h chưa in) | Claude in Chrome đọc trang | ✅ Order API lọc trạng thái (TikTok `AWAITING_COLLECTION`, Shopee `READY_TO_SHIP`/`PROCESSED`) → script 0 token, Claude chỉ viết nhận xét. |
| "Hoàn về chưa nhận" (`sync_returns_feed.py`) | Sapo API | ✅ thêm Return & Refund API 2 sàn → bắt được đơn Sapo **thiếu phiếu** (TikTok bom-hủy) mà hiện phải đối chiếu tay cuối tháng. |
| `review-return-check` | Claude đọc trang | 🟡 Yêu cầu trả hàng: ✅ cả 2 sàn. Đánh giá: Shopee ✅ (`get_comment`/`reply_comment`), TikTok cần kiểm trong danh mục API khi tạo app. Nhắn khách vẫn qua Claude. |
| KOC (`check-koc`, flash sale KOC) | Claude in Chrome | 🟡 TikTok **Affiliate Seller API** (`seller.affiliate_collaboration.read/write`): open/target collaboration, tìm creator, số liệu creator 30 ngày, quy tắc hàng mẫu. Duyệt yêu cầu mẫu: kiểm thêm. Vẫn **hỏi anh trước** khi đụng hoa hồng. |
| Flash sale LIVE | Claude in Chrome | 🟡 TikTok Promotion API tạo được, nhưng quy tắc "hỏi trước khi đụng giá" giữ nguyên. |
| Tư vấn size / CSKH chat | Claude in Chrome | ❌ **giữ nguyên** — chat API cả 2 sàn đều hạn chế (mục 4). |
| Hiệu suất SKU, tồn kho | Sapo API | giữ Sapo (đã ổn). |
| Quảng cáo | chưa có | ❌ giai đoạn này bỏ: TikTok Ads là nền tảng khác (TikTok for Business), Shopee Ads API chỉ cấp cho ISV hợp tác chính thức. |

---

## 2. TikTok Shop — làm TRƯỚC (dễ, 1–2 ngày, không cần duyệt)

### Điều kiện
- Shop đã qua **KYC/KYB** trên Seller Center (shop đang bán = đã qua).
- Tài liệu TikTok ghi cần có **Account Manager** gắn với shop. Nếu chưa có thì vẫn thử đăng ký; bị chặn thì hỏi hỗ trợ Seller Center.
- Đăng ký Partner Center bằng **đúng email của tài khoản Seller Center** (email khác sẽ bị xếp nhầm vai).

### Các bước (anh làm phần đăng nhập, em làm phần cấu hình/code)
1. Vào `partner.tiktokshop.com` → đăng nhập bằng tài khoản Seller Center → chọn **"For TikTok Shop Seller"** (seller developer, KHÔNG chọn ISV) → liên kết shop SOME.TIME → kiểm tra tài khoản có nhãn "TikTok Shop seller".
2. App & Service → Create → **Custom App** (không phải Public) → category "TikTok Shop Seller" → bật API → điền Redirect URL (dùng `https://so-van-hanh-pwa.vercel.app/api/oauth/tiktok`, em sẽ tạo route này) → lưu **App key + App secret** (tuyệt đối không commit).
3. Chọn scope: Order, Product, Fulfillment, Logistics, Return & Refund, **Finance**, Promotion, Analytics/Data, **Affiliate Seller (read + write)**. Xin thêm Customer Service — xem mục 4, không kỳ vọng.
4. **Publish** → custom app xuất bản ngay, **không qua duyệt** (chỉ bị duyệt nếu là Connector app hoặc ≥25 shop ủy quyền — mình 1 shop).
5. Lấy **Authorization link** trong app → anh mở bằng tài khoản shop → bấm đồng ý → URL trả về có `code=` (**sống 30 phút, dùng 1 lần**).
6. Script đổi code → **access token (7 ngày)** + **refresh token** → gọi Get Authorized Shops lấy `shop_cipher` (mọi API cấp shop đều cần).
7. Task trên PC tự refresh token **mỗi 6 ngày** (refresh token cũng xoay theo chu kỳ 6 ngày, phải lưu cái mới).

### Webhook (tùy chọn, nên có)
Đăng ký `ORDER_STATUS_CHANGE`, `RETURN_STATUS_CHANGE`, `NEW_MESSAGE`... → endpoint HTTPS phải trả 200 trong 3 giây → đặt ở Vercel function của Sổ Vận Hành, ghi thẳng Supabase. TikTok tự gửi lại nếu lỗi (2 phút, 30 phút, 3 giờ, 12 giờ).

### Giới hạn
Rate limit TikTok không công khai, khuyến nghị 0.2–1 req/s cho tác vụ nặng, 5–20 req/s cho đọc nhẹ. Việt Nam nằm trong 16 thị trường hỗ trợ.

---

## 3. Shopee Open Platform — làm SAU (khó hơn, 1–3 tuần, có duyệt)

### Các bước
1. `open.shopee.com` → đăng ký tài khoản developer bằng email → khai thông tin; chọn loại **"Registered Business Seller"** (seller tự phát triển, **KHÔNG** chọn ISV — chọn ISV là mất quyền chat và khó đổi lại). Có thể cần mã số thuế / giấy ĐKKD của shop. Duyệt **~3 ngày làm việc**.
2. Tạo App → App Category **"Seller In House System"** (category quyết định toàn bộ quyền API, **không sửa được sau**).
3. Nhận **test partner_id / partner_key** + môi trường sandbox `partner.test-stable.shopeemobile.com` (sandbox không giống hẳn production, có lỗi "đã biết" chỉ xảy ra ở test).
4. Viết + chạy thử script ở sandbox (ký HMAC-SHA256, timestamp tính bằng **giây**).
5. **Go Live**: điền *Product Brief*, *Declaration of IT Assets*, URL hệ thống + **tài khoản test** cho Shopee vào xem (Sổ Vận Hành trên Vercel có sẵn URL — lợi thế). Duyệt lại **~1–3 ngày**, trạng thái thành Online → lấy **live partner_id / partner_key**.
6. Tạo link ủy quyền → anh đăng nhập shop `sometime_official` → đồng ý → nhận `code` + `shop_id` → đổi lấy **access_token (4 giờ)** + **refresh_token (30 ngày)**.
7. Task trên PC **refresh mỗi ~3 giờ** (refresh token có thể xoay, luôn lưu cả 2 token mới). Để quá 30 ngày không refresh = phải ủy quyền lại tay.

### Module cần
Shop, Order, Product, Logistics, **Payment (escrow_detail/escrow_list)**, Returns, Discount/Voucher/Flash Sale. Chat và Ads: xem mục 4.

### Giới hạn
~10 req/s mỗi shop. Ứng dụng Seller In-House chỉ dùng cho shop của mình.

---

## 4. Việc API KHÔNG lo được (nói thẳng để không kỳ vọng sai)

| | TikTok Shop | Shopee |
|---|---|---|
| **Chat với khách** | Scope `seller.customer_service` là scope hạn chế: yêu cầu ≥1.000 seller ủy quyền hoặc ≥1 triệu call/ngày. Seller tự dev "có thể được duyệt đặc biệt" nhưng phải chứng minh có sản phẩm chat đang chạy + đội dev. → xin thử 1 lần, không đợi. | Đóng với bên thứ ba từ **18/11/2024** (thông báo 1026). Seller chỉ xin được qua **Account Manager (RM)**, xét từng case, không qua ticket. → anh hỏi RM Shopee 1 lần; không có RM thì bỏ. |
| **Quảng cáo** | Nền tảng riêng (TikTok for Business Marketing API), đăng ký tách biệt. | Ads API chỉ cấp cho ISV hợp tác chính thức. |
| **Kết luận** | CSKH chat tiếp tục chạy bằng Claude in Chrome như hiện tại. API chỉ **bổ trợ**: khi khách hỏi "đơn em đâu", Claude tra đơn qua API thay vì mở trang. |

---

## 5. Kiến trúc đề xuất (tận dụng cái đang có)

```
TikTok API ──┐                         ┌─ Sổ Vận Hành (Vercel) đọc Supabase
Shopee API ──┼─► script Python trên PC ─┼─► Supabase (bảng mới: platform_orders,
Sapo API ────┘   (Task Scheduler, 0 token)   platform_finance, platform_returns...)
                                        └─ Telegram báo cáo (giữ như cũ)
TikTok webhook ─► Vercel /api/webhook/tiktok ─► Supabase (đơn/hoàn đổi trạng thái tức thì)
```

- **Không cần Cloudflare**: Vercel + Supabase đã có và đang chạy; thêm 2 route (oauth callback, webhook) là đủ. Nếu sau này muốn tách riêng thì Cloudflare Worker cũng được, nhưng là việc phụ.
- **Token/secret**: repo PUBLIC → lưu ngoài repo theo đúng mẫu Sapo đang dùng: Mac `~/.config/san/tiktok.json`, `~/.config/san/shopee.json`; PC `C:\Users\Admin\.config\san\...`. File git chỉ ghi placeholder. Trước commit chạy `git diff --cached | grep -iE "token|key|secret"`.
- **Chạy thật chỉ trên PC** (quy tắc 21/10). Mac chỉ viết code + chạy thử bằng sandbox/token đọc.
- **Scope tối thiểu cần dùng**, không xin thừa.

---

## 6. Lộ trình

| Tuần | Việc | Ai làm |
|---|---|---|
| 1 | Đăng ký Partner Center TikTok, tạo Custom App, ủy quyền shop, script lấy token + đọc đơn 7 ngày gần nhất, so với Sapo | anh: đăng nhập + bấm ủy quyền (15 phút); em: còn lại |
| 1 | Đăng ký open.shopee.com (Registered Business Seller), tạo app Seller In House → chờ duyệt | anh: đăng ký + khai thông tin; em: điền Product Brief |
| 2 | TikTok: Finance + Return API → bảng Supabase → bản so sánh với file tháng 11 | em |
| 2–3 | Shopee: test sandbox → Go Live → ủy quyền → escrow + order | anh: bấm Go Live, ủy quyền; em: code |
| 3–4 | `daily-warehouse-report` chuyển sang đọc API (0 token); "Hoàn về chưa nhận" thêm nguồn API sàn | em |
| tháng 1/2027 | Chạy `thang-moi` song song: API vs file. Khớp 2 kỳ liên tiếp thì bỏ tải file | em, anh duyệt số |
| song song | Hỏi 1 lần: TikTok Customer Service scope, Shopee RM về chat API. Có thì tốt, không thì giữ Chrome | anh |

---

## 7. Việc cần anh quyết / tự làm

1. **Đồng ý lộ trình** trên, hoặc chỉ làm TikTok trước (em khuyên vậy: nhanh, không duyệt, đã bao được tài chính + đơn + KOC).
2. Khi làm TikTok: anh đăng nhập `partner.tiktokshop.com` bằng tài khoản Seller Center (em không được nhập mật khẩu thay anh), em hướng dẫn từng bước qua chat hoặc anh để em điều khiển Chrome **Browser 2** (TikTok) sau khi anh đã đăng nhập.
3. Khi làm Shopee: chuẩn bị mã số thuế / ĐKKD nếu form hỏi; cho em biết shop có **Account Manager Shopee** không (quyết định việc xin chat API).
4. Cho em biết anh có muốn bật webhook (đơn/hoàn đổi trạng thái về Supabase tức thì) hay chỉ cần kéo theo lịch 15–30 phút/lần (đơn giản hơn, đủ cho báo cáo ngày).

---

## Nguồn tra (04/12/2026)
- TikTok Partner Center: seller developer onboarding, publish custom app, Finance API overview, Affiliate Seller API overview, Customer Service API overview (`partner.tiktokshop.com/docv2/...`).
- Deltologic — TikTok Shop API Integration Guide (2026): token 7 ngày, custom app không duyệt trừ Connector/≥25 shop, webhook, thị trường có Việt Nam.
- Rig.so — Connect TikTok Shop with your own app: bước đăng ký seller developer, Custom App publish ngay, code 30 phút.
- UnifyPort — TikTok Customer Service API approval checklist 2026: ngưỡng 1.000 seller / 1 triệu call/ngày.
- Shopee Open Platform (qua API2Cart, publicapis.io, inlinex, mu-hanz/shoapi, EcomPHP issue #63/#87, Hinten/next_erp #1524): Seller In House System, duyệt 3 ngày, Go Live (Product Brief + IT Assets + tài khoản test), token 4h/30 ngày, 10 req/s, chat đóng với bên thứ ba từ 18/11/2024 (thông báo 1026), Ads chỉ ISV hợp tác.
