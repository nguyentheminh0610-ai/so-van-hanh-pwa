# Liên kết SKU sàn ↔ Sapo (cách Sapo trừ kho) — chốt 16/11/2026

**Phạm vi shop còn bán (chốt 16/11/2026):** chỉ quần kẻ caro và quần lông (CL…). Quần jean, quần tây,
vớ, quần 3 sọc thể thao, Polo: đã ngừng bán, KHÔNG cần sửa liên kết/SKU.

## Cơ chế
- Đơn từ TikTok/Shopee về Sapo được gắn vào mã kho bằng **bảng liên kết** (Sapo → Kênh bán hàng →
  TikTok Shop / Shopee → tab Sản phẩm), không phải chỉ dựa vào chữ SKU trên sàn. SKU trên sàn chỉ giúp
  "Liên kết tự động" lúc đầu. Liên kết sai = trừ nhầm mã; chưa liên kết = KHÔNG trừ kho.
- Đơn combo được Sapo tách thành các dòng thành phần (CL06-M + CL07-L…), trừ kho ở mức mã gốc `CLxx-size`.
  Tồn combo = số dẫn xuất: cùng size → tồn ÷ 2 (làm tròn xuống), khác size → min của hai thành phần.
- Quy ước mã combo: `CB-<mã1><mã2>-<size1>-<size2>`, thành phần = `<mã1>-<size1>` + `<mã2>-<size2>`;
  cùng mẫu thì cặp size sắp theo thứ tự (M-L dùng cho cả "M,L" lẫn "L,M").
- Gấu Mài/Thường của jean B01/B02 gộp chung 1 mã kho T (cố ý) — không phải lỗi.

## Cách lấy bảng liên kết (đối chiếu hàng loạt)
1. Sapo → Kênh bán hàng → TikTok Shop (hoặc Shopee) → Sản phẩm → "Thao tác khác" → **Xuất file**
   → chọn gian hàng → "Xuất file" (xlsx). Cột: biến thể sàn, SKU người bán, ID/ mã SKU Sapo đã liên kết.
2. Đối chiếu tên biến thể sàn với thành phần của SKU Sapo đã liên kết; tìm: chưa liên kết, lệch size, đảo màu.
- API khóa private của Sapo KHÔNG đọc được thành phần combo/lịch sử kho (403). **Cập nhật 19/12/2026: thành phần combo nay ĐỌC ĐƯỢC bằng khoá API, xem [combo 2 thun](reference_combo2_thun_ct.md).** Trong trình duyệt đã đăng nhập
  Sapo dùng được: `/admin/combos/<variantId>.json` (thành phần), `/admin/inventory_adjustments/inventory_items/<inventoryItemId>.json?page=&limit=250`
  (lịch sử kho). Trang liên kết chạy trong iframe khác miền → không đọc DOM được, phải thao tác bằng chuột.

## Cách sửa 1 liên kết sai trong giao diện Sapo
Dòng biến thể → icon "bỏ liên kết" (xích đứt, không hỏi xác nhận) → icon "Liên kết sản phẩm thủ công"
→ gõ SKU Sapo vào ô tìm (kết quả khớp lỏng: gõ `DADEN-L` ra cả XXL, XL, L — chọn đúng dòng, rê chuột xem
tooltip tên đầy đủ) → "Xác nhận". Tìm sản phẩm bằng `?query=<SKU hoặc tên>` trên URL trang sản phẩm kênh.
- Lỗi hay gặp: SKU người bán trên sàn bị chép/lệch size (vd. mọi size đều `DADEN-M`). Sửa liên kết ở Sapo
  vẫn cần sửa luôn SKU người bán trên sàn (Excel chỉnh sửa hàng loạt) để tự động liên kết sau này không quay lại sai.

