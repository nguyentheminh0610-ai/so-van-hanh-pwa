# Known data-quality issues (as of the 2026-10-04 catalog export; updated 11/12/2026)

## -1. (Chốt 11/12/2026) TikTok và Shopee MỖI SÀN có 2 khuôn file khác nhau --
## Flash Sale vs Khuyến Mãi của Shop, KHÔNG dùng lẫn được

Cả 2 sàn đều có 2 tính năng campaign riêng biệt, mỗi cái 1 khuôn file bulk-
upload khác hẳn. Đưa nhầm file khuôn Flash Sale vào khung "Khuyến Mại" (hay
ngược lại) báo lỗi chung chung không rõ nghĩa ("Tập tin tải chứa một số thông
tin không thể định dạng" bên Shopee) -- dễ tưởng nhầm là lỗi dữ liệu/kiểu số,
trong khi thực ra là **sai khuôn file hoàn toàn**.

| Sàn | Campaign | Cột | File mẫu thật đã lưu |
|---|---|---|---|
| TikTok | Flash Sale | Product_id, SKU_id, Deal Price (giá tuyệt đối) | `assets/flash_deal_template.xlsx` |
| TikTok | Khuyến Mãi (Product Discount) | Product_id, SKU_id, **Discount** (% dạng phân số, vd 0.22 = giảm 22%), Total/Buyer purchase limit | `assets/tiktok_discount_template.xlsx` |
| Shopee | Flash Sale | 3 cột: Mã sản phẩm, Mã phân loại hàng, Giá đã giảm (giá tuyệt đối) | *(không có file mẫu riêng -- build_shopee_deal_file.py tự dựng)* |
| Shopee | Khuyến Mãi của Shop | 9 cột: Mã SP, Tên SP, Số SKU SP, Mã phân loại, Tên phân loại, Số SKU phân loại, Giá gốc, Giá đã giảm, Giới hạn đặt hàng | `assets/shopee_discount_template.xlsx` |

Script tương ứng: `build_deal_file.py` (TikTok FS), `build_tiktok_discount_file.py`
(TikTok Khuyến Mãi), `build_shopee_deal_file.py` (Shopee FS),
`build_shopee_discount_file.py` (Shopee Khuyến Mãi). Hỏi chủ shop rõ campaign
nào trước khi build, đừng đoán theo tên "flash sale" nói miệng -- chủ shop
cũng từng tự nhầm 2 cái này (11/12/2026).

Cũng từ phiên này: trang "Xuất File Giá" trong Sổ Vận Hành
(`flashsale.js` + `tools/build_price_export_data.py`) đã làm sẵn cả 4 khuôn
trên, chọn sàn + loại campaign + mức giá + sản phẩm rồi xuất thẳng trên
trình duyệt -- ưu tiên dùng cái đó thay vì chạy tay 4 script Python này,
trừ khi cần tuỳ biến sâu hơn UI cho phép.

## 0. (Chốt 10/12/2026) Combo SKU prefix matching fixed -- two-size-token combos now included

`build_deal_file.py` used to compute each catalog row's "prefix" with a naive
`seller_sku.rsplit("-", 1)[0]`. That's correct for plain SKUs (`CL01-M` ->
`CL01`) and for legacy combined-size-token combos (`CB-CL01CL06-LXL` ->
`CB-CL01CL06`), but **wrong** for the newer "mix-and-match any 2 sizes" combo
style the real catalog actually uses for most "combo quần Lông" listings --
e.g. `CB-CL01CL06-L-L` or `CB-CL01CL06-XXL-XXL`, where rsplit only strips the
last `-SIZE` and leaves a bogus prefix like `CB-CL01CL06-L` that never matches
the sheet's `CB-CL01CL06`. Result: 174 real SKU-variant rows across 14 combo
codes were silently dropped from every TikTok flash-sale file built before
this date (216 rows shipped instead of 390 for the 12/12 Spike sale).

**Fixed**: the script now does a longest-prefix match against the known codes
in `tier_prices.json` (checks `sku == prefix` or `sku.startswith(prefix + "-")`,
trying longer prefixes first) instead of a single rsplit. This is correct for
1-token, 2-token and legacy combined-token sizes alike, and needs no change to
`tier_prices.json` or `sku_mapping.json`.

**Still unmatched after the fix** -- genuinely don't exist in the real TikTok
catalog under any naming variant found (checked both `CB-<A><B>` and the
reversed `CB-<B><A>`): `CB-CL01CL07`, `CB-CL06CL08`. Same as issue #2 below --
ask the shop owner which real combo product these should map to before adding
them. Don't guess.

