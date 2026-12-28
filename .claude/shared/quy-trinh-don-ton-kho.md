# Quy trình đơn tồn ở kho ("tối ưu vận hành kho")

> Chủ shop train và chốt 19/12/2026. Bản cho bạn kho đọc/in (2 tờ A4): `sokho-luong-moi/quy-trinh-kho.html`
> (web thật: https://nguyentheminh0610-ai.github.io/so-kho-pyjama/quy-trinh-kho.html). Sửa một bên thì sửa cả bên kia.

**Mục đích (lời chủ shop):** xử lý đơn theo sàn, phải tìm ra nguyên nhân và cho hàng đi theo các đơn còn tồn trên sàn.
Lấy **sàn làm chuẩn**, đối chiếu với phiếu/kiện ở kho và Sổ Kho. **Không cần tra Sapo** (chủ shop hỏi vì sao phải tra,
kiểm lại thì sàn + Sổ Kho là đủ).

## Từ sàn về kho: làm trước khi in đơn mới
1. Xem đơn chưa đi trên sàn (TikTok "Cần gửi", Shopee "Chờ lấy hàng").
2. Chưa chuẩn bị hàng = đơn mới, để in sau cùng.
3. Đã chuẩn bị hàng → đếm phiếu + kiện ở kho, so từng mã. Sàn còn 3 đơn thì kho phải có đủ 3 phiếu chưa đóng hoặc kiện sót.
4. Thấy → đóng, tích đi, giao trước. Không thấy → tra mã trong Sổ Kho:
   - **Đã tích đi:** tìm kỹ ngoài kho (shipper bỏ sót); không có thì hỏi shipper đơn vướng gì, vd phiếu nhàu / thiếu QR
     nên shipper lấy rồi mà kho hãng không xác nhận được.
   - **Chưa tích đi:** phiếu có thể bị rơi → in lại 1 phiếu, đóng. Thấy phiếu cũ thì xé bỏ, tránh gửi 2 lần.
5. Đơn cũ rõ hết nguyên nhân rồi mới in đơn mới; in xong đếm số phiếu so với số đơn.

## Từ kiện ở kho ngược lên sàn: 3 nhóm (chủ shop yêu cầu gộp cho tổng quát)
1. **Phải đi:** sàn còn báo chưa đi, hoặc đơn gửi bù chưa gửi → đóng, tích đi, giao shipper.
2. **Không đi nữa:** đơn huỷ → bóc, kiểm, cất kệ. Sàn báo đã đi mà kiện còn ở kho (nghi in trùng) → để riêng, quản lý
   xác nhận trùng rồi mới cất kệ.
3. **Hàng về:** trả hàng / giao không thành công → tích đơn hoàn, bóc kiểm.

Không tra ra: để riêng, chụp ảnh báo quản lý.

## Khối số đơn đầu trang Sổ Kho (chốt 19/12/2026)
- (22/12/2026: thêm ô thứ 3 **Đã đóng, chưa đi** = kho đã tích đi, hãng chưa lấy; chủ shop yêu cầu để thấy kiện còn nằm ở kho.)
- 2 ô **Chưa xử lý** / **Đã xử lý, chưa đóng**: tổng 2 sàn + từng sàn (chấm cam Shopee, đen TikTok). Để bạn kho ở xa vẫn
  biết sắp phải xử lý bao nhiêu đơn.
- `tools/sync_live_orders.py` đọc Sapo **5 phút/lần, 8h sáng–2h đêm** (chốt 22/12/2026, thay cho
  15 phút, 8h–20h, vì chủ shop dùng chủ yếu trong khung giờ đó) (Task Scheduler "Claude - Don tren san", log
  `logs/don-tren-san.log`), ghi đè 1 dòng bảng `warehouse_live_orders` (SQL `sokho-luong-moi/07-don-tren-san.sql`).
- **Trừ đơn đã tích theo MÃ VẬN ĐƠN, không trừ theo con số**, nên kho tích / shipper quét / job chạy cùng lúc không trừ 2 lần.
  Đơn đã tích mà sàn chưa báo lấy hiện riêng "Đã tích, hãng chưa lấy", để kiện bỏ sót không bị giấu.
- Lệch tạm thời đã biết: đơn vừa in + tích giữa 2 lượt quét vẫn nằm ở "Chưa xử lý" tối đa 5 phút (Sapo chưa trả mã vận
  đơn); hãng lấy hàng thì Sapo trễ thêm thường ~10 phút, ngày sale có thể hơn 1,5 giờ.
- Quá 20 phút không có số mới (trong giờ chạy) → chữ đỏ "số liệu cũ, xem trên sàn".

## Đơn huỷ trước khi giao (chủ shop chốt 22/12/2026)
- **Là đơn nào:** khách huỷ mà hãng chưa lấy = Sapo có `cancelled_on`, phiếu giao không có `issued_on`. Huỷ xong Sapo để
  phiếu `status=cancelled` nhưng vẫn giữ mã vận đơn, nên biết được đơn nào đã in phiếu.
- **Kiểm thật 22/12:** 37 đơn huỷ có mã vận đơn trong 10 ngày; tra spx.vn các đơn SPX, không đơn nào có mốc hãng lấy (`F100`). Đơn J&T chưa tra
  được hành trình. 35/37 đơn kho đã tích đi, nhiều đơn khách huỷ trước đó mấy tiếng mà kho vẫn đóng.
- **Sổ Kho:** ô thứ 3 "Huỷ trước khi giao hôm nay" (kèm số đã in phiếu và số hôm qua). Đơn huỷ **đã tích đi mà chưa quét
  Tích đơn hoàn** → khung đỏ "Nhặt lại N kiện" ở mọi tab. Quét Tích đơn đi trúng đơn đã huỷ → còi + báo đỏ ngay.
- **Quét kiện vào Tích đơn hoàn** → tự ghi loại Huỷ và `order_status = "Huỷ trước khi giao"`, khung đỏ tự bỏ kiện đó. Job
  cũng điền trạng thái này cho kiện đã quét từ trước (chỉ điền ô trống, giữ nguyên loại bạn kho đã chọn).
- Đơn huỷ đã in phiếu được giữ 30 ngày trong cảnh báo.

### Màn đỏ "ĐƠN ĐÃ HUỶ" khi quét Tích đơn đi (chủ shop chốt 28/12/2026, thay dòng chữ báo 3 giây ở trên)
- **Vì sao:** từ 12/12 đến 28/12 có 51 kiện huỷ bị tích đi, trong đó 28 kiện khách đã huỷ TRƯỚC lúc kho quét. Báo bằng chữ 3 giây nên bạn kho
  không thấy, kiện vẫn ra khu chờ shipper.
- **Cách chạy:** quét trúng đơn sàn đã huỷ → đơn **VẪN tính tích đi** → màn đỏ khoá quét như đơn trùng, sổ đọc "Đơn huỷ" → nút duy nhất
  **"Tích hoàn về: Huỷ trước giao"** ghi luôn 1 dòng Tích đơn hoàn (`return_type=boom`, `order_status="Huỷ trước khi giao"`). Bạn kho không
  phải sang tab Tích đơn hoàn quét lại; để kiện lại kho, bóc, kiểm, cất kệ.
- **Vì sao không bỏ hẳn mã khỏi tích đi (Claude đề xuất, chủ shop bác):** phải có đủ lượt đi + lượt hoàn thì ô "Huỷ trước giao" và thẻ "Hàng về kho"
  mới trừ đúng kiện đó, tránh tình trạng không biết đã nhập lại kho chưa.
- Đơn tích đi rồi khách mới huỷ, quét lại mã đó ở Tích đơn đi → cũng ra màn "ĐƠN ĐÃ HUỶ" (không phải "ĐƠN TRÙNG"), vẫn ghi 1 dòng sổ đơn trùng.
  Đã tích hoàn rồi thì bấm nút không ghi thêm. Lưu lỗi thì màn đỏ giữ nguyên, báo "CHƯA tích hoàn được".
- Kiện gộp chung mã mà còn đơn khác phải đi → màn "KIỆN GỘP CÓ ĐƠN HUỶ", chỉ nhắc bỏ phần huỷ ra, KHÔNG tích hoàn cả kiện.
- **Không làm** danh sách riêng "đơn huỷ đã chặn" (chủ shop bỏ 28/12/2026).
- Giới hạn: trạng thái huỷ theo job 5 phút/lần (8h–2h đêm). Khách huỷ sau lúc quét thì vẫn dựa vào thẻ "Hàng về kho".

### Định nghĩa lại (chủ shop chốt 22/12/2026, thay cho cách đếm buổi sáng cùng ngày)
Buổi sáng ô "Huỷ trước khi giao hôm nay" đếm MỌI đơn huỷ khi hãng chưa lấy (ra 50 đơn/ngày) → chủ shop bảo sai.
**Huỷ trước giao** chỉ tính khi đủ: đã xác nhận trên sàn (**có mã vận đơn**) + kho **đã tích đi** + khách huỷ + hãng chưa lấy.
- Có mã vận đơn nhưng **chưa tích đi** → chỉ ghi chú là **đơn chưa đóng** (dòng phụ "Huỷ khi chưa đóng", kho bỏ phiếu). Quét hoàn
  đơn này KHÔNG tự ghi `order_status`.
- Chưa có mã vận đơn → không tính, không hiện.
- Khách huỷ trước (đơn đã có mã vận đơn), vài tiếng sau kho vẫn đóng và tích đi → **vẫn tính là huỷ trước giao** (chủ shop chốt 22/12/2026).
- **Mục đích (lời chủ shop 22/12/2026):** nhận biết các kiện đã ra khỏi kho mà shipper không quét nhận được vì đơn trên sàn đã huỷ,
  để tích trở lại kho. Vì vậy điều kiện là "đã tích đi", không phụ thuộc huỷ trước hay sau lúc tích.

### Đơn hoả tốc: mã vận đơn trên Sapo có thể đã cũ (phát hiện 22/12/2026)
Đơn Shopee `261221FCC69704` (hoả tốc): Sapo giữ mã `VN268792074999W` (tạo 15:08 21/12), còn Shopee hiện mã `VN264045131061S`,
"Chờ lấy hàng, lấy ngày 22/12". Shopee đổi mã khi đặt lại tài xế SPX Instant, Sapo không cập nhật theo. Hệ quả: kho quét phiếu
mới thì Sổ Kho không khớp, đơn nằm mãi ở "Đã xử lý, chưa đóng". Gặp đơn hoả tốc treo ở ô này thì tra mã trên Shopee trước.

### Popup đầu ca + ẩn thẻ "đơn trễ hạn" (chủ shop chốt 22/12/2026, thay màn chặn "đơn trễ hạn" 25/11/2026)
- **Lý do:** thẻ đỏ "N đơn trễ hạn" lấy danh sách chốt 20:00 tối hôm trước, chỉ để chốt chỉ số đơn trước 16h. Chủ shop cần nhân viên
  thấy **số đơn gần nhất** (5 phút/lần), nên thẻ đỏ bị ẩn khỏi Sổ Kho. Job 20:00 và chỉ số thưởng 16h vẫn chạy như cũ.
- **Popup "Đơn cần xử lý":** hiện 1 lần mỗi ngày / mỗi máy / mỗi người (nhớ bằng localStorage, không hỏi Supabase nữa). Ghi tổng
  đơn cần xử lý = Chưa xử lý + Đã xử lý chưa đóng, kèm số Đã đóng chưa đi và số kiện Nhặt lại. Bấm "Đã xem" vẫn ghi 1 dòng vào
  `warehouse_late_ack` (so_don = tổng lúc bấm).
- Vì sao 2 số "Đã xử lý, chưa đóng" (ô trên) và "Đã in phiếu, chưa đóng" (thẻ đỏ cũ) từng lệch: ô trên đếm cả đơn chưa tới hạn,
  hoả tốc, đơn ghi Hết hàng, đơn dời hạn ngày nghỉ; thẻ đỏ giữ đơn khách huỷ sau 20:00 tới lượt chốt sau. Cùng một loại đơn
  (có mã vận đơn, kho chưa tích đi). Sapo KHÔNG ghi việc in phiếu (soát 1.140 phiếu giao, `print_jobs` đều rỗng) nên chưa tách được
  "đã in" với "chưa in".

### Trạng thái thật của kiện tích hoàn: tra 1 lượt lúc 20:00 (chủ shop chốt 23/12/2026)
- **Vì sao:** lúc quét "Tích đơn hoàn" bạn kho chỉ chọn Hoàn trả / Huỷ-bom, không biết kiện đó trên sàn là gì; có lúc quét nhầm
  đơn đang chờ đi hoặc đơn không thuộc diện hoàn / huỷ / trả. Chủ shop cân 2 cách và chọn: **ban ngày cứ quét như cũ, không tra
  lúc quét** (Supabase tháng 12 đã vượt 5 GB egress, tra từng lượt quét kiểu ô tìm đầu trang tải ~127 KB/lượt), **20:00 PC tra hết**.
- **Job:** `tools/sync_return_status.py --ghi-so`, chạy trong task Windows "Claude - Don chua lay" (`scripts/run-don-chua-lay.ps1`),
  sau job chốt 16h. Không tốn token. Ghi vào cột `order_status` của `warehouse_return_checks`, không đụng `return_type`.
- **Nguồn tra:** bảng phiếu trả `platform_returns_feed` trước (khớp mã hoàn hoặc mã chiều đi), không có thì hỏi thẳng Sapo
  `/admin/orders.json?query=<mã>` (không bị giới hạn 10 ngày), rồi tới việc "Gửi đơn bù".
- **Nhãn:** Giao không thành công · Khách trả hàng · Huỷ trước khi giao · Huỷ khi đang giao · Đơn gửi bù quay về. Nhãn bất thường
  bắt đầu bằng "⚠": Đang chờ đi · Đã tích đi, chờ hãng lấy · Đang giao, sàn chưa báo hoàn · Đã giao thành công · Huỷ khi chưa rời kho ·
  Hoàn tiền, khách không phải trả hàng · Không tìm thấy đơn · Không thấy trên Sapo, kho có tích đi.
- Mỗi tối tra lại cả kiện 7 ngày gần đây còn trống hoặc đang "⚠" (sàn báo hoàn chậm, hôm sau tự hết ⚠).
- **Trên Sổ Kho:** mục 4. Danh sách → Tích đơn hoàn, cột "Sàn · trạng thái đơn"; gõ "⚠" vào ô tìm để lọc kiện cần xem.
- Chạy thử 20/12 (160 kiện): 81 giao không thành công, 66 khách trả, 12 huỷ trước khi giao, 1 không tìm thấy. Đã ghi cho 166 dòng.
- Giới hạn trạng thái sàn 10 ngày của ô tìm / tab Đơn tồn GIỮ NGUYÊN (chủ shop chốt 23/12/2026; tăng 15 ngày làm mọi máy tải nặng thêm).
- **Chủ shop chốt KHÔNG làm (24/12/2026), đừng đề xuất lại:** chặn đỏ ngay lúc quét nhầm đơn đang chờ đi vào tích hoàn; đánh dấu
  "Nghi rơi phiếu"; đổi tên ô "Đã xử lý, chưa đóng" thành "Đã in phiếu, chưa đóng"; gửi Telegram danh sách kiện ⚠ (xem trên Sổ Kho là đủ).

### Trạng thái in phiếu đọc được trên 2 sàn (dò thử 23/12/2026, CHƯA đưa vào Sổ Kho)
Chủ shop hỏi vì "Đã xử lý" (có mã vận đơn) chưa chắc là đã in phiếu. Sapo không ghi việc in, nhưng 2 sàn có:
- **TikTok:** Quản lý đơn hàng → tab "Cần gửi" → bộ lọc **"Trạng thái nhãn"**: Chưa in / Đã in / In không thành công.
  Trên URL là `label_status[]=2` (Chưa in), `label_status[]=3` (Đã in); `order_status[]=1` = Đang chờ vận chuyển,
  `order_status[]=2` = Đang chờ lấy hàng. Dòng "Tìm thấy N đơn hàng" cho số đếm.
- **Shopee:** Giao Hàng Loạt → tab **"Tạo phiếu"** (`/portal/sale/mass/ship?mass_shipment_tab=301`): có bộ lọc "Trạng thái in",
  mỗi đơn có 3 chấm Phiếu gửi hàng / Phiếu đóng gói / Phiếu xuất hàng; chấm đã in mang class `done`.
- **Kết quả lúc dò (rạng sáng 23/12):** TikTok 4/4 đơn chờ lấy hàng đều "Đã in", Shopee 12/12 đơn đã xử lý đều có chấm Phiếu gửi hàng.
  Tức không có đơn nào "đã xử lý mà chưa in" để so, nên **chưa biết** cờ này bật lúc kho in thật hay bật ngay khi Sapo
  lấy file phiếu về (lúc bấm xử lý). Phải thử: xử lý 1 đơn trên Sapo mà chưa in, rồi xem cờ trên sàn.
- **Thử thật trên Shopee 23/12/2026 (rạng sáng):** chủ shop xử lý đơn `261222J9WM8B9N` trên Sapo mà CHƯA in phiếu ->
  Shopee hiện đơn ở tab "Tạo phiếu" với chấm Phiếu gửi hàng CHƯA có `done`, trong khi 12 đơn còn lại đều `done`.
  Kết luận: trên Shopee cờ này chỉ bật khi in thật, **tách được "đã xử lý, chưa in"**. Sau khi chủ shop in phiếu, xem lại
  (khoảng 10 tiếng sau) chấm của đơn này đã `done` -> đúng cả 2 chiều. Chưa đo sàn cập nhật nhanh cỡ nào, chưa thử trên TikTok.
- **Thử thật trên TikTok trưa 23/12/2026:** chủ shop xử lý đơn `587963654538953856` trên Sapo mà CHƯA in -> TikTok xếp đơn vào
  "Đang chờ lấy hàng + Chưa in" (1 đơn, đúng đơn này); 5 đơn chờ lấy hàng khác nằm ở "Đã in". Kết luận: TikTok cũng
  **tách được "đã xử lý, chưa in"**. Chưa kiểm chiều in xong thì đổi sang "Đã in" trên TikTok.
- **API Sapo KHÔNG cho biết in hay chưa (kiểm lại 23/12/2026, chủ shop hỏi):** tra 3 đơn `261222J9WM8B9N` (Shopee, đã in),
  `587963616876332667` (TikTok, sàn báo Đã in), `587963654538953856` (TikTok, sàn báo Chưa in): cả 3 đều `print_count = 0`,
  `packed_status = packing`, `shipping_label_slip_url` rỗng, không trường nào khác nhau. Muốn biết in hay chưa phải đọc trên sàn.
- **Tình trạng:** chủ shop bảo LƯU LẠI để dùng sau (23/12/2026), chưa làm ô "Đã xử lý, chưa in phiếu" trên Sổ Kho.
- Vướng: trang Shopee đang hiện hộp "Điều khoản - Điều kiện" đòi tích đồng ý (chủ shop phải tự bấm, Claude không bấm);
  đọc sau hộp vẫn được. Đọc 2 sàn cần Chrome đang đăng nhập, không gọi được bằng API như Sapo.

## Thẻ "Hàng về kho" (chủ shop chốt 22/12/2026, thay cho khung đỏ "Nhặt lại" + thẻ "Hoàn về chưa nhận")

**Vì sao gộp:** hai khung cũ cùng nói một việc (kiện phải quay về kho mà chưa quét "Tích đơn hoàn") nhưng nằm
2 chỗ, và thẻ cũ chỉ hiện kiện đã quá 3 ngày nên chủ shop không thấy được "hôm nay sàn báo kiện nào về" để
đối chiếu kịp. Chủ shop yêu cầu: 1 thẻ, gọn, chia 2 cột TikTok | Shopee.

**Trong mỗi cột (theo thứ tự):**
1. 🔴 **Quá 3 ngày, check ngay** — sàn báo về (hoặc đơn huỷ) từ 3 đến 7 ngày mà chưa quét. Có nút "Đã xử lý"
   (bắt buộc ghi lý do) cho kiện không thể về nữa: mất hàng, đã khiếu nại sàn, sàn báo sai.
2. **Sàn báo về hôm nay** — có GIỜ sàn báo; kiện kho đã quét thì hiện mờ kèm giờ quét.
3. **Các ngày trước, chưa về** — trễ 1–2 ngày, chỉ ghi ngày.
4. Kiện trễ hơn 7 ngày gập sau nút "Xem thêm" (giữ mốc 7 ngày chốt 18/11/2026).

Nhãn từng dòng: *Trả hàng*, *Bom*, *Huỷ trước giao* (đơn huỷ kho đã tích đi — chỉ ghi NGÀY huỷ, không ghi giờ).
Quét kiện vào "Tích đơn hoàn" là dòng tự mất. Số kiện "quá 3 ngày" hiện trên tiêu đề thẻ và trong popup đầu ca.

**Dữ liệu:** bảng `platform_returns_feed` (thêm cột `returned_at` = giờ sàn báo về, giờ VN) + danh sách đơn huỷ
trong `warehouse_live_orders.huy`. `scripts/sync_returns_feed.py --nhanh` chạy kèm task "Claude - Don tren san"
(5 phút/lần, 8h–2h đêm), chỉ hỏi Sapo các phiếu vừa đổi trong 24h; bản đầy đủ + đối chiếu vẫn chạy 1 tiếng/lần.
Sửa kèm: trước đây ngày về bị cắt theo giờ UTC nên phiếu về lúc 0h–7h sáng ghi lùi 1 ngày, nay tính theo giờ VN.

## Ba điều chỉnh tối 22/12/2026 (chủ shop chốt)

1. **Đơn huỷ đã tích hoàn thì loại khỏi ô "Huỷ trước giao hôm nay".** Ví dụ thật: `862986861956` kho tích đi rồi
   tích hoàn từ 20/12, đến 22/12 sàn mới báo huỷ -> ô vẫn đếm 1 dù kiện đã nằm trong kho. Nay ô chỉ đếm kiện còn
   phải đi nhặt lại; số đã về ghi ở dòng phụ "Đã về kho: N".
2. **Đơn hoả tốc khớp bằng MÃ ĐƠN HÀNG.** Phiếu hoả tốc quét ra mã đơn hàng (vd `261222J5BYKW7K`), không ra mã
   vận đơn, nên trước đây đơn hoả tốc tích đi rồi vẫn nằm ở "Đã xử lý, chưa đóng". Nay đơn hoả tốc (Sapo
   `shipment_category = express`) so "Tích đơn đi" / "Tích đơn hoàn" bằng mã đơn hàng; **đơn thường vẫn chỉ khớp
   bằng mã vận đơn** (chủ shop chốt không khớp cả 2 cho đơn thường: quét nhầm mã đơn trên phiếu thường phải lộ ra
   khi đối chiếu, không được giấu). Áp dụng cả ở web Sổ Kho lẫn `tools/sync_live_orders.py`.
3. **Đơn gửi bù ("Việc cần làm") có hạn và cộng vào dòng SHOPEE của tỉ lệ 16h** vì gửi bằng SPX, kể cả khi khách
   gốc mua TikTok; không tách dòng riêng (thay cho cách cũ chia theo sàn của đơn gốc). Lên sổ trước 16:00 thì hạn
   trong ngày, từ 16:00 thì hạn hôm sau; căn cứ là mã SPX đã có trong "Tích đơn đi", không phải nút "Đã xong".
   Sổ Kho hiện nhãn "Hạn hôm nay / Trễ N ngày, chưa tích đi / Đã tích đi" ngay trên dòng việc.
   Điểm trễ đơn gửi bù (2 điểm mỗi tối) vào tỉ lệ 16h **từ tối 23/12/2026** (chủ shop chốt 23/12/2026, thay mốc
   1/1/2027), gồm cả đơn bù lên sổ trước đó còn treo; không cộng bù điểm cho các tối trước 23/12.
   Điểm trễ do job 20:00 `tools/sync_cutoff_daily.py` tính, **bắt đầu từ 1/1/2027** theo quy chế lương 2027
   (xem [reference_luong_nhan_vien_kho.md](reference_luong_nhan_vien_kho.md)).

## Khu "Xử lý đơn tồn": cây quyết định (chủ shop nêu 22/12/2026; phần ghi "ĐỀ XUẤT" chưa chốt)

**Mục đích (lời chủ shop):** hỗ trợ các bạn kho biết đơn nào cần xử lý và xử lý thế nào. **Trạng thái trên sàn là
gốc, rồi mới đến Sổ Kho.** Cách làm: bạn kho cầm máy quét, quét hết phiếu / kiện còn tồn trong kho; mỗi lần quét màn
hình hiện (1) trạng thái trên sàn, (2) trạng thái trong Sổ Kho, (3) việc phải làm. Quét xong thì hệ thống tự tìm các
đơn sàn còn mà chưa quét thấy.

Trạng thái: khu này **chưa xây** (22/12/2026). 5 trường hợp chủ shop nêu đánh dấu **[CHỐT]**; phần em bổ sung đánh
dấu **[ĐỀ XUẤT]**, chờ chủ shop chốt rồi mới coi là quy tắc.

### Cây 1: lúc quét (đi từ vật đang cầm trên tay lên sàn)

```
QUÉT MÃ
├─ A. SÀN: CÒN PHẢI ĐI (chờ lấy hàng)
│   ├─ Sổ Kho CHƯA tích đi
│   │   ├─ chưa ghi lý do ............ ĐÓNG NGAY, tích đi, giao shipper            [CHỐT]
│   │   └─ đã ghi "Hết hàng" ......... kho có hàng lại thì đóng; chưa có thì giữ   [ĐỀ XUẤT]
│   │                                  phiếu ở khay chờ hàng, quá 3 ngày báo quản lý
│   └─ Sổ Kho ĐÃ tích đi ............. ĐƠN TRÙNG                                   [CHỐT]
│       ├─ trên tay là PHIẾU RỜI ..... phiếu in trùng, xé bỏ                       [ĐỀ XUẤT]
│       └─ trên tay là KIỆN ĐÃ ĐÓNG .. kiện sót, giao shipper, KHÔNG tích lại      [ĐỀ XUẤT]
├─ B. SÀN: ĐÃ HUỶ
│   ├─ Sổ Kho CHƯA tích đi ........... BỎ PHIẾU (đã đóng rồi thì bóc, cất kệ)      [CHỐT]
│   └─ Sổ Kho ĐÃ tích đi ............. bóc, kiểm, cất kệ, quét "Tích đơn hoàn"     [ĐỀ XUẤT, theo quy tắc huỷ trước giao 22/12]
├─ C. SÀN: ĐÃ ĐI (hãng đã lấy / đang giao / đã giao) mà vật còn ở kho              [ĐỀ XUẤT]
│   ├─ PHIẾU RỜI ..................... phiếu in trùng, xé bỏ
│   └─ KIỆN ĐÃ ĐÓNG .................. nghi đóng 2 kiện cho 1 đơn: để riêng, quản lý xác nhận rồi mới bóc cất kệ
├─ D. SÀN: HÀNG VỀ (trả hàng / giao không thành công) ... quét ở "Tích đơn hoàn"   [ĐỀ XUẤT]
├─ E. KHÔNG THẤY TRÊN SÀN                                                          [ĐỀ XUẤT]
│   ├─ có trong "Việc cần làm" (đơn gửi bù SPX) ... đóng, tích đi, giao
│   ├─ phiếu hoả tốc ................. quét mã ĐƠN HÀNG; vẫn không ra thì tra trên Shopee (mã vận đơn hay bị đổi)
│   └─ còn lại ....................... để riêng, chụp ảnh báo quản lý
└─ F. MÃ NÀY ĐÃ QUÉT TRONG LƯỢT ..... 2 phiếu cho 1 đơn, xé 1 phiếu                [ĐỀ XUẤT]
```

### Cây 2: lúc chốt lượt (đi từ sàn xuống kho, các đơn sàn còn mà chưa quét thấy)

```
ĐƠN SÀN CÒN, CHƯA QUÉT THẤY
├─ Sổ Kho CHƯA tích đi ............... MẤT PHIẾU: in lại 1 phiếu, đóng;            [CHỐT]
│                                      thấy phiếu cũ thì xé, tránh gửi 2 lần
├─ Sổ Kho ĐÃ tích đi ................. ĐƠN TỒN NGOÀI KHO: tìm khu chờ shipper,     [CHỐT]
│                                      không có thì hỏi shipper đơn vướng gì
│                                      (phiếu nhàu / thiếu QR)
└─ SÀN HUỶ + đã tích đi + chưa tích hoàn + không quét thấy
                                       kiện huỷ còn nằm ngoài, đi nhặt lại         [ĐÃ CÓ: thẻ "Hàng về kho"]
```

### Các điểm em thấy còn thiếu so với 5 trường hợp chủ shop nêu (ĐỀ XUẤT, chờ chốt)
1. **Vật trên tay là phiếu rời hay kiện đã đóng.** Máy quét không phân biệt được, mà việc phải làm khác hẳn nhau khi
   Sổ Kho đã tích đi (phiếu rời = xé, kiện = giao shipper). ~~Chỉ cần hỏi 2 nút ở đúng nhánh này.~~ **Chủ shop chốt tối 22/12/2026: KHÔNG hỏi nút, chỉ hiện thêm câu hành động
   hướng dẫn bạn kho.** Lý do (lời chủ shop): hành động cần làm là mục đích quan trọng nhất của khu này, và phải dựa
   theo sàn làm gốc.
2. **Sàn báo đã đi mà kho vẫn còn phiếu / kiện** (nhánh C). Danh sách hiện tại trong `warehouse_live_orders` chỉ có đơn
   chưa lấy + đơn huỷ, nên mã đã đi và mã lạ đang lẫn vào nhau. Muốn tách phải cho job ghi thêm danh sách đơn hãng đã lấy.
3. **Đơn "Hết hàng"**: sàn còn + chưa tích không phải lúc nào cũng "đóng ngay".
4. **Đơn không có trên sàn**: gửi bù SPX, đơn KOC tạo tay trên Sapo, hoả tốc đổi mã, đơn quá 10 ngày.
5. **Quét trùng trong cùng lượt** = có 2 phiếu cho 1 đơn.
6. **Chốt danh sách lúc bắt đầu lượt.** Đơn mới xử lý trong lúc đang quét không được tính là "mất phiếu". Sapo không ghi
   việc in phiếu, nên "mất phiếu" thật ra là "có mã vận đơn mà kho không có phiếu" (mất, hoặc chưa in bao giờ); việc
   phải làm giống nhau: in, đóng.
7. **Số liệu sàn đi qua Sapo nên trễ** (5 phút; hãng lấy hàng trễ 10 phút tới 1,5 giờ). Đơn vừa tích đi và shipper vừa
   lấy sẽ bị báo nhầm "tồn ngoài kho". Nên làm lượt quét đầu ca, trước khi shipper tới và trước khi in đơn mới.

### Bảng trường hợp + hành động (bản 2, tối 22/12/2026, ĐỀ XUẤT chờ chủ shop xem; số 1, 4, 5, 6 chủ shop đã nêu)

Đọc theo thứ tự: **sàn** (gốc) → **Sổ Kho** → **kho có vật đó không** (quét thấy / không quét thấy) → hành động.
Mỗi thẻ chỉ hiện 1 câu hành động, không hỏi thêm nút (chủ shop chốt tối 22/12/2026).

| # | Sàn (gốc) | Sổ Kho | Ở kho | Nghĩa là | Hành động hiện cho bạn kho |
|---|---|---|---|---|---|
| 1 | Còn phải đi | Chưa tích đi | Quét thấy | Phiếu chưa đóng | Đóng ngay, tích đi, giao shipper |
| 2 | Còn phải đi | Chưa tích, đã ghi "Hết hàng" | Quét thấy | Phiếu chờ hàng | Kiểm kệ: có hàng thì đóng, tích đi. Chưa có thì giữ phiếu ở khay chờ hàng; quá 3 ngày báo quản lý |
| 3 | Còn phải đi | Đã tích đi | Quét thấy | Đã đóng mà chưa đi | Tìm kiện của mã này. Có kiện: đưa ra khu chờ shipper, giao lượt gần nhất, KHÔNG tích lại; phiếu rời thừa thì xé. Chỉ có phiếu, không có kiện: KHÔNG tự đóng lại (sợ gửi 2 lần), giữ phiếu, báo quản lý |
| 4 | Còn phải đi | Chưa tích đi | Không thấy | Mất phiếu (hoặc chưa in) | In lại 1 phiếu, đóng, tích đi. Sau này thấy phiếu cũ thì xé |
| 5 | Còn phải đi | Đã tích đi | Không thấy | Kiện tồn ngoài kho | Tìm khu chờ shipper. Không có thì hỏi shipper đơn vướng gì (phiếu nhàu, thiếu QR). Shipper không cầm thì báo quản lý |
| 6 | Đã huỷ | Chưa tích đi | Quét thấy | Đơn huỷ khi chưa đi | Bỏ phiếu. Đã lỡ đóng thì bóc, cất hàng lên kệ |
| 7 | Đã huỷ | Đã tích đi | Quét thấy | Kiện huỷ còn trong kho | Bóc, kiểm, cất kệ, quét "Tích đơn hoàn" |
| 8 | Đã huỷ | Đã tích đi, chưa tích hoàn | Không thấy | Kiện huỷ nằm ngoài kho | Không thuộc tab Đơn tồn (chốt 23/12/2026): thẻ "Hàng về kho" / "Nhặt lại N kiện" đã báo, về thì quét "Tích đơn hoàn" |
| 9 | Đã huỷ | Chưa tích đi | Không thấy | Không còn gì ở kho | Không phải làm gì |
| 10 | Hãng đã lấy / đang giao / đã giao | Đã tích đi | Quét thấy | Vật thừa của đơn đã đi | Phiếu rời: xé. Kiện đã đóng: nghi đóng 2 kiện cho 1 đơn, để riêng, quản lý xác nhận rồi mới bóc cất kệ |
| 11 | Hãng đã lấy / đang giao / đã giao | Chưa tích đi | Quét thấy | Đơn đã đi mà kho quên tích, còn thừa phiếu / kiện | Như số 10, và báo quản lý vì đơn đi mà không tích |
| 12 | Hàng về (trả hàng, giao không thành công) | Bất kỳ | Quét thấy | Kiện hoàn | Quét ở "Tích đơn hoàn", bóc kiểm |
| 13 | Không thấy trên sàn | Có trong "Việc cần làm" (gửi bù) | Quét thấy | Đơn gửi bù SPX | Chưa tích đi thì đóng, tích đi, giao. Đã tích thì giao shipper SPX |
| 14 | Không thấy trên sàn | Phiếu hoả tốc | Quét thấy | Sàn đã đổi mã vận đơn | Quét mã ĐƠN HÀNG trên phiếu. Vẫn không ra thì tra trên Shopee |
| 15 | Không thấy trên sàn | Không có gì | Quét thấy | Mã lạ | Để riêng, chụp ảnh báo quản lý |
| 16 | Bất kỳ | Bất kỳ | Quét lần 2 trong lượt | 2 phiếu cho 1 đơn | Xé 1 phiếu, giữ 1 |

Không nằm trong khu này: đơn sàn **chưa chuẩn bị hàng** (chưa có mã vận đơn) là đơn mới, in sau cùng; đơn sàn đã đi +
kho đã tích đi + không còn gì ở kho là đơn bình thường, không hiện.

### Kết quả gom theo 5 NHÓM VIỆC (chủ shop chốt cách gom tối 22/12/2026; nội dung từng nhóm là ĐỀ XUẤT chờ xem)

Lời chủ shop: kết quả phải cho biết "thiếu đơn nào, trùng đơn nào, thừa đơn nào, đóng đơn nào, tìm đơn nào". Vì vậy khu
"Xử lý đơn tồn" **không liệt kê theo tổ hợp trạng thái** mà xếp mỗi đơn vào 1 nhóm việc; vẫn lấy sàn làm gốc để xếp.
Số trong ngoặc là số dòng ở bảng 16 trường hợp phía trên.

| Nhóm | Đơn nào rơi vào (sàn → Sổ Kho → kho) | Hành động |
|---|---|---|
| **ĐÓNG** | Sàn còn phải đi, chưa tích đi, kho có phiếu (1). Đơn gửi bù chưa tích đi (13). Đơn "Hết hàng" mà kệ đã có hàng lại (2) | Đóng ngay, tích đi, giao shipper. Hết hàng mà chưa có hàng: giữ phiếu ở khay chờ, quá 3 ngày báo quản lý |
| **THIẾU** | Sàn còn phải đi, chưa tích đi, kho KHÔNG có phiếu (4) | In lại 1 phiếu, đóng, tích đi. Sau này thấy phiếu cũ thì xé |
| **TÌM** | Sàn còn phải đi, đã tích đi, kho KHÔNG có kiện (5). (Trước 23/12/2026 có cả kiện huỷ đã tích đi chưa về (8), nay bỏ: phần đó thẻ "Hàng về kho" lo) | Tìm khu chờ shipper, hỏi shipper đơn vướng gì. Shipper không cầm thì báo quản lý |
| **TRÙNG** | Sàn còn phải đi, đã tích đi, mà vẫn quét thấy ở kho (3). Cùng 1 mã quét 2 lần trong lượt (16) | Tìm kiện của mã này: có kiện thì giao shipper lượt gần nhất, KHÔNG tích lại, phiếu rời thừa thì xé. Chỉ có phiếu, không có kiện: không tự đóng lại, báo quản lý |
| **THỪA** | Vật còn ở kho mà sàn không cần đi nữa: sàn đã huỷ (6, 7); sàn báo đã đi (10, 11); mã không có trên sàn (14, 15) | Huỷ: bỏ phiếu, đã đóng thì bóc cất kệ, đã tích đi thì quét thêm "Tích đơn hoàn". Sàn đã đi: phiếu thì xé, kiện thì để riêng cho quản lý xác nhận. Mã lạ: để riêng, chụp ảnh báo quản lý |

**Hàng về KHÔNG thuộc nhóm THỪA (chủ shop sửa tối 22/12/2026, thay cho bản đề xuất có dòng 12 trong THỪA).** Khu này chỉ
lo đơn ĐI còn tồn; hàng về (trả hàng, giao không thành công) đã có "Tích đơn hoàn" + thẻ "Hàng về kho" lo riêng. Lỡ quét
kiện hoàn ở khu này thì chỉ nhắc "kiện hoàn, quét ở Tích đơn hoàn", không xếp vào nhóm nào, không đếm vào kết quả.

**Trạng thái sàn phải ghi ĐÚNG TÊN TRÊN SÀN (chủ shop chốt 23/12/2026).** Khu "Xử lý đơn tồn" và mọi sơ đồ / tài liệu
cho bạn kho không dùng chữ tự đặt như "còn phải đi", mà ghi đúng tên bạn kho thấy trên sàn, kèm tên sàn:
- Còn phải đi = Shopee **"Đã xử lý"** (tab Chờ lấy hàng) / TikTok **"Đang chờ lấy hàng"** (tab Cần gửi). Tên đã đối chiếu
  trên Seller Center 07/10/2026, xem
  [reference_platform_order_status_definitions.md](../skills/daily-warehouse-report/references/reference_platform_order_status_definitions.md).
- Đã huỷ = Shopee "Đã hủy" / TikTok "Đã hủy". Báo đã đi = Shopee "Đang giao" (có chỗ ghi "Đang vận chuyển") / TikTok
  "Đang trung chuyển" (sửa 23/12/2026: chủ shop nói "Đang vận chuyển" là chữ bên Shopee, TikTok ghi khác).
  Hai dòng này **chủ shop xác nhận tên đúng (23/12/2026)**; em chưa tự mở Seller Center đối chiếu.

## Quét kiện vào "Tích đơn hoàn": kiện này là đơn loại gì (23/12/2026)

**Mục đích (lời chủ shop):** kiện đã tích đi, khi quét vào hoàn thì phải hiện trạng thái trên sàn + Sổ Kho để biết là loại đơn nào.

**[CHỐT 23/12/2026]**
- Khách huỷ hay sàn tự huỷ vì shop giao trễ đều là **"Huỷ trước giao"**, không tách loại "Huỷ quá hạn".
- Bản cho nhân viên kho phải **ít trường hợp, gọn phần hành động**; bản chi tiết chỉ để chủ shop và Claude hiểu với nhau.

**Tên đọc được trên Seller Center 23/12/2026 (Claude tự mở xem)**

| Nghĩa | Shopee | TikTok |
|---|---|---|
| Hãng đã lấy, đang giao | tab Đang giao, "Đã giao cho ĐVVC" | tab Đã gửi, "Đang trung chuyển" |
| Giao xong | tab Đã giao | tab Đã hoàn tất, "Đã hoàn thành" |
| Huỷ | tab Đơn Hủy | tab Đã hủy, "Đã hủy" |
| Bom | tab Đơn Giao hàng không thành công | tab Giao không thành công |
| Khách trả | tab Đơn Trả hàng Hoàn tiền | Quản lý trả hàng, "Trả hàng và hoàn tiền" |

**Bẫy:** TikTok ghi đơn bom là "Đang trung chuyển" lúc đang về, có đơn về xong lại ghi **"Đã hủy"**, trùng chữ với đơn huỷ trước giao.
Không phân loại chỉ bằng chữ "Đã hủy"; phải xem hãng đã lấy chưa (Sapo `issued_on`) hoặc có phiếu trả `delivery_failed`.

**Không có nhánh "Huỷ đang giao" (chủ shop chốt 23/12/2026):** đơn huỷ lúc đang giao thuộc trả hàng. 30 ngày Sapo cũng không có đơn nào
mang mốc huỷ sau khi hãng đã lấy.

**Đo 433 kiện quét hoàn trong 30 ngày** (đã tra tay 5 kiện Sapo không phân loại được): 189 trả hàng, 186 bom, 56 huỷ trước giao, 1 nghi đơn
trùng, 1 nghi kiện của shop khác. Có 10 kiện bom / trả hàng không thấy lượt tích đi. Bom về bằng đúng mã vận đơn lúc đi; trả hàng về bằng mã KHÁC, phải tra
theo `return_tracking`.
- `861197017672` = bom TikTok, đơn `582111435547248562` từ 14/01/2026, giao thất bại 18/01, tới 01/12 kho mới quét hoàn. Bom có thể về rất muộn,
  chỉ tra đơn 60 ngày gần đây là sót.
- `SPXVN06867739857C` = huỷ trước giao, đơn Shopee `261212MKWQ68UM`. **Sapo có đơn nhưng KHÔNG lưu mã vận đơn** (khách huỷ ngay sau khi shop bấm
  Chuẩn bị hàng) nên tra Sapo theo mã vận đơn không ra; phải tìm trên Shopee → Tất cả → Mã vận đơn.
- `261203V99VF82Q` = bom Shopee hoả tốc (Shopee ghi "Giao hàng không thành công"), Sapo không có phiếu trả.
- `862852095824` = nghi đơn trùng: tích đi 02/12, hãng lấy 04/12 và giao xong, vậy mà 05/12 kho vẫn quét hoàn một kiện cùng mã.
- `SPXVN06441945152C` = nhiều khả năng **kiện của shop khác, kho tích nhầm vào hoàn** (chủ shop nhận định 23/12/2026, chưa có bằng chứng chắc
  chắn). Không có trên Shopee, Sapo (đơn từ 01/08 + phiếu trả), gửi bù, tài khoản SPX của shop; SPX ghi đã giao 09/12, kho quét 20/12.
  Mã không ra đơn ở đâu cả thì nghĩ tới trường hợp này: để riêng, báo quản lý, không lên kệ.

**Sàn báo đang giao / đã giao, không có yêu cầu trả, mà kiện ở kho** (chủ shop 23/12/2026: đây là ĐƠN TRÙNG). Claude rà thêm, **[ĐỀ XUẤT]**:
- Sàn **đã giao** → đơn trùng (in 2 phiếu, đóng 2 kiện).
- Sàn **đang giao** → đơn trùng, hoặc **bom đang về mà sàn chưa kịp báo**: 12/432 kiện được kho quét hoàn trước khi sàn báo đã về (sớm 1 đến 48
  tiếng), TikTok vẫn ghi "Đang trung chuyển" suốt lúc bom đang về. Phân biệt: shipper vừa trả = bom; kiện nằm sẵn trong kho = trùng.
- Hiếm, chưa gặp ca nào trong số liệu: hãng đã quét lấy nhưng bỏ quên kiện; khách tự gửi trả bằng túi cũ còn dán mã cũ.

**[ĐỀ XUẤT, chờ chủ shop xem]** Bản nhân viên gom còn 4 việc: LÊN KỆ (huỷ trước giao, bom) / BÓC KIỂM (trả hàng) / TRẢ LẠI KHU CHỜ
SHIPPER (hãng chưa lấy, không tích hoàn) / ĐỂ RIÊNG, BÁO QUẢN LÝ (mọi trường hợp còn lại).

## Tab "Đơn tồn" trong Sổ Kho: ĐÃ XÂY (chủ shop bảo làm 23/12/2026, chốt cây 10 tình huống)

Thay cho dòng "khu này chưa xây" ở trên. Code: `sokho-luong-moi/don-ton.js` (hàm `xep` = luật lúc quét, `vang` = đơn không quét thấy lúc
chốt, `xong` = việc tự xong). SQL: `sokho-luong-moi/09-don-ton.sql`. Sửa luật thì sửa cả file này lẫn `quy-trinh-kho.html`.

- **Màn hình gọn lại (chủ shop chốt 28/12/2026, thay cho bản 23/12 hiện 5 ô số + liệt kê mọi mã):**
  - Đang quét: chỉ nổi đơn **phải xử lý**. Đơn huỷ → thẻ đỏ "ĐƠN HUỶ, KHÔNG GIAO" kèm câu bỏ phiếu; đơn trùng, đơn thừa cũng vậy.
    Đơn Đóng bình thường chỉ hiện 1 dòng xanh + cộng số đếm.
  - Chốt xong: **1 danh sách việc phải làm**. Đóng chỉ hiện **số lượng**; Huỷ, Trùng, Thiếu, Tìm, Thừa hiện **từng mã vận đơn** (kèm mã
    đơn hàng, ai tích đi lúc nào) để bạn kho đi tìm. Việc xong gập vào nút "Xem N việc đã xong".
  - Lý do (lời chủ shop): bạn kho chỉ cần thấy đơn phải xử lý; đơn đóng không cần chi tiết. Muốn biết mã nào chưa tích đi thì bấm ô "Đã xử lý,
    chưa đóng" đầu trang.
  - **Huỷ tách thành nhóm riêng** khỏi Thừa (thành 6 nhóm). Thừa chỉ còn: hãng đã lấy mà vật còn ở kho, và mã lạ.
  - Claude thêm để ẩn đơn Đóng mà không sót việc: (1) đơn ghi Hết hàng và kiện gộp có đơn huỷ vẫn hiện từng mã, mục "Kiểm trước khi đóng";
    (2) quét 2 lần cùng 1 mã Đóng → thêm 1 dòng ở Trùng "xé 1 phiếu"; (3) quét xong khách mới huỷ → đơn tự chuyển từ Đóng / Trùng sang Huỷ.
- **Chỉ hướng dẫn, không tự tích** đi / hoàn, để quét nhầm không làm sai sổ.
- Danh sách đơn lấy **mốc lúc bấm Bắt đầu lượt**: **chỉ** đơn sàn đã chuẩn bị hàng mà hãng chưa lấy (Shopee "Đã xử lý", TikTok "Đang chờ
  lấy hàng"). Đơn xử lý sau đó không bị tính là Thiếu.
  - **Chốt 23/12/2026, thay cho bản 22/12** (bản cũ cộng thêm kiện huỷ đã tích đi mà chưa quét hoàn): trưa 23/12 lượt hiện 21 mã thì 14 mã
    là kiện huỷ cũ từ 13 đến 21/12, chỉ 7 mã là đơn thật đang chờ lấy. Chủ shop: "a chỉ cần 7 đơn chờ lấy hàng thôi, còn đơn huỷ trước giao
    thì để sang bên hàng hoàn và hàng về kho". Kiện huỷ vẫn do thẻ "Hàng về kho" / "Nhặt lại N kiện" + tab Tích đơn hoàn lo; trong lượt mà
    quét trúng kiện huỷ thì xếp nhóm Huỷ (trước 28/12/2026: Thừa) (bóc, cất kệ, quét hoàn).
- **Nhóm giữ theo lúc quét:** quét ra Đóng, tích đi xong thì ghi "đã xong", không nhảy sang Trùng. Việc tự xong khi: đã tích đi (Đóng, Thiếu),
  hãng đã lấy (Tìm, Trùng), đã quét Tích đơn hoàn (kiện huỷ). Còn lại bạn kho bấm "Đã xử lý".
- **Đơn gộp:** 2 đơn TikTok có thể chung 1 mã vận đơn (thật: `862957437096`), nên số mã trong lượt có thể ít hơn số đơn ở đầu trang.
- Đơn hãng đã lấy: job 5 phút ghi thêm cột `da_di` (10 ngày). Chưa chạy SQL thì kiện "Đang giao" hiện thành "Không thấy trên sàn, để riêng
  báo quản lý" và lượt chỉ lưu trên máy đang quét.
- **Đã bỏ dòng "đơn ghi chưa đóng được quá 7 ngày" ở tab Tích đơn đi (chủ shop chốt 23/12/2026), tab Đơn tồn thay cho nó.** Lý do: dòng đó chỉ
  nhìn Sổ Kho, tra thật 6 đơn nó báo thì 5 đơn sàn đã huỷ, 1 đơn đã giao; lại tải mã đơn đi 60 ngày mỗi 6 giây làm Supabase vượt gói. Đừng dựng lại.
- Đơn đặt quá 10 ngày không có trong dữ liệu, sẽ hiện "Không thấy trên sàn": tra tay trên sàn.