## Đã sửa 16/11/2026
- TikTok: `Chất Dạ Đen Cao Cấp` L/XL/XXL (từng nối DADEN-M), `Xanh Lá 03` XXL, `Đỏ 04` L/XL — đã nối đúng mã.
- Shopee sản phẩm 26965417538 ("Chất Dạ Đỏ/Đen Cao Cấp", chủ shop xác nhận "Đỏ" là quần đỏ): SKU trên Shopee
  đã đổi lại (Đỏ→DADO-*, Đen→DADEN-*) và 8 biến thể đã nối lại đúng trong Sapo. Trước đó đảo màu, nên các đơn
  "Đỏ" đã trừ nhầm kho "Đen" (Shopee đang giữ 12/11/10 đơn Đỏ XXL/XL/L trong khi kho DADO chỉ còn 4/10/8).
- TikTok Thỏ Nơ L/XL/XXL/3XL, Đỏ 04 L/XL, Xanh Lá 03 XXL: đã sửa SKU người bán bằng Excel chỉnh sửa hàng loạt
  (mẫu "Tất cả thông tin" + cột tồn kho, chọn đúng 3 sản phẩm) rồi trong Sapo: "Cập nhật ngay" (kéo SKU mới) →
  bỏ liên kết sai → "Liên kết tự động" chế độ An toàn → xuất lại file kiểm chứng: 0 liên kết sai (16/11/2026).
- Dạ Đen TikTok (sản phẩm 1732396165109613714): Excel bị TikTok từ chối vì thiếu thuộc tính bắt buộc. Chủ shop
  duyệt điền "Quốc gia xuất xứ" = Việt Nam; "Tên tổ chức chịu trách nhiệm hàng hóa" + "Địa chỉ…" = "Sometime"
  (đúng giá trị các sản phẩm khác của shop đang dùng). Sau đó upload thành công, SKU L/XL/XXL = DADEN-L/XL/XXL,
  khớp liên kết Sapo (4/4).
- Combo mới tạo trên Sapo 16/11/2026 (đã kiểm đủ thành phần): 61 combo Caro 2XL / Shin 02 (2XL–3XL) / Shin 03 (S–3XL)
  / Shin 01+02+03+Patrick ghép size mới, và 9 combo Dài+Short `CB-CT08QS01`, `CB-CT09QS02`, `CB-CT10QS04` (M/L/XL).
  Ghép thành phần: CT08↔`QS-CT-01`, CT09↔`QS-CT-02`, CT10↔`QS-CT-04` (mã short `QS-CT-0x-<size>` CÓ sẵn trên Sapo).
  Dài+Short chỉ có M/L/XL; S/XXL/3XL trên Shopee để trống vì không có hàng.
- Cách tạo combo hàng loạt: trong tab Sapo đã đăng nhập, `fetch` cùng miền: POST `/admin/products.json` (1 biến thể, SKU = mã combo,
  `type:'normal'`, `inventory_management:'bizweb'`) rồi POST `/admin/combos.json` với
  `{combo:{variant_id, combo_items:[{inventory_item_id, variant_id, sku, quantity}]}}`. Cùng size → 1 thành phần quantity 2.
  Giá = 338.000 nếu có CL01/06/07/08, 310.000 các mã khác (giá so sánh 420.000); Dài+Short = 168.000 (từ 19/12/2026: 125.000). Tạo 1 cái thử, kiểm
  `/admin/combos/<variantId>.json` rồi mới chạy cả loạt.