These aren't bugs in the scripts -- they're real mismatches between the
"Gia FS" price sheet and the live TikTok catalog. `build_deal_file.py`
already detects and excludes all three categories automatically, printing a
warning each time. This file just explains *why*, so when you report the
warning to the user you can say something useful instead of just the SKU
codes.

## 1. Five SKU codes priced wrong in the sheet: CL02, CL03, CL04, CL05, DO02

The sheet's "Nor day" (full price) for these is higher than what the shop
is actually charging on TikTok right now:

| Code | Sheet "Nor day" | Real current price |
|------|-----------------|---------------------|
| CL02 | 155.000         | 145.000             |
| CL03 | 155.000         | 145.000             |
| CL04 | 155.000         | 145.000             |
| CL05 | 155.000         | 145.000             |
| DO02 | 195.000         | 185.000 (some sizes; other sizes are 235.000) |

Because every tier's discount is computed as a % off the sheet's "Nor day",
a stale (too-high) "Nor day" makes the computed "discount" price land above
what customers are already paying -- i.e. it would look like a price
*increase*, and TikTok's flash-sale validation would likely reject it
anyway ("deal price must be below the lowest price in the last
14-30 days"). `build_deal_file.py` drops these size-rows and reports them
rather than uploading a bad price.

**Fix**: the shop owner needs to update "Nor day" in the Gia FS sheet to
match the real current selling price for these 5 codes. Once that's done,
re-run `make_tier_prices.py` -- no code change needed, the exclusion clears
itself automatically.

## 2. Three combo codes don't exist in the real catalog: COMBO2C-1, COMBOMIX-1, COMBOMIX-2

The Gia FS sheet has rows for these, but no product in the actual TikTok
shop uses these seller-SKU codes. The real combo listings use a different,
unrelated naming scheme: `CBHH1`-`CBHH7`, `CBKRM`, `CBKT`, `CBLH`, `CBVX`
(found in the 04/10/2026 catalog export).

**Fix**: ask the shop owner which real combo product(s) COMBO2C-1 /
COMBOMIX-1 / COMBOMIX-2 are supposed to map to, then either rename the
seller SKU on TikTok to match the sheet, or add a mapping row. Don't guess
this mapping -- a wrong guess puts a flash-sale price on the wrong product.

## 3. Nine SKU codes have no price at all: PJD-CT-01/02/03, PJC-CT-01/02/03, QS-CT-01/02/03

These rows exist in the sheet (pajama long/short sets, shorts) but the
price columns are blank. `make_tier_prices.py` skips any row whose chosen
tier column is empty, so these are excluded automatically with no warning
noise -- they just won't appear in the output at all. If the shop owner
fills in prices for them later, they'll start showing up on their own.

## Refreshing the cached SKU mapping (`data/sku_mapping.json`)

This file maps `seller_sku` (e.g. `CL01-M`) to TikTok's internal
`product_id` + `sku_id`, plus the `current_price` used for the safety
check above. It was built once from a full catalog export and does **not**
update itself -- if products, variants, or prices on the shop change
meaningfully, re-export it:

1. Seller Center -> San pham -> Quan ly san pham -> Chinh sua hang loat
   san pham ("Chỉnh sửa hàng loạt sản phẩm")
2. "Chon cac san pham" -> "Chon bo loc" (selects every currently
   active/on-shelf product, not just what's visible on screen -- the modal
   only renders a few rows at a time but the filter selects everything
   matching "Dang hoat dong")
3. "Tat ca thong tin" ("All information") stays checked -> "Tao mau"
4. Wait for it to finish, click "Tai xuong" -- downloads a `.zip` with one
   `.xlsx` per ~product-ID-range (TikTok splits large exports into several
   files; read all of them)
5. Each file's `Template` sheet has a header row with columns
   `product_id, category, product_name, product_status, sku_id,
   variation_value, ..., price, seller_sku, ...` -- real data starts at
   row 6 (rows 1-5 are format/instruction rows). Parse every sheet's rows
   from row 6 onward.
6. Rebuild `data/sku_mapping.json` as
   `{"exported_at": "...", "source": "...", "note": "...",
   "rows": [{"product_id", "product_name", "sku_id", "current_price",
   "seller_sku"}, ...]}` -- one row per SKU variant, across every parent
   product.

Expect duplicates: the same `seller_sku` code can legitimately appear on
more than one product listing (e.g. a single-color product and a
"mix several colors" combo listing both sell "CL01-M"). That's fine --
keep every row; `build_deal_file.py` will put the flash-sale price on all
of them so the price is consistent wherever a customer finds it.