- Shopee: "Liên kết tự động" không có lựa chọn an toàn/rủi ro như TikTok, và chế độ "sản phẩm trên trang này" có thể trả 0
  thành công dù SKU khớp. Phải chọn "Sản phẩm trên gian hàng" (hệ thống hiện cảnh báo SKU trùng, giữ mặc định "Chỉ liên kết
  SKU duy nhất (An toàn)"). Combo mới tạo cần "Cập nhật ngay" (kênh Shopee) trước khi nối.
- Shopee biến thể từng trống SKU (16/11/2026) — ĐÃ ĐIỀN SKU cùng ngày: Combo Caro Hồng+Xanh M/L/XL/2XL
  (`CB-CL11CL12-M-M/-L-L/-XL-XL/-XXL-XXL`, sp 47569488977), `CL05-S`/`CL05-XXXL` (Kuromi), `CL02-XXXL` (Kitty),
  `CL03-XXXL` (Vịt Xanh), `CL04-XXXL` (Lợn Hồng), `CL02-S` (Kitty, sp 40377466450). Đã "Cập nhật ngay" bên Sapo;
  chủ shop bấm "Liên kết tự động" (Sản phẩm trên gian hàng, An toàn) và đã NỐI + kiểm file xuất 17/11/2026 01:46: 10/10 nối đúng mã, 749→759 dòng, các dòng khác không đổi. Còn lại không nối: Quần Dài thun CT08/09/10 S, 2XL, 3XL (SKU không có trên Sapo, không có hàng) và hàng ngừng bán. Sản phẩm đặt trước 42574064538 và
  12 biến thể ngừng bán (Flannel Đen 01, "5 Tất"…): chủ shop bảo bỏ qua, KHÔNG sửa.
- Tồn bất thường đã giải thích (16/11/2026, chủ shop xác nhận): 56 combo `CBHH…` biến mất do chủ shop tự xoá; tồn âm
  (CL01-S, CL06-L) do chủ shop tự chỉnh kho rồi đơn trừ tiếp — KHÔNG phải lỗi liên kết.
- Nghi nhập kho trùng: `REI00102` (9/11) và `REI00103` (10/11), cùng nhà cung cấp, cùng CL06-XXXL ×20 + CL06-XXL ×23
  → có thể tồn CL06-3XL/2XL thừa 20/23. Chủ shop tự đối chiếu phiếu giao hàng (Sapo → Kho → Nhập hàng). `REI00099` là
  hợp lệ (số lượng khác nhau từng size), không trùng.
- "Liên kết tự động" an toàn bỏ qua SKU trùng giữa nhiều sản phẩm sàn (Sapo báo ~32 biến thể trùng SKU) →
  với mã dùng chung nhiều sản phẩm (DADO/DADEN…) phải nối thủ công. Danh sách kết quả trong ô tìm của icon
  "liên kết thủ công" thay đổi vị trí theo dòng; luôn chụp ảnh trước khi bấm Xác nhận.
- Kiểm toàn bộ 17/11/2026 (xuất lại bảng liên kết TikTok 02:09 + Shopee 01:46, đọc thành phần thật 221 combo `CB-…` qua
  `/admin/combos/<id>.json`): 0 liên kết sai ở quần lông/caro/Dài+Short, mọi combo đúng thành phần theo mã. TikTok Dài+Short
  (9 biến thể M/L/XL của Shin 01/02/04) từng có SKU mà CHƯA nối → đã "Cập nhật ngay" kênh TikTok rồi chủ shop nối (An toàn),
  kiểm lại: 9/9 nối đúng, không dòng khác đổi. Bài học: tạo combo mới xong phải nối CẢ HAI sàn, không chỉ Shopee.
- Cách kiểm đơn thật (đủ nhanh): trong tab Sapo đã đăng nhập `fetch('/admin/orders.json?limit=250&created_on_min=..&created_on_max=..')`
  chia cửa sổ 12 giờ (phân trang quá trang 1 hay lỗi 500); dòng đơn sàn không có `variant_id` = KHÔNG trừ kho. Đơn Dài+Short
  trước 16/11 (TikTok 5/11 CT08-M, Shopee 12/11 CT08-L, 15/11 CT09-L) chưa trừ kho → chủ shop trừ tay thành phần.
- Dài+Short chỉ có M/L/XL: SKU `CT08/09/10-S|XXL|XXXL` và `QS-CT-0x-S` KHÔNG tồn tại trên Sapo (không có hàng) — biến thể sàn
  tương ứng để không nối, không phải lỗi.

## ⚠️ "Đồng bộ sai" KHÔNG phải lúc nào cũng là liên kết sai — còn lỗi ĐẨY KHO BỊ SÀN TỪ CHỐI (chốt 30/11/2026)

**Sự cố thật 30/11/2026:** chủ shop báo sản phẩm Shopee `26965417538` (Quần Kẻ Caro Đỏ Chất Dạ Noel)
"đang đồng bộ sai", và trách đợt rà soát 16–17/11 "không tìm ra". Thật ra **liên kết của sản phẩm này
hoàn toàn ĐÚNG (8/8 biến thể)** — đợt rà soát cũ không sai. Đây là một **loại lỗi khác hẳn**, đợt rà
soát cũ chỉ soi bảng liên kết nên không thể thấy.

### Cơ chế lỗi
Sapo đẩy số "Có thể bán" sang sàn, nhưng **sàn TỪ CHỐI nhận** vì số đẩy xuống thấp hơn mức tồn mà sàn
đang **giữ chỗ (reserve stock)** cho chương trình khuyến mãi/flash sale đang chạy. Sapo báo "Thất bại",
**tồn trên sàn đứng yên ở số cũ** → sàn vẫn bán tiếp → kho Sapo âm dần. Càng âm càng không đẩy được.

Thông báo lỗi tương ứng:
- **Shopee:** `Stock should be larger than <N> (reserve stock number) for model <tên biến thể>`
- **TikTok:** `Invalid Parameter. Parameter 'skus[].inventory[].quantity' for SKU <id> resulting open stock
  lower than the minimum allowed open stock. Adjust the inventory quantity...`

Số liệu đo được 30/11/2026 cho `DADO-M` (Chất Dạ Đỏ Cao Cấp - M, sp Shopee 26965417538):
lần đẩy **thành công cuối** là 23/11 09:52 với số 19; từ 23/11 10:04 trở đi mọi lần đẩy số 0 đều
**Thất bại** với `reserve stock number = 11`. Kho Sapo lúc kiểm: `DADO-M = -3` (còn DADO-L = -1,
DADO-XL = -1, DADO-XXL = 9; DADEN-* vẫn 10–28). Tức Shopee treo 19 cái không có thật suốt 7 ngày.

### Cách phát hiện (làm thường xuyên, rẻ và nhanh)
Sapo → Kênh bán hàng → **Shopee / Tiktok Shop → Sản phẩm → tab "Đồng bộ kho thất bại"**.
Tab này có sẵn số đếm, chỉ cần liếc. URL đi thẳng:
`/admin/apps/shopee-channel/products?page=1&limit=20&sync_quantity_statuses=sqFAIL`
(đổi `shopee-channel` → `tiktok-channel` cho TikTok).
Bấm icon **đồng hồ (Lịch sử thao tác) → Lịch sử đồng bộ** của từng dòng để xem lần đẩy thành công cuối
là số bao nhiêu, ngày nào → chính là số sàn đang treo sai.
Đọc tồn Sapo nhanh trong tab Sapo đã đăng nhập: `fetch('/admin/products/search.json?query=<SKU>&limit=5')`
(dùng `products/search.json`, **không** phải `products.json?query=` — cái sau luôn trả rỗng).

### Có 2 loại thông báo khác nhau, đừng gộp
| Thông báo | Nghĩa | Cách sửa |
|---|---|---|
| `Stock should be larger than N (reserve stock number)` / TikTok `minimum allowed open stock` | Biến thể đang nằm trong CTKM/flash sale giữ chỗ N cái | Gỡ biến thể khỏi chương trình (xem skill `shopee-promotion-product-management`) rồi đẩy lại |
| `Thông tin sản phẩm chưa được cập nhật mới nhất. Thực hiện Cập nhật dữ liệu` | Dữ liệu sản phẩm sàn trong Sapo đã cũ | Bấm **"Cập nhật ngay"** ở đầu trang kênh |

### Số liệu THẬT đọc từ API Shopee (30/11/2026) — cách kiểm chính xác nhất

Trong tab seller đã đăng nhập, `fetch('/api/v3/product/get_product_info/?SPC_CDS_VER=2&product_id=<id>&is_draft=false')`
→ `data.product_info.model_list[].stock_detail` có đủ 3 số: `total_seller_stock`, `total_reserved_stock`,
`total_available_stock`. **`available = seller − reserved`** — đây là số khách THẬT SỰ mua được, và nó
không hiện ở đâu trên giao diện (giao diện chỉ hiện "Kho hàng" và "Dự trữ: N").

Sản phẩm 26965417538 lúc 30/11/2026:

| SKU | Sapo | Shopee seller | reserved | **available (khách mua được)** | Trạng thái đẩy |
|---|---|---|---|---|---|
| DADO-M | **-3** | 18 | 11 | **7** | ❌ Thất bại |
| DADO-L | **-1** | 19 | 10 | **9** | ❌ Thất bại |
| DADO-XL | **-1** | 33 | 11 | **22** | ❌ Thất bại |
| DADO-XXL | 9 | 35 | 12 | **23** | ❌ Thất bại |
| DADEN-M | 27 | 27 | 8 | 19 | ✅ |
| DADEN-L | 10 | 10 | 5 | 5 | ✅ |
| DADEN-XL | 22 | 22 | 8 | 14 | ✅ |
| DADEN-XXL | 28 | 28 | 0 | 28 | ✅ |

→ Cả 4 size **màu Đỏ** đều kẹt (không riêng M), Shopee đang rao bán **61 cái Đỏ** mà kho không có.
Màu Đen khớp tuyệt đối vì tồn Sapo luôn ≥ reserved nên đẩy lọt.

### Cách chữa nhanh KHÔNG cần đụng khuyến mãi
Vì `available = seller − reserved`, chỉ cần **đặt "Kho hàng" = đúng số "Dự trữ"** là available về 0 →
sàn báo hết hàng ngay, mà Shopee vẫn nhận (đúng mức tối thiểu nó đòi). Muốn chừa n cái bán tiếp thì
đặt `Kho hàng = Dự trữ + n`. Không phải gỡ khỏi CTKM, không mất giá khuyến mãi, đảo ngược được.
Lưu ý: Sapo sẽ VẪN báo "Thất bại" cho tới khi reserved giảm — đó là bình thường, miễn available đúng.

### ⚠️ "Dự trữ" đến từ ĐÂU: CHƯA XÁC ĐỊNH ĐƯỢC — và 2 giả thuyết đã bị BÁC BỎ

Chủ shop hỏi đúng chỗ ("khuyến mãi của shop làm gì giữ hàng được?"), nên phải ghi rõ để phiên sau
không đoán lại:

- ❌ **KHÔNG phải "Khuyến Mãi của Shop"**. Chương trình duy nhất đang chạy là **"chuẩn"**
  (30/11/2026 13:00 → 30/04/2027 14:00, `/portal/marketing/discount/531467025862885`, 31 SKU).
  Bằng chứng bác bỏ: `DADEN-XXL` **có** trong chương trình đó nhưng `total_reserved_stock = 0`.
  Nằm trong CTKM mà vẫn không bị giữ chỗ → CTKM không phải nguyên nhân.
- ❌ **KHÔNG phải đơn chưa giao xong**. Đếm thật qua `/admin/orders.json` 30 ngày (5.343 đơn):
  tổng DADO bán ra chỉ **39 cái**, trong đó đơn còn `status=open` chỉ **8 cái** (M 3, L 3, XL 2) —
  trong khi riêng màu Đỏ đang bị giữ **44**. Không khớp.
- ❌ Flash Sale của Shop: không có chương trình nào "Đang diễn ra".
- ❌ Chương Trình Shopee: "Chương trình đã đăng ký" = *Promotions 2026* nhưng "Chưa có lịch đăng ký tham gia".

Tooltip của Shopee chỉ nói "Kho hàng … bao gồm số lượng được dự trữ cho khuyến mãi"; API trả
`promotion_info.ongoing_campaign_list = [8,8,8,8,8,8]` (6 mục, trong khi có 7 biến thể bị giữ chỗ — cũng
không khớp nốt). **Hướng còn chưa kiểm: bán hàng xuyên biên giới (SIP)** — mọi chương trình trong danh
sách đều gắn nhãn "Chương trình khuyến mãi tại Shop nước ngoài", và cuối trang sản phẩm Shopee ghi rõ
thông tin được đồng bộ sang cửa hàng Malaysia/Philippines/Singapore; tồn chia cho các gian nước ngoài
rất có thể hiện ra thành "Dự trữ" ở gian VN. Chưa tìm được trang xác nhận (`/portal/settings/shop/sip`
trả 404). **Phiên sau: hỏi CSKH Shopee hoặc tìm mục "Bán Hàng Toàn Cầu" rồi ghi kết quả vào đây.**

May là **không cần biết nguồn** vẫn chữa được (xem mục trên: đặt Kho hàng = Dự trữ).

Ghi chú phụ: trong trang chi tiết CTKM cột "Kho hàng" hiện số KHÁC trang sản phẩm — đừng tin cột đó, dùng API.

### Hiện trạng ghi nhận 30/11/2026 (chưa sửa, chờ chủ shop)
- Shopee, tab lỗi = **3 sản phẩm**: (1) sp `26965417538` – `DADO-M`, lỗi reserve stock 11;
  (2) sp `263582317…` – `Đen 01-XL`, `Hồng-M`, `Hồng-XL` lỗi "chưa cập nhật dữ liệu", cộng `5 Tất Đen -L/-XXL`
  "Sản phẩm không có SKU" (hàng ngừng bán, chủ shop đã bảo bỏ qua từ 16/11); (3) sp Quần Flannel `1368627997`.
- TikTok, tab lỗi = **1 sản phẩm**: Quần Lông Kuromi `CL05-L` (kho Sapo = 0) lỗi "minimum allowed open stock".
  Đo thật trên TikTok Seller (sp `1733705856607676498`, tìm bằng SKU trong ô "Tên sản phẩm, ID hoặc SKU"):
  `CL05-M` = 5, `CL05-L` = 5, `CL05-XL` = 149, `CL05-XXL` = **0**. Sapo: 0 / 0 / 149 / 0.
  → **TikTok CÓ cho để 0** (XXL đang là 0), nên "minimum allowed open stock" là mức riêng của từng SKU,
  chỉ M và L bị ghim ở 5. Lần đẩy cuối lọt của CL05-L đúng là 5 (25/11 20:26), từ 4 trở xuống là trượt.
  Nghi do tồn đã cam kết cho một chương trình/flash sale đang chạy của riêng 2 SKU đó — **chưa kiểm được**
  (`/promotion/list` trả trang trắng). Phiên sau vào Khuyến mãi của TikTok tìm 2 SKU này rồi ghi kết quả.
- **Bài học:** rà "liên kết SKU" và rà "đồng bộ kho thất bại" là HAI việc khác nhau, phải làm cả hai.
  Nên đưa tab "Đồng bộ kho thất bại" của cả 2 sàn vào báo cáo kho hằng ngày.



## Tồn Sapo lệch thực tế: KIỂM SỔ KHO SAPO TRƯỚC KHI ĐỔ CHO LIÊN KẾT (chốt 30/11/2026)

**Sự cố thật:** chủ shop báo `CL08-M` (Patrick size M) Sapo còn **38** nhưng kho thật **không còn cái nào**,
và nghi do "đơn hàng chưa liên kết". **Không phải.** Quét 9.315 đơn 100 ngày: chỉ **17 dòng** chưa liên kết
trong 60 ngày, không dòng nào là CL08-M. Sổ kho Sapo cũng tự khớp (vào 142 − ra 102 = 38).

**Nguyên nhân thật — một bước chỉnh kho tay bị sót:**

| Ngày | Việc | CL07-XXL | CL08-XXL | CL08-XL | **CL08-M** |
|---|---|---|---|---|---|
| 14/09/2026 | chủ shop cộng tay +50 | +50 → 50 | +50 → 50 | (+50) | **+50 → 50** |
| 28/09/2026 | gỡ lại −50 | −50 → 25 | −50 → 11 | −50 → 35 | ❌ **KHÔNG CÓ** |

→ 3 mã kia đã được trả lại, riêng **CL08-M bị bỏ sót** nên tồn ảo +50 chạy tiếp từ 28/09 tới nay; 38 đang
còn chính là phần dư đó chưa bán hết (và ~12 cái đã bán vượt kho thật).

### Cách tra lại kiểu lỗi này (nhanh, không cần mở giao diện)
Trong tab Sapo đã đăng nhập:
1. `/admin/products/search.json?query=<mã>&limit=30` → lấy `inventory_item_id` của biến thể
   (chú ý: `/admin/products.json?query=` KHÔNG lọc, phải dùng `products/search.json`).
2. `/admin/inventory_adjustments/inventory_items/<inventory_item_id>.json?page=1&limit=250`
   → lọc `changes[].change_type === 'on_hand'`. Các `reason` cần đọc:
   - `inventory_change_by_correction` = **chỉnh tay** ← thủ phạm hay gặp nhất
   - `receive_inventory_received` = phiếu nhập (có mã `REI…`)
   - `order_fulfill` = giao đi, `order_item_restock` = hàng hoàn về
   Cộng dồn `delta_value` theo `change_type|reason` là ra ngay bức tranh vào/ra.
3. Chạy cùng lúc cho cả nhóm mã anh em (vd `CL06-*`, `CL07-*`, `CL08-*`) rồi **so ngày các lần chỉnh tay**:
   lỗi sót một bước gỡ chỉ lộ ra khi đặt cạnh nhau như bảng trên.

**Bài học:** tồn lệch ≠ lỗi liên kết. Thứ tự kiểm: (1) sổ kho Sapo có chỉnh tay lạ không →
(2) đơn chưa liên kết (`line_items[].variant_id` rỗng) → (3) bảng liên kết SKU. Đi ngược thứ tự này
rất tốn công mà thường trượt.

### Ghi chú kèm (đo 30/11/2026)
- Đơn combo được Sapo **tách sẵn thành dòng thành phần** ngay khi tạo đơn: trong `line_items` KHÔNG hề
  có SKU `CB-…` nào (0/9.315 đơn), chỉ thấy mã gốc. Nên đếm mã gốc là đã gồm cả combo, đừng cộng thêm.
- Số lượng đơn/ngày của shop ~93 nên `limit=250` chia theo NGÀY là đủ, không bị cắt.


## Rà toàn bộ "cộng tay quên gỡ" — kết quả 30/11/2026

Quét **455 biến thể không phải combo**, đọc TOÀN BỘ lịch sử kho từng mã (phải phân trang, xem bẫy dưới),
lọc `change_type='on_hand'` + `reason` chứa `correction`, rồi tìm các **đợt cộng tay hàng loạt**
(cùng ngày, cùng giá trị, ≥2 mã) mà **một phần đã được gỡ còn một phần thì chưa**.

### 4 mã cộng tay chưa gỡ (đợt có mã khác đã gỡ rồi → gần như chắc là sót)

| Mã | Đợt cộng | Cộng | Cả đợt | Đã gỡ | Tồn Sapo 30/11 |
|---|---|---|---|---|---|
| `CL08-M` (Patrick M) | 14/09/2026 | +50 | 12 mã (CL06/07/08 × M/L/XL/XXL) | 11 | **38** |
| `CL11-M` | 14/09/2026 | +10 | 18 mã (CL09–CL14 × M/L/XL) | 16 | **0** |
| `CL12-M` | 14/09/2026 | +10 | (cùng đợt trên) | | **20** |
| `CL06-S` | 20/11/2026 | +20 | 2 mã | 1 | **63** |

Đợt gỡ của 14/09 chạy ngày **28/09/2026** (và CL13-M gỡ sớm 16/09). Chủ shop xác nhận CL08-M thực tế
**còn 0** → đúng là tồn ảo. 3 mã còn lại cần chủ shop đếm tay rồi chỉnh.

### Đã loại trừ (KHÔNG phải lỗi)
- Các chỉnh tay lẻ +1/+2/+3 rải rác (kiểm kho hằng ngày) — nhiều và bình thường, đừng báo động.
- 2 cụm năm 2025 (`10/12/2025 +10`, `27/10/2025 +5`) trùng ngày nhưng khác mục đích, không đủ bằng chứng là sót.

### ⚠️ BẪY: API lịch sử kho mặc định CHỈ TRẢ 250 BẢN GHI GẦN NHẤT
Lần quét đầu em dùng `?page=1&limit=250` cho mọi mã → **bỏ sót toàn bộ đợt 14/09** ở những mã bán chạy
(CL08-M có 367 bản ghi) và suýt kết luận sai. **Phải lặp `page=1,2,3…` tới khi trả về <250.**
4 mã `CL01-M/L/XL/XXL` chạm trần 2.500 bản ghi (10 trang) → lịch sử xa hơn chưa đọc tới, nếu nghi ngờ
CL01 thì phải kéo thêm trang.

### Script rà lại (chạy trong tab Sapo đã đăng nhập)
1. Liệt kê biến thể: `/admin/products.json?limit=250&page=N` → lấy `sku`, `inventory_item_id`, `inventory_quantity`
   (bỏ SKU `CB-` vì tồn combo là số dẫn xuất).
2. Mỗi biến thể: kéo hết trang `/admin/inventory_adjustments/inventory_items/<iid>.json?page=N&limit=250`,
   giữ các `changes[]` có `change_type==='on_hand'` và `reason` chứa `correction`.
3. Gom theo `(ngày, delta)` với delta ≥ 5 và ≥2 mã; trong mỗi nhóm, mã nào **không** có `-delta` ở ngày sau
   = nghi sót. Chỉ báo nhóm nào đã có ít nhất 1 mã được gỡ (chứng tỏ ý định là gỡ cả đợt).

## Tạo phiếu nhập hàng (REI) từ ảnh ghi chú của cô Hà — làm thật 18/12/2026 (REI00153)

- **Đọc ảnh:** "Bao 1 240" = bao 1, tổng 240 cái; số cạnh size là **số cọc, 1 cọc = 5 cái** (S 14 = 70 cái). Cộng lại phải ra đúng
  tổng ghi trên bao; lệch thì hỏi chủ shop (lần này ra 245, chủ shop cho bỏ 1 cọc L). Ảnh không ghi mẫu thì hỏi mẫu.
- **Gửi phiếu nháp cho chủ shop duyệt TRƯỚC khi tạo** (mẫu, size, số cái, đơn giá, tổng tiền). Đơn giá lấy theo phiếu cô Hà gần nhất
  cùng mẫu trên Sapo, không ghi giá vào repo này.
- **Tạo:** `POST /admin/receive_inventories.json` bằng khoá API, thân `receive_inventory` gồm `supplier_id`, `location_id`, `note`
  ("Bao N – lô cô Hà dd/mm/yyyy"), `line_items[]` có `variant_id` + **`inventory_item_id` (bắt buộc, thiếu là lỗi 422)** + `quantity` + `price`.
  Lấy các id từ phiếu cô Hà trước (`GET /admin/receive_inventories.json?limit=5`).
- **Phiếu vừa tạo là "Chưa nhập kho", tồn CHƯA cộng.** Bấm nhập kho bằng khoá API phải dùng
  **`PUT /admin/receive_inventories/<id>/receive.json`** (sửa ngày 30/12/2026, thay cho ghi chú cũ "khoá API bị 403": 403 là do gọi
  bằng POST; thử với id không tồn tại thì POST ra 403, PUT ra 404 "không tìm thấy phiếu", tức khoá có quyền. **Chưa thử PUT trên phiếu
  thật**, lần đầu làm phải đối chiếu tồn trước/sau). Đường dự phòng: mở `/admin/receive_inventories/<id>` trong
  Chrome đã đăng nhập Sapo, bấm **"Nhập kho"** (không có hộp xác nhận). ĐỪNG bấm "Xác nhận thanh toán" khi chủ shop nói chưa thanh toán.
- Danh sách phiếu cập nhật chậm vài giây sau khi tạo: thấy 201 mà chưa hiện thì đọc lại, **không gửi lại** (sẽ nhập trùng).
- Kiểm cuối: tồn từng size trước + số nhập = tồn sau.
- **Đã làm thật 31/12/2026 (REI00185, REI00186):** PUT `receive.json` bằng khoá API chạy được (200, phiếu sang `received`), tồn 17 mã cộng
  đúng; Sapo **giữ** `reference` = `SOKHO-<id bao>` trên phiếu. Ngày trên ảnh ghi chú của kho có thể là **ngày âm** ("22/11" = 30/12/2026).
