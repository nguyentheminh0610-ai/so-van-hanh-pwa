---
name: check-koc
description: Check TikTok Shop's "Yêu cầu hàng mẫu" (sample request) queue for shop SOME.TIME, score any genuinely new KOC/creator against the standing rubric in Google Sheet "Bảng Chấm Điểm KOC", and message each one the right canned reply based on the result -- use whenever the shop owner says "vào duyệt koc đi", "check koc", "vào làm việc" (in a KOC/duyệt-KOC chat context), or similar. Also covers the separate "thêm/đổi mẫu" follow-up: once the shop owner says they've approved a sample request for a KOC who was offered an extra/different pattern, find that order on seller-vn.tiktok.com, note what to actually pack, and log it to Sổ Kho. Also covers creating an ad-hoc KOC free-sample order directly on Sapo (sometime-official.mysapo.net) when the shop owner pastes a KOC's name/size/phone/address and says to "tạo đơn gửi koc trên sapo" (real stock deduction, unlike the TikTok-affiliate flow) -- including downloading the shipping label PDF, logging it to Sổ Kho, and sending the PDF to the shop owner so staff don't have to hunt for it. Does NOT cover flash sale roster management (see tiktok-koc-flashsale) or general customer-service chat (see size-consultation / review-return-check).
---

# Check KOC (duyệt mẫu free cho nhà sáng tạo)

## ⛔ BƯỚC 0 — CHỈ CHẠY TRÊN MÁY WINDOWS (bắt buộc, làm trước mọi thứ)

Chạy `hostname`. Nếu kết quả **không phải `DESKTOP-N7T8LNP`** (vd máy Mac)
→ **DỪNG NGAY**: không mở trình duyệt, không nhắn khách, **không gửi
Telegram**, chỉ trả lời 1 câu "Bỏ qua: việc này chỉ chạy trên máy Windows."
Chủ shop chốt 2026-10-21: mọi công việc chạy trên Windows, tránh 2 máy làm
trùng (khách bị nhắn 2 lần, Telegram nhận 2 báo cáo).


## What this is for

Shop SOME.TIME runs a standing free-sample program for TikTok creators.
The shop owner wants Claude to run the whole loop end to end: spot new
sample requests, score them against a fixed rubric, write the result into
the sheet, and send the matching reply — without being told the formula
or the wording each time. This skill is the distilled, ready-to-execute
version of a long back-and-forth (first session: 2026-10-05) that pinned
down every rule below; if anything here ever looks wrong, trust the
shop owner's live correction over this file and update the file after.

**Runs automatically once a night** (chốt 2026-10-13), scheduled ~4:00 AM
Asia/Saigon via a cloud routine bound to the shop's always-on PC
environment, so results are waiting when the shop owner checks in the
morning. It can also be run on demand mid-day if the shop owner asks
("vào duyệt koc đi", "check koc") — either trigger runs the exact same
steps below, there's no different "manual mode" vs "scheduled mode".

## Division of labor — what Claude does vs. what the shop owner does

| | Claude | Shop owner |
|---|---|---|
| Checking for new requests, scoring, writing the sheet | ✅ always | — |
| Sending the **text** reply to a KOC (templates below) | ✅ always | — |
| Clicking **"Chấp thuận" / "Từ chối"** on a sample request | ❌ never | ✅ always theirs |
| Deciding a **CHỜ ANH XEM** row (KOC mới / không tìm được hồ sơ / "Khác" che thời trang) | ❌ never — ghi lên Book rồi để đó; lượt sau thấy anh đã đổi G thì ghi L tab 2 + nhắn KOC | ✅ theirs — trên Book đổi G sang `Đã duyệt` / `Đã từ chối` |
| Solving a **CAPTCHA** | ❌ never | ✅ theirs — Claude stops and asks |
| Filling Book E/F/G (SKU + Hành động) for a DUYỆT **or CHỜ ANH XEM** row | ✅ always | — |
| Confirming a "thêm/đổi mẫu" approval landed, writing the order note + sổ kho (Part 2) | ✅ always, but only once the shop owner says the approval happened | tells Claude when they've clicked Chấp thuận |

**Bỏ từ 01/12/2026 (chủ shop chốt): Claude KHÔNG còn chủ động nhắn KOC "review
thêm mẫu mới"** (cờ cũ "Rcm KOC thêm 1 sản phẩm" khi số món ≥3.000). Công thức
cột O từ dòng 376 không sinh cờ này nữa. Part 2 vẫn giữ cho trường hợp chính
chủ shop tự đề nghị thêm/đổi mẫu với KOC.

**Claude must never, under any circumstance in this skill:**
- Click Chấp thuận/Từ chối on a sample request, or any other button that
  finalizes an approval/rejection decision.
- Attach, upload, or send an image to a KOC chat.
- Attempt to solve a CAPTCHA — report it and wait.
- Invent or paraphrase message wording instead of reading the live
  `inbox` tab.
- Hand-calculate K/M/N/P instead of using the sheet's formulas.

## The two systems

1. **Google Sheet "Bảng Chấm Điểm KOC"**
   (id `1-ccH9D7SklgEIqJbLlNEbKlpDlYkzHsikDNUy_Ss9Sc`) — scoring + tracking.
   Tabs: **"2.Chấm KOC"** (score every KOC here — **tab mới từ 04/12/2026**,
   chứa cả lịch sử cũ; tab cũ "9.Nhập KOC (cũ, dừng 4/12/2026)" nằm cuối,
   KHÔNG ghi vào đó nữa), **"3.Quản lý Book"** (auto-filtered view of the
   DUYỆT + CHỜ ANH XEM ones, for managing the actual sample shipment),
   **"inbox"** (canned message text — read live, the shop owner edits wording
   often), **"0.Danh mục SKU"** (SKU dropdown source). Full column-by-column structure, every formula, and the
   RANK↔row math: **[references/sheet-structure.md](references/sheet-structure.md)**
   — read this before writing anything to the sheet.
2. **TikTok Shop Affiliate Center** (`affiliate.tiktok.com/affiliate/...`)
   — where requests come in and where you message creators. A separate
   domain, **`seller-vn.tiktok.com`**, is where the actual sample *order*
   (and its "Lưu ý" note) lives once approved — see Part 2 below.

## Part 1 — Score new KOC requests

### ⚠️ Chống bỏ dở giữa chừng (chốt 23/11/2026)

**Sự cố thật 23/11/2026:** lượt tự động 4h sáng chấm + ghi 16 KOC vào
"2.Nhập KOC" (STT 276–291), rồi lúc bấm mở từng dòng trên trang "Yêu cầu
hàng mẫu" để đọc SKU thì TikTok hiện CAPTCHA → lượt dừng. Kết quả: tab
Book dòng 163–170 (8 KOC DUYỆT) có tên nhưng E/F/G trống, chủ shop tưởng
"file KOC bị lỗi"; 16 KOC cũng chưa được nhắn. Đã điền bù tay cùng ngày.
Vì vậy từ nay:

1. **Bước 0 — dọn việc dở của lượt trước, LÀM ĐẦU TIÊN mỗi lượt.** Đọc
   `'3.Quản lý Book'!A2:G` (đọc tới dòng cuối có tên ở cột B). Dòng nào có
   tên + D = `DUYỆT` **hoặc `CHỜ ANH XEM`** mà **E, F hoặc G trống** → đó là
   KOC lượt trước bỏ dở: lấy SKU (mục 2) rồi điền E/F/G như Step 6 (G luôn =
   `Chưa bấm duyệt mẫu`, kể cả dòng CHỜ ANH XEM — xem chốt 17/12/2026 ở Step 6).
   Ghi rõ trong báo cáo Telegram "đã điền bù Book dòng …".
2. **Đọc SKU bằng API của trang, KHÔNG bấm mở từng dòng.** Bấm mở nhiều
   dòng liên tiếp chính là thứ làm TikTok bật CAPTCHA. Trên trang
   `affiliate/sample/sample-request`, chạy 1 lần `javascript_tool`: lấy URL
   đã ký của request `sample/group/list` từ
   `performance.getEntriesByType('resource')` (đợi trang tải ~5 giây), rồi
   `fetch` POST lại URL đó với body
   `{tab:10, cur_page:p, page_size:50, search_params:[{search_key:3,search_type:2,value:''}], order_params:[]}`
   (tab 10 = "Chờ xem xét"; mã các tab khác xem `SAMPLE_TABS` trong
   `tools/koc_auto_sync.py`). Mỗi phần tử `agg_info[i].apply_deatil`
   có `creator_info.name` = username và `apply_info.sku_desc` = SKU KOC xin
   (vd `Chất Lông-Shin 03,XL`; combo dạng `Patrick-L + Shin 03-XL,1 combo`
   → ghi cả 2 mã, cách nhau `, `, vd `CL08 - Chất Lông-Patrick Star, CL07 - Chất Lông-Shin 03`).
   Lấy SKU **ngay ở Step 1** cho mọi KOC mới, giữ lại để dùng ở Step 6.
3. **Thứ tự mới: Step 4 (ghi Nhập KOC) → Step 6 (điền Book) → Step 5
   (nhắn KOC).** Điền Book chỉ cần Sheets API, không đụng TikTok, nên làm
   ngay sau khi ghi Nhập KOC. Phần nhắn tin (dễ gặp CAPTCHA nhất) để cuối.
   G ghi `Chưa bấm duyệt mẫu` cho cả DUYỆT lẫn CHỜ ANH XEM (chốt 17/12/2026).
4. Gặp CAPTCHA ở bất kỳ bước nào: dừng, báo Telegram **kèm danh sách KOC
   chưa nhắn** (tên + loại tin cần gửi), để lượt sau / chủ shop làm tiếp.

### Step 1: find genuinely new requests

Go to `https://affiliate.tiktok.com/affiliate/sample/sample-request?shop_region=VN&shop_id=7494594978743617682`,
tab **"Chờ xem xét"** (may render as "To Review" if the UI locale flips to
English — same tab). `get_page_text` dumps the whole list in one call.

The shop owner almost never clicks "Từ chối" — pending requests just sit
here for days until they auto-expire (~30 days). **A name appearing here
is NOT the same as a name needing to be scored.** Pull the full existing
name list from the sheet — **CẢ HAI tab** (chốt 04/12/2026): `'2.Chấm KOC'!C2:C`
(KOC chấm từ 01/12) **và** `'9.Nhập KOC (cũ, dừng 4/12/2026)'!C2:C` (374 KOC cũ,
không được chép sang tab mới theo ý chủ shop) — read past the last known row —
and only treat a name as new if it's **not in either column**. Tên có dấu chấm
đầu (`.metnammuoi`) coi là trùng với tên không dấu chấm (`metnammuoi`).
The "Mới" badge TikTok shows is unreliable for this — it comes and goes
inconsistently across page loads, don't use it as the new/old signal.

### Step 2: collect each new KOC's stats

Open the creator's profile: `affiliate.tiktok.com/affiliate/creator` →
search box → click the exact-match result (see Quirks below for the
search box's flaky first keystroke and near-duplicate usernames) →
creator detail page.

One `get_page_text` call right after the page loads usually captures
**everything needed in one shot**: GPM (under "Doanh số", the default
tab) *and* the age/gender breakdown (under "Người theo dõi", which is
apparently pre-rendered on the same page even though it's a separate
tab). If the age breakdown is missing from that dump, click the "Người
theo dõi" tab and re-run `get_page_text`.
[feedback_tiktok_creator_search_unreliable](../../shared/feedback_tiktok_creator_search_unreliable.md) — roughly 30-35% of
searches don't find the creator at all; retry the search once, and if it
still fails just leave GPM/age blank rather than blocking on it.

Fields to pull (**bộ chỉ số mới, chốt 01/12/2026** — xem
[references/bang-cham-diem-moi-de-xuat.md](references/bang-cham-diem-moi-de-xuat.md)
để hiểu vì sao; tất cả nằm trên 1 trang hồ sơ):

**Mở hồ sơ nhanh (xác minh 01/12/2026):** API danh sách yêu cầu mẫu (mục
"Chống bỏ dở", bước 2) trả luôn `creator_info.creator_id` → mở thẳng
`https://seller-vn.tiktok.com/affiliate/creator/detail?cid={creator_id}&shop_region=VN`
không cần qua ô tìm kiếm (tránh luôn lỗi tìm không ra 30–35% KOC). Đợi ~6 giây
rồi đọc `document.body.innerText` từ chữ "Doanh số".

- **Số món bán ra** — khối "Doanh số", raw unit count, NOT GMV.
- **Biểu đồ "GMV theo hạng mục sản phẩm"** (có lúc hiện tiếng Anh "Revenue of
  categories") trong khối "Doanh số": lấy **ĐỦ mọi dòng** kèm %. Từ đó tính
  **% thời trang** (cộng mọi dòng thời trang, xem Step 3) và **% dòng "Khác"**
  (→ cột I). **Món thời trang = ROUND(số món × % thời trang) → cột D** (Claude
  tự nhân, sheet không còn cột số thô — chủ shop chốt 04/12/2026). **KHÔNG dùng dòng "Danh mục" ở đầu hồ sơ** — nó chỉ hiện 1
  mục đầu rồi ", +2". `get_page_text` trả đủ tên + %; hoặc chạy
  `javascript_tool` trên trang chi tiết:
  ```js
  (()=>{const t=document.body.innerText;const m=t.match(/(?:Revenue of categories|GMV theo hạng mục sản phẩm)\s*\n([\s\S]*?)\n(?:Số liệu cộng tác|Collaboration metrics)/i);if(!m)return null;const L=m[1].split('\n').map(s=>s.trim()).filter(Boolean);const n=L.filter(s=>!/%$/.test(s)),p=L.filter(s=>/%$/.test(s));return n.map((x,i)=>x+' '+(p[i]||'?'))})()
  ```
  Trả `null` = biểu đồ chưa tải (đợi vài giây, thử lại 1 lần) hoặc KOC chưa có
  doanh số.
- **GPM video** (₫) + **Lượt xem video trung bình** — khối **"Video"**.
  **DT mỗi video (nghìn) = ROUND(view TB × GPM video ÷ 1000; 1) → cột E** (Claude
  tự tính). ⚠️ Phải lấy GPM ở khối Video, **KHÔNG lấy GPM tổng ở khối Doanh số**
  (KOC bán qua live thì GPM tổng cao vống).
- **GPM LIVE** (₫) + **Số buổi LIVE** — khối **"LIVE"** → cột F (nghìn) và G.
  `--` hoặc 0 buổi = không live → H = 0, G để trống.
- **GMV từ mỗi khách hàng** (₫) — khối "Doanh số" → cột H (nghìn). Hiện dải
  (vd 129–258K) thì lấy trung bình.
- **Hồ sơ** → cột J: `Có số liệu` (bình thường) / `Không tìm được hồ sơ`
  (mở bằng cid lỗi + search 2 lần vẫn không ra) / `Chưa có doanh số` (hồ sơ mở
  được nhưng khối Doanh số trống, KOC mới).
- **Số thô** (số món, % thời trang, view TB, GPM video) ghi gọn vào **Ghi chú
  (cột O)** dạng `57.580 món × 97,9% · 704 view × GPM 120,8K` để chủ shop kiểm
  được phép nhân — sheet không còn cột riêng cho chúng.

Không cần lấy tuổi 18–34, GPM tổng, Style kênh, "Có SP liên quan" nữa.

### Step 3: score (exact rubric) — BẢN 3 CỘT, chốt 01/12/2026

**Thay toàn bộ rubric cũ** (cộng tác, có SP liên quan, số đơn, GPM tổng, tuổi
18–34, style kênh). Tab **2.Chấm KOC** chỉ chứa KOC chấm từ 01/12/2026, STT từ
1; 374 KOC cũ nằm ở tab 9 (lưu trữ) và 234 dòng Book cũ đã đóng băng tĩnh —
**đừng xoá/chèn dòng Book 2–235** (RANK tab mới đếm tiếp từ 235). Lịch sử đề xuất, dữ liệu chạy thử, lý do
từng mốc: [references/bang-cham-diem-moi-de-xuat.md](references/bang-cham-diem-moi-de-xuat.md).

**Công thức tự tính K, M, N, P, Q, R** từ các chỉ số D–J (chữ cái theo tab
2.Chấm KOC sau khi xoá cột Cộng tác 04/12 — xem sheet-structure.md). Claude điền số liệu
(Step 4) rồi để công thức chấm, **không tự tính tổng điểm**. Cột K "Điểm thành
phần" hiện sẵn `Món 40 · Kênh 35 · Live +10 · Khách 15` để chủ shop đọc vì sao
ra điểm đó.

| Cột | Đạt | Tạm | Yếu |
|---|---|---|---|
| **1. Số món thời trang** = cột D (số món × % thời trang) | ≥1.000 → **40** | 300–999 → **20** | <300 → **0** |
| **2. Kênh bán hàng** = kênh mạnh hơn trong 2 kênh | Video ≥60K/video **hoặc** Live GPM ≥500K và ≥10 buổi → **35** | Video 20–60K/video **hoặc** có live chưa đạt → **20** | cả hai yếu → **5** |
| **2b. Có live** (G ≥ 1 buổi) | **+10** | | |
| **3. GMV mỗi khách** (H, nghìn) | ≥100K → **15** | 60–100K → **10** | <60K → **0** |

- DT/video (nghìn) = view TB × GPM video ÷ 1.000.
- Tổng 100. **DUYỆT khi M ≥ 60** (từ 60 trở lên — khác ngưỡng cũ `>60`).
- **% thời trang** = cộng % mọi dòng thời trang trên biểu đồ GMV theo hạng mục:
  Trang phục nam & đồ lót, Trang phục nữ & đồ lót, Phụ kiện thời trang, Giày
  dép, Hành lý & túi xách, Thời trang trẻ em, Thời trang Hồi giáo. "Khác" và
  Thể thao **không** tính.

**Ba trạng thái kết quả (cột N):**

| N | Khi nào | Nhắn KOC? | Lên Book? |
|---|---|---|---|
| `DUYỆT` | M ≥ 60 | không cần nhắn | ✅ G = `Chưa bấm duyệt mẫu` |
| `KHÔNG DUYỆT` | M < 60, hoặc Món thời trang = 0 (và % Khác < 30%) | ✅ "chọn hoàn tiền mẫu" | ❌ |
| `CHỜ ANH XEM` | J ≠ `Có số liệu` (KOC mới chưa có doanh số / không tìm được hồ sơ), **hoặc** Món thời trang = 0 nhưng % Khác (I) ≥ 30% (có thể đang che thời trang) | ❌ **KHÔNG nhắn gì** | ✅ G = `Chưa bấm duyệt mẫu` (D trên Book đã hiện `CHỜ ANH XEM` màu cam), cột O tab 2 ghi lý do |

Chủ shop chỉ xem **tab 3 Book**, nên mọi ca cần anh để mắt phải lên Book, và
anh quyết **ngay trên Book**: đổi cột G từ `Chưa bấm duyệt mẫu` sang **`Đã
duyệt`** (= duyệt) hoặc **`Đã từ chối`** (= từ chối), lý do không duyệt anh ghi
ở cột H `Ghi chú` (chốt 17/12/2026). Lượt sau, ở Bước 0, Claude
thấy dòng D = `CHỜ ANH XEM` mà G đã đổi → **ghi `DUYỆT` / `KHÔNG DUYỆT` vào cột L
tab 2.Chấm KOC** cho dòng đó (N đổi theo; dòng Book giữ nguyên vị trí nhờ cột R)
→ rồi nhắn KOC theo P mới (KHÔNG DUYỆT → tin hoàn tiền mẫu). Anh vẫn có thể gõ
thẳng cột L tab 2 nếu muốn, kết quả như nhau.

**⭐ KOC tốt** (định nghĩa chốt 01/12/2026): **M ≥ 85**, hoặc **live đạt chuẩn**
(F ≥ 500 và G ≥ 10). Đánh dấu ở cột O tab 2.Chấm KOC: `⭐ KOC tốt: {số món TT} món TT,
live {GPM}/{buổi} buổi, {DT/video}K/video` và liệt kê riêng trong báo Telegram
để anh cân nhắc add vào flash sale live / chăm sóc thêm.

Không còn cột "Cộng tác ≥80%" (chủ shop xoá 04/12/2026) → không lấy tần suất
đăng bài nữa, không còn tin nhắc lên bài tự động theo cờ. L (Ghi đè) để trống.
O (Ghi chú): luôn ghi số thô (`{số món} món × {%TT} · {view} view × GPM {GPM}K`);
thêm `Hạng mục GMV: …` (chép đủ tên + %) khi Món thời trang = 0 hoặc % Khác ≥
30%, để anh kiểm; đừng viết các chữ "hết hàng" / "sai giới tính" / "không phù
hợp" vào O (cột P dò các chữ đó để bật tin).

### Step 4: write to the sheet

**Always verify the next empty row with a fresh `get_values` read first**
(e.g. the last 5 rows of column A/C of **2.Chấm KOC**) — don't compute it from
memory or a stale row count. [feedback_gsheet_row_verification](../../shared/feedback_gsheet_row_verification.md)
A header row means `STT N` sits at spreadsheet row `N+1` (tab mới STT bắt đầu
từ 1 ngày 01/12/2026; STT 1 = thichmuasam124).

Tab **`2.Chấm KOC`** (bản gọn 04/12/2026). Write as plain values (dates as
`DD/MM/YYYY`, today's date) **một dải `A:J`** — 10 ô toàn manual, liền nhau:
- A STT · B ngày · C tên · D Món thời trang (số đã nhân) · E DT mỗi video nghìn
  (số đã tính) · F GPM LIVE nghìn (trống nếu không live) · G Số buổi LIVE (0 nếu
  không live) · H GMV/khách nghìn · I % Khác (thập phân vd `0.021`) · J Hồ sơ
  (đúng 1 trong 3 giá trị dropdown).
- `O` (Ghi chú): số thô + hạng mục GMV khi cần (xem Step 3). L để trống.
- Không ghi vào **A1** (ô tìm KOC của chủ shop).

⛔ **K, M, N, P, Q, R là công thức đã dựng sẵn tới dòng 3000 — TUYỆT ĐỐI không
ghi/đè**, và không ghi dải nào vượt quá J. Không tự tính điểm. Công thức nguyên
văn ở [references/sheet-structure.md](references/sheet-structure.md), chỉ dùng
để sửa khi bước kiểm phát hiện ô mất công thức.

### Step 5: message each one

Read `N` (Kết quả) and `P` (Cảnh báo xử lý) of tab 2.Chấm KOC after writing —
don't re-derive them, read what the formula produced. Match against the
**live** `inbox` tab content (don't paraphrase from memory, the shop
owner edits wording — current snapshot for reference only:
[references/inbox-templates.md](references/inbox-templates.md)):

| P column contains | inbox row to use |
|---|---|
| `Nhắn KOC chọn hoàn tiền mẫu` (i.e. `N` = KHÔNG DUYỆT) | "Nhắn KOC chọn hoàn tiền mẫu" |
| `Chờ chủ shop xem - KHÔNG nhắn KOC` (i.e. `N` = CHỜ ANH XEM) | **không nhắn gì**, chỉ ghi Book + báo Telegram |
| `Nhắn KOC đổi mẫu khác` / `Nhắn KOC chờ hàng` | matching inbox row (triggered by keywords typed into column O, not part of the normal new-KOC flow) |
| P is empty and N = DUYỆT | no message needed |

⛔ Cờ cũ `Rcm KOC thêm 1 sản phẩm` → tin "Báo KOC review thêm mẫu mới" **đã bỏ
từ 01/12/2026** (chủ shop chốt). Dòng ≤375 còn hiện cờ này thì **bỏ qua, không
nhắn**.

A row can carry **two flags joined by `" | "`** — send **both** messages as
separate chat bubbles in that case.

**Dòng CHỜ ANH XEM đã được anh quyết (lượt sau):** ở Bước 0 đọc Book, dòng nào
D = `CHỜ ANH XEM` mà G đã là `Đã duyệt` hoặc `Đã từ chối` → tìm dòng tab 2.Chấm
KOC theo tên (cột C), ghi L = `DUYỆT` / `KHÔNG DUYỆT` tương ứng, đọc lại P rồi
nhắn KOC theo P. Ngược lại, nếu anh gõ thẳng L ở tab 2 (D trên Book đã thành
DUYỆT / KHÔNG DUYỆT nhưng G còn `Chưa bấm duyệt mẫu`) → nhắn theo P, và nếu
KHÔNG DUYỆT thì đổi G sang `Đã từ chối` (DUYỆT thì giữ `Chưa bấm duyệt mẫu`). Ghi vào báo
Telegram "đã xử lý ca chờ: …".

### Step 6: for every DUYỆT **and CHỜ ANH XEM**, fill the Book row too

This is not optional, do it immediately after scoring, not just when
asked:
1. Read the new row's `Q` (RANK) value on tab 2.Chấm KOC → the matching Book
   row is `RANK + 1`. (Từ 01/12/2026 RANK đếm cả dòng CHỜ ANH XEM, và giữ chỗ
   kể cả khi anh ghi đè sang KHÔNG DUYỆT sau đó — cột R tab 2 lo việc này.)
   **Dòng CHỜ ANH XEM:** E/F điền SKU như thường, **G = `Chưa bấm duyệt mẫu`**
   (chốt 17/12/2026, bỏ giá trị `Chờ anh duyệt tay`; anh nhìn D màu cam là biết
   ca chờ), **cột O tab 2.Chấm KOC (Ghi chú)** ghi thêm lý do ngắn (cột H Book
   là chỗ ANH ghi, Claude không ghi vào đó): `Không tìm được hồ sơ` / `KOC mới, chưa
   có doanh số` / `Khác {T}%, thời trang 0% — hạng mục: …`.
   **Dòng ⭐ KOC tốt** (M ≥ 85 hoặc live đạt chuẩn): cột O tab 2 ghi thêm
   `⭐ KOC tốt: …` như Step 3.
2. Lấy SKU KOC xin (e.g. "Chất Lông-Shin, L") từ kết quả API đã đọc ở
   Step 1 — **không bấm mở từng dòng** trên "Yêu cầu hàng mẫu" (dễ bật
   CAPTCHA, sự cố 23/11/2026; xem mục "Chống bỏ dở giữa chừng" đầu Part 1).
3. Map it to the dropdown value in `'0.Danh mục SKU'!F2:F45` (e.g.
   `CL01 - Chất Lông-Shin`) and write that into Book columns **E and F**
   (same value in both — KOC asked for it, shop is sending exactly that).
4. Set Book column **G (Hành động)**: `Chưa bấm duyệt mẫu` cho cả DUYỆT lẫn
   CHỜ ANH XEM. Dropdown G có **4 giá trị** (chủ shop chốt 17/12/2026, thay
   bản 04/12): `Chưa bấm duyệt mẫu` / `Yêu cầu huỷ / Hết hạn` / `Đã duyệt` /
   `Đã từ chối`. Giá trị `Chờ anh duyệt tay` đã bỏ (anh không cần trạng thái
   riêng — cột D đã hiện CHỜ ANH XEM màu cam). **`Yêu cầu huỷ / Hết hạn`** là
   của Claude: khi ở Bước 0 thấy yêu cầu mẫu của một KOC đang `Chưa bấm duyệt
   mẫu` **không còn ở tab "Chờ xem xét"** mà nằm ở tab Đã huỷ / Hết hạn trên
   TikTok (KOC rút yêu cầu, hoặc quá hạn duyệt) → đổi G sang giá trị này, dòng
   tô xám, không nhắn gì thêm. Giá trị `Chờ KOC phản hồi thêm mẫu` đã bỏ từ 04/12.
   **Never leave G blank** — the shop owner wants an explicit value they
   can scan for, not an implied "blank = pending".
5. **(CHỐT 2026-11-16 — thay cho quy tắc copy-format bên dưới) KHÔNG cần copy
   format nữa; chỉ ghi GIÁ TRỊ vào đúng ô nhập.** Cả 2 tab đã được dựng sẵn
   (format + dropdown + công thức + luật tô màu) từ dòng 2 đến **dòng 3000**,
   nên dòng mới tự đúng format. Lý do: nhiều lần task chạy bỏ sót/làm hỏng
   bước copyPaste (9/11 dòng 83–93 mất công thức; 11/11 các dòng 147+ của
   Nhập KOC và 83+ của Book mất format/dropdown) → chủ shop phải nhờ sửa tay.
   Quy tắc ghi sau này:
   - **2.Chấm KOC**: chỉ ghi vào A:J (1 dải) và O khi cần. TUYỆT ĐỐI không
     ghi/đè K, M, N, P, Q, R (công thức đã có sẵn đến dòng 3000). Tìm "dòng trống
     tiếp theo" theo **cột C**, KHÔNG theo các cột công thức. KHÔNG dùng
     `append_values`/`appendCells`/`insertDimension` — dùng `update_values` với
     range cụ thể.
   - **Book**: chỉ ghi vào E, F, G. Không ghi vào A–D và không ghi gì từ cột I
     trở đi (đã xoá 04/12/2026). **Cột H `Ghi chú` là của chủ shop** (đổi tên từ
     `Cảnh báo` + bỏ công thức "Điền vào sổ kho" ngày 17/12/2026): anh ghi lý do
     từ chối vào đó — Claude **chỉ đọc, không ghi, không xoá**. Lý do anh ghi ở
     H là dữ liệu học luật chấm (xem
     [references/ra-soat-tu-choi-17-12-2026.md](references/ra-soat-tu-choi-17-12-2026.md)).
   - Màu Book: `Yêu cầu huỷ / Hết hạn` → cả dòng **xám** (17/12/2026, thay màu
     vàng của `Chờ anh duyệt tay` cũ); `Đã duyệt` xanh lá; `Đã từ chối` đỏ nhạt.
     Ca CHỜ ANH XEM nhận ra bằng chữ `CHỜ ANH XEM` màu cam ở cột D.
   - Ghi bằng `update_values` thì số/ngày phải đúng kiểu: ngày ghi dạng
     `DD/MM/YYYY`, % ghi dạng số thập phân (0.824) — format ô đã có sẵn.
   - **Sau khi ghi, kiểm 1 lần**: đọc lại dòng vừa ghi bằng `get_spreadsheet`
     (`includeGridData`, fields `dataValidation` + `userEnteredFormat.numberFormat`)
     — E/F/G của Book phải có dropdown, cột I của 2.Chấm KOC phải có `0.0%`,
     K/M/N của dòng vừa ghi phải có giá trị (công thức còn sống). Nếu thiếu: chạy lại copyPaste như mô tả cũ ở dưới (PASTE_FORMAT +
     PASTE_DATA_VALIDATION + PASTE_FORMULA) từ 1 dòng "chuẩn" phía trên.
   - **Gần hết chỗ dựng sẵn**: nếu dòng cần ghi > 2900, DỪNG và báo chủ shop
     để dựng thêm (copy dòng 3000 xuống tiếp) — đừng tự ghi vào vùng chưa có format.
   - **Tuyệt đối không xoá/chèn dòng, không "Clear formatting" trên 2 tab này.**
   - Màu Book (chốt 2026-11-16): `Hành động = "Đã duyệt"` → cả dòng xanh lá;
     `"Đã từ chối"` → cả dòng đỏ nhạt (chốt 23/11/2026); mọi trạng thái
     khác → trắng, không tô. Đừng thêm luật tô vàng/xám lại.

   *(Phần dưới đây là cách sửa cũ — chỉ dùng khi bước kiểm ở trên phát hiện thiếu.)*

   **Copy the whole row's formatting from the row directly above it** —
   a plain value-write into a fresh row does NOT inherit the sheet's
   borders, background, font, or dropdowns, and leaves the row looking
   visibly broken (no grid lines, "Đã duyệt" rendered as plain black text
   instead of bold navy, no dropdown arrow on E/F/G). This happened for
   real (2026-10-19, rows for taothao2410/qnud_/huyhoanggg999) and had to
   be fixed after the fact — do it as part of writing the row, not as a
   follow-up cleanup. Use the Sheets API directly (`update_spreadsheet`
   batchUpdate), **two separate `copyPaste` requests**, source = the row
   immediately above (same sheet, `sheetId` 1952146322), destination =
   the new row(s), columns A–H (index 0–8):
   - `pasteType: "PASTE_NORMAL"` on **columns A–D (index 0–3)** as a
     *third* request — **PASTE_FORMAT does NOT copy formulas**, and
     columns A/B/C/D in the Book tab are formula-driven (ROW()-1 lookup
     into 2.Nhập KOC via RANK). Without this step, A/B/C/D remain empty
     and the KOC name won't show up. Confirmed real sự cố 2026-11-09:
     dòng 83–93 missing formulas, fixed manually by copyPaste PASTE_NORMAL
     cols 0–3 from row above. (Cột H không còn công thức từ 17/12/2026 —
     đừng paste gì vào H, đó là ô Ghi chú của chủ shop.)
   - `pasteType: "PASTE_FORMAT"` next — carries borders, background,
     font, alignment, and (usually) the plain-list dropdown on column G.
   - `pasteType: "PASTE_DATA_VALIDATION"` on **columns E–F specifically**
     (index 4–6) as a *second*, separate request — `PASTE_FORMAT` alone
     does **not** reliably carry over the multi-select "chip" dropdown
     on E/F (`ONE_OF_RANGE` sourced from `'0.Danh mục SKU'!$F$2:$F$45`,
     `customUiMode: "CHIP"`, `allowMultipleSelections: true`); without
     this second pass E/F end up as plain text cells with no dropdown at
     all, which is the exact defect the shop owner flagged. Don't try to
     hand-build this validation rule with `setDataValidation` instead of
     copying it — the API rejects `allowMultipleSelections: true` on a
     `ONE_OF_RANGE` condition set that way (`BooleanCondition is not
     expected to allow multiple selections for ConditionTypes that are
     not ONE_OF_LIST`), even though the exact same shape is valid when
     it arrives via `copyPaste`. Copying is the only way that works.
   After both requests, spot-check with `get_spreadsheet`
   (`includeGridData: true`, `fields: ["sheets.data.rowData.values.dataValidation"]`)
   on the new row's E:F range and confirm `customUiMode` reads `"CHIP"`
   with `allowMultipleSelections: true` — not `"ARROW"`.

## Part 2 — "Thêm/đổi mẫu" follow-up (separate trigger)

Triggered later, when the shop owner says something like "a duyệt rồi
e" / "đã bấm xong" about a specific KOC. This is **not** part of the
Part 1 loop — do this only when explicitly told a specific approval just
happened, and confirm which KOC if it's ambiguous (don't guess from
whoever's topical).

Lưu ý 01/12/2026: Claude **không còn chủ động mời KOC thêm mẫu** ở Part 1, nên
"thêm/đổi mẫu" từ nay chỉ xảy ra khi **chính chủ shop** đề nghị với KOC. Phần
còn lại của Part 2 giữ nguyên.

1. **Confirm the approval actually landed** — check
   "Yêu cầu hàng mẫu" → "Sẵn sàng vận chuyển". There's a real delay
   (observed: several minutes) between the shop owner clicking "Chấp
   thuận" and the request leaving "Chờ xem xét" — if it's not there yet,
   say so and offer to recheck shortly instead of concluding nothing
   happened.
2. **Find the real order** on `seller-vn.tiktok.com/order?tab=to_ship` —
   open "Bộ lọc", put the KOC's exact TikTok username into **"Tên người
   dùng của khách hàng"** (this matches the real username even though the
   UI displays it masked like `d******v`). Much faster and more reliable
   than trying to match masked characters + SKU by hand.
3. **Compare Book columns E vs F for that row.** If they're identical,
   nothing to note — just flip Book G to `Đã duyệt` and stop. If they
   differ (KOC confirmed an addition or swap), continue:
4. Open the order → **"Thao tác khác" → "Thêm lưu ý"**. Note format
   (chốt 2026-10-08, **100-character limit**):
   `"{item name} + {item name} (giữ nguyên size)"` — **list the items in
   column F** (what's actually being sent), **plain pattern names only,
   no SKU code** (not `CL01 - Chất Lông-Shin`, just `Chất Lông-Shin`),
   joined by `" + "` when there's more than one. Screenshot before
   clicking OK — the first character of the note has dropped silently
   more than once.
5. **Log the same note to Sổ Kho** — insert into Supabase
   `warehouse_notices` (see [sokho-pyjama-supabase-tables](../daily-warehouse-report/references/reference_sokho_pyjama_tables.md) for the
   URL/key): `category: "thong_bao_chung"`, `order_code` = the TikTok
   order ID, `content`: prefix with the KOC's name for easy search, e.g.
   `"KOC {username} thêm mẫu: {same note text}"` (xem `.claude/shared/notice_naming.md`).
6. Flip Book column G to `Đã duyệt`.

## Part 3 — Ad-hoc KOC order straight on Sapo (real stock deduction)

Separate trigger again: the shop owner pastes a KOC's info directly
(name, "mẫu: {chiều cao}-{cân nặng}" or a size already picked, phone,
address) and says something like "tạo đơn gửi koc cho a... trên sapo...
vì trên sapo trừ kho thật" — this skips the whole TikTok
affiliate-request flow above entirely (no sheet row, no Book row, no
TikTok chat message) and goes straight to creating a real sales order so
the warehouse's real stock count drops. Chốt 2026-10-20.

**Chủ shop chốt lại 25/11/2026 ("quan trọng"): đơn gửi mẫu KOC LUÔN tạo qua
Sapo** — kể cả khi chủ shop chỉ nói "gửi cho KOC này mẫu X" mà không nhắc
chữ "sapo" — vì hàng mẫu phải trừ tồn kho thật. Không tạo thẳng trên SPX
(SPX trực tiếp chỉ dành cho **gửi bù**, vì đơn gốc trên sàn đã trừ kho rồi).
Bảng đối chiếu: [notice_naming.md](../../shared/notice_naming.md) mục đầu.

**Login**: `https://sometime-official.mysapo.net/admin/dashboard` — on
this machine, already signed in on the Windows Chrome profile named
**"Minh"** (not the two Chrome profiles used for TikTok/Shopee — see
[reference_chrome_browsers](../../shared/reference_chrome_browsers.md), which needs updating to add this as a
third mapped profile next time it's touched). If that profile isn't
connected to Claude in Chrome, ask the shop owner to log in there rather
than entering credentials yourself.

**Steps**:
1. `Bán hàng → Đơn hàng → Danh sách đơn hàng → Tạo đơn hàng`.
2. Add each product by SKU search (`CL01-L`, `CL06-L`, etc. — faster and
   less ambiguous than typing the Vietnamese name, which returns combos
   too). Qty stays 1 per SKU unless told otherwise.
3. **Thêm giảm giá → Thêm giảm giá thủ công cho đơn hàng → loại "%" →
   100** (reason: `"Mẫu KOC - <tên KOC>"`) — this is a free sample, not a
   real sale; it must zero the Thành tiền, not just lower it.
4. Add the customer: search by name first — almost always not found
   (first-time recipient), so **Thêm mới khách hàng**. Split the pasted
   full name into Họ / Tên (Vietnamese convention: everything but the
   last word → Họ). Phone goes in with the `+84` prefix auto-applied.
5. Address: toggle **"Địa chỉ mới" ON** (2-tier Tỉnh/Thành phố +
   Phường/Xã, matches the current administrative reform — same thing
   SPX's own address picker needs, see `resend-missing-item`'s SPX
   address notes) rather than leaving the legacy 3-tier toggle off. Put
   the building/apartment detail (e.g.
   `"(3208A) S302 Vinsmart"`) in "Địa chỉ cụ thể" — don't put the ward
   name there too, it's already captured by the Phường/Xã field.
6. Ghi chú (top-level order note, not the address one): đúng mẫu
   `"Gửi KOC - <tên KOC>"` — chỉ vậy, không thêm chiều cao/cân nặng
   (chủ shop chốt 2026-10-20).
7. **Nguồn đơn**: there's no built-in "KOC" source in the dropdown, and
   creating a custom one navigates away from the draft and loses
   everything filled in so far — skip it, leave Nguồn đơn blank, rely on
   the Ghi chú instead. (Chưa thử "Tùy chỉnh nguồn" ở **đơn đã lưu** — có
   thể làm được sau khi tạo xong, chưa xác nhận.)
8. Scroll to **Giao hàng**: Tiền thu hộ COD stays `0` (already free).
   Khối lượng defaults to a tiny placeholder (10g) — bump it to something
   realistic for the item count (e.g. `600` for 2 quần nỉ) so SPX doesn't
   mis-rate it. Pick the **SPX** carrier card (usually pre-ranked as a
   "gợi ý") and its "Chuẩn" service tier; leave "Shop trả" phí vận
   chuyển.
9. Click **"Tạo đơn và giao hàng"** (not "Lưu nháp") — this is the real,
   stock-deducting submit, so treat it with the same confirm-before-send
   care as `resend-missing-item`'s SPX hard rule: show the filled summary
   and wait for an explicit "ok" first.
10. After creation, the order detail page shows **"Phiếu giao hàng" →
    "In phiếu giao hàng"** — click it. This silently downloads a PDF to
    `~/Downloads` (random hex filename, same pattern as the SPX-direct
    flow in `resend-missing-item` Step 4) rather than opening a new
    preview tab; match by newest-mtime, not by a tab that never appears.
    (Từ 25/11/2026 nút này có lúc mở hộp thoại in của Chrome làm treo tab —
    cách xử lý ở `.claude/shared/notice_naming.md`.)
    **Vận đơn mẫu SPX in được ngay trong Sapo (chủ shop chốt 30/11/2026):**
    trên trang chi tiết phiếu giao hàng, **"Thao tác khác ▾" → "In vận đơn
    Shopee Express"** ra đúng tem SPX (logo SPX, mã vạch `SPXVN…`, mã phân
    tuyến, QR, "ĐƠN NGOÀI SÀN") — khác với "In phiếu" (phiếu mẫu Sapo). Cần
    tem SPX cho kho thì lấy ở đây, không phải sang `spx.vn`. Chi tiết + lưu ý
    hộp thoại in: mục "Sapo in được VẬN ĐƠN THEO MẪU SHOPEE EXPRESS" trong
    [notice_naming.md](../../shared/notice_naming.md).
11. Log it to Sổ Kho so the packing staff doesn't have to hunt for it the
    next day — **this step is not optional even though the shop owner
    didn't explicitly ask the first time**; they asked for it after the
    fact and want it done by default from now on:
    - Copy the PDF into the scratchpad with a clear name
      (`<mã_vận_đơn>_koc_<tên_KOC_không_dấu>.pdf`).
    - Upload it to the Supabase Storage bucket `notices-pdf` (same
      curl pattern as `resend-missing-item` Step 4; anon key in
      `so-van-hanh-pwa/init.js`).
    - Insert into `warehouse_notices`: `category: "thong_bao_chung"`,
      `order_code` = the SPX mã vận đơn (not the Sapo #order number),
      `content` = `"Gửi KOC - <tên KOC> - <SL> Quần <tên phân loại> <size> +
      <SL> Quần <tên phân loại> <size> - đơn Sapo #<mã đơn Sapo>"`, vd
      `"Gửi KOC - Hoàng Trung Thảo - 1 Quần Chất Lông-Shin L + 1 Quần Chất
      Lông-Shin 02 L - đơn Sapo #28463"` (chuẩn:
      `.claude/shared/notice_naming.md`), `pdf_path` = the exact
      filename just uploaded, `done: false`.
    - **PDF lấy ngay trong Sapo** (phiếu giao hàng ở bước 10 — có logo SPX
      Express, mã vận đơn, người nhận KOC, mã đơn #<Sapo>), không lấy từ SPX.
      **Trước khi upload, đọc PDF**: mã vận đơn + người nhận trên phiếu
      phải đúng đơn KOC này. Đừng lấy "PDF mới nhất" trong Downloads mù
      quáng — 2026-10-20 đã upload nhầm nhãn gửi bù vào đơn KOC.
    - `SendUserFile` the PDF to the shop owner too, same as the SPX
      direct-resend flow — they asked for this specifically so staff
      "đỡ phải tìm" the next morning.

## Operating quirks (read before you hit something weird)

- **Search box drops the first keystroke** fairly often (on both
  `affiliate.tiktok.com/affiliate/creator` and the sample-request page's
  per-row search). Click the box, type, and if the first attempt's
  results don't include your query text, just click-and-retype once more
  — don't troubleshoot further than that.
- **Near-duplicate usernames.** `find` on the query often returns the
  exact match plus several lookalikes (`lincutiqa`, `lincutique`, ...).
  Always check the match label says "Exact match" and prefer the one in
  the **table row**, not the dropdown-menu suggestion, before clicking.
- **Chat panel sometimes won't open to the right thread** on the first
  click of the chat icon — especially for a creator you've never
  messaged before. If the right-hand panel still shows a *different*
  person's message history after clicking, **reload the creator detail
  page URL and click the chat icon again** (sometimes needs two clicks).
  Before typing, confirm you're in the right thread by checking the
  preview text in the left "Gần đây nhất" list matches what's shown on
  the right — the contact you just opened does **not** always jump to
  the top of that list, so don't use list position as your only check.
- **Screenshot before every send.** The `type` action has dropped the
  leading character of a message more than once (e.g. `CL01` → `L01`).
  Check the character counter and the visible text before clicking Gửi
  or OK on any note/message dialog.
- **CAPTCHA** ("Xác minh để tiếp tục", jigsaw piece) can appear on
  Seller Center pages. Never attempt to solve it — tell the shop owner
  it showed up and wait for them to clear it.
- **Duplicate-scoring guard**: before writing a new STT row, you've
  already deduped against column C in Step 1 — but if a KOC shows
  multiple "yêu cầu" (requests) in the list, that's normal (they can
  re-request after rejection/expiry) and doesn't by itself mean a new
  score is needed; only score once per creator unless the shop owner
  says otherwise.

## Part 3 — theo dõi KOC đã lên bài chưa + hiệu quả

⛔ **04/12/2026: chủ shop xoá cột I–U của tab "3.Quản lý Book"** — thay cho khối
theo dõi chốt 28/10. **Không ghi số liệu hiệu quả / ghi chú vào Book nữa.**
[references/koc-post-tracking.md](references/koc-post-tracking.md) chỉ còn giá
trị tham khảo (nguồn số trên TikTok).

Phần đẩy lên web Sổ Vận Hành thành tab **"Chấm điểm KOC"** (chốt 28/10:
PC ghi Supabase → web chỉ đọc, gộp kỳ theo ngày đăng, có cả LIVE): xem
[references/koc-dashboard-spec.md](references/koc-dashboard-spec.md).

Chiến lược phân nhóm VIP/Thường để giữ chân KOC + bảng đối chiếu với đúng công cụ hoa hồng/ưu đãi thật trên TikTok Affiliate Center (chốt 29–30/10, bao gồm cái nào không tồn tại / đang khoá): xem [references/koc-retention-strategy.md](references/koc-retention-strategy.md).

⚠️ **Mức hoa hồng đang áp (chốt 30/11/2026) — đọc trước khi trả lời bất kỳ KOC
nào hỏi về %:** tiêu chuẩn **9%** toàn shop; **riêng Quần Lông (CL01–CL14) có
bậc thang 9% → 10% từ đơn thứ 101** của mỗi KOC (combo CB-CL **không** có bậc
thang); QC cửa hàng **3%**; hoa hồng
mục tiêu **10%** chỉ cho KOC GMV >30tr/tháng. **Mẫu câu trả lời KOC xin thêm %**
nằm ở cuối mục "Hoa hồng bậc thang" trong
[references/koc-retention-strategy.md](references/koc-retention-strategy.md) —
không tự hứa mức cao hơn.

## Report back

End with a short summary (Telegram), gom **3 nhóm** (chốt 01/12/2026):

1. **DUYỆT** — tên + điểm, đã nhắn gì, dòng Book nào.
2. **CHỜ ANH XEM** — tên + lý do (`không tìm được hồ sơ` / `chưa có doanh số` /
   `Khác {T}%, thời trang 0%`) + dòng Book. Nhắc anh: trên Book đổi Hành động
   sang `Đã duyệt` hoặc `Đã từ chối` (lý do ghi cột H Ghi chú), lượt sau Claude
   nhắn KOC giúp.
3. **⭐ KOC tốt** — tên + 1 dòng số liệu (món TT, live GPM/buổi, DT/video).

Rồi KHÔNG DUYỆT (tên + điểm, đã nhắn hoàn tiền mẫu). KOC nào % thời trang = 0
ghi kèm các hạng mục GMV đã đọc. If any step above was skipped (CAPTCHA, chưa
nhắn ai), say so explicitly rather than reporting a clean sweep.

## Part 4 — Chủ động tìm & mời KOC mới (outreach, chốt 05/12/2026)

**Lý do có mục này:** Part 1 chỉ chấm KOC **tự đến** xin mẫu. Chủ shop muốn
thêm chiều ngược lại — Claude chủ động lên trang "Tìm nhà sáng tạo" của TikTok
Affiliate Center, chấm những KOC phù hợp quần lông bằng **đúng rubric đời mới**
(dòng ≥376 cũ / từ 01/12 trên tab "2.Chấm KOC"), ghi vào **sheet riêng** (không
chung với KOC tự đến), để chủ shop **duyệt tay từng người** trước khi Claude
gửi lời mời hợp tác mục tiêu.

**Tách bạch với Part 1:** chạy **sau khi Part 1 xong hẳn**, lỗi ở Part 4 (vd
CAPTCHA, hết hạn mức) chỉ báo riêng trong Telegram, không được làm hỏng hay
làm chậm việc chấm KOC xin mẫu.

**Chốt với chủ shop 05/12/2026:**
- Hoa hồng mời: **9% như hiện tại** (không tăng để hút KOC mới).
- **Chưa kèm mẫu free** trong lời mời — chạy ổn hệ thống chấm/ghi sheet trước,
  mẫu free tính sau.
- Ngưỡng điểm rubric: **≥85 điểm** (cao hơn ngưỡng 60 của Part 1, vì mục tiêu
  là "doanh số + độ phù hợp" khi chủ động mời, không phải chỉ đủ điều kiện gửi
  mẫu free).
- Chạy **cùng khung giờ** với lượt chấm KOC 4h sáng (nối tiếp, không phải lịch
  riêng).
- Mục tiêu: quét ra tới khi đủ **20 KOC đạt đủ điều kiện** mỗi lượt (không phải
  20 KOC bất kỳ — dừng sớm hơn nếu quét hết trang phù hợp).

**Chốt thêm 05/12/2026 (sau khi xem 2 KOC chạy thử không hợp phong cách kênh)
— SIẾT LẠI thành 3 CỬA, phải đạt ĐỦ CẢ 3 mới được ghi vào sheet (không ghi
KOC KHÔNG đạt, kể cả KHÔNG DUYỆT lẫn CHỜ ANH XEM — khác hẳn Part 1, nơi mọi
KOC xin mẫu đều phải ghi vào tab 2 dù đạt hay không):**

1. **Điểm rubric ≥85** (công thức M, như trên).
2. **Khán giả 18-24 tuổi phải là nhóm đông nhất** trong 5 nhóm tuổi (18-24 /
   25-34 / 35-44 / 45-54 / 55+) ở khối "Người theo dõi" trên hồ sơ — so trực
   tiếp %, không cần ngưỡng tối thiểu, chỉ cần 18-24 cao hơn cả 4 nhóm còn lại.
3. **Có ít nhất 1 video ở khối "Video ví dụ" cho thấy người mặc sản phẩm lên
   người** (outfit/try-on) — loại kênh chỉ quay sản phẩm đặt bàn, treo móc,
   hoặc mannequin không có người mặc. Xem bằng cách zoom ảnh đại diện video
   (`computer` action `zoom`) hoặc mở link video nếu ảnh đại diện không rõ.

KOC thiếu dữ liệu để xác minh cửa 2/3 (hồ sơ ẩn demographics, hoặc không có
video mẫu nào hiển thị) → **bỏ qua, không ghi**, không đoán.

⚠️ **Về nội dung do AI tạo (chốt 05/12/2026, KHÔNG phải cửa loại tự động):**
chủ shop hỏi liệu Claude xác minh được kênh có phải do AI tạo video (không
phải người thật) hay không. Claude **không đảm bảo xác minh được chắc chắn**
— chỉ làm best-effort: nhìn kỹ ảnh đại diện/video tìm dấu hiệu bất thường (da
quá mịn giả, tay/ngón biến dạng, ánh sáng không nhất quán, nền lặp y hệt giữa
nhiều video). Nghi ngờ thì ghi lý do cụ thể vào cột "Nghi ngờ AI-gen" để chủ
shop tự xem video quyết định — **không tự loại KOC chỉ vì nghi ngờ**, vì không
chắc chắn và dễ bỏ sót KOC thật.

**Sheet riêng:** tab mới **"4.Tìm KOC"** (sheetId `1014644964`), KHÔNG ghi
chung với tab "2.Chấm KOC" — lý do: KOC ở tab 2 tự rơi vào tab "3.Quản lý Book"
qua RANK và kéo theo luồng "chưa bấm duyệt mẫu", trong khi KOC ở Part 4 chưa hề
xin mẫu gì, không nên lẫn vào Book. Cấu trúc cột A–R, **mô phỏng lại rubric của
tab 2 nhưng KHÔNG nối Book/RANK** (không có cột Q/R như tab 2):

| Col | Name | Type |
|---|---|---|
| A | STT | manual |
| B | Ngày tìm KOC | manual `DD/MM/YYYY` |
| C | Tên KOC | manual — cột dedupe |
| D | Link kênh | manual, link `affiliate/creator/detail?cid=...` |
| E | Món thời trang (số món × % thời trang) | manual, Claude tự tính |
| F | DT mỗi video (nghìn) (view TB × GPM video ÷ 1000) | manual, Claude tự tính |
| G | GPM LIVE (nghìn) | manual, 0 nếu không live |
| H | Số buổi LIVE | manual, 0 nếu không live |
| I | GMV/khách (nghìn) | manual — ⚠️ xem mục "Vướng mắc" dưới |
| J | % Khác (GMV) | manual, fraction 0–1 |
| K | Hồ sơ | dropdown `Có số liệu`/`Không tìm được hồ sơ`/`Chưa có doanh số` |
| **L** | Điểm thành phần | **formula**, text, giống hệt logic tab 2 cột K |
| **M** | Tổng điểm | **formula**, giống hệt logic tab 2 cột M |
| **N** | Kết quả (DUYỆT từ 85đ) | **formula** — `=IF(C="";""; IF(hồ sơ thiếu;"CHỜ ANH XEM"; IF(M>=85;"DUYỆT";"KHÔNG DUYỆT")))` — **ngưỡng 85, khác tab 2 (ngưỡng 60)** |
| O | Tuổi 18-24 đông nhất? | dropdown `Có`/`Không` — **cửa 2**, Claude tự xác minh trước khi quyết định có ghi dòng này không (chỉ ghi khi = `Có`) |
| P | Video có mẫu mặc lên? | dropdown `Có`/`Không` — **cửa 3**, tương tự (chỉ ghi khi = `Có`) |
| Q | Nghi ngờ AI-gen | manual, để trống nếu ổn — ghi lý do cụ thể nếu nghi ngờ, KHÔNG phải cửa loại, chỉ để chủ shop tham khảo |
| R | Ghi chú | manual — số thô để kiểm + ghi rõ khi phải suy đoán (xem dưới) |
| **S** | Anh duyệt (Mời / Bỏ) | dropdown — **chủ shop điền**, Claude không tự set |
| T | Ngày gửi lời mời | manual — Claude ghi sau khi gửi lời mời thật |
| U | Ghi chú lời mời | manual |

**Quan trọng: cột O và P đã LÀ 2 trong 3 cửa lọc** (xem mục chốt 05/12/2026
phía trên) — một dòng chỉ được ghi vào sheet khi cả 3 cửa đều đạt (M≥85, O=Có,
P=Có). Không ghi dòng nào thiếu 1 trong 3.

Công thức L/M/N đã nhân xuống tới **dòng 500** bằng `copyPaste PASTE_FORMULA`
(đủ dùng ~25 ngày ở nhịp 20 KOC/ngày — hết thì nhân thêm, không viết tay).
Dropdown K/P dùng `setDataValidation` trực tiếp (không cần copy từ đâu, vì đây
là `ONE_OF_LIST` đơn giản, không phải multi-select chip).

### Luồng mỗi lượt chạy (thứ tự bắt buộc)

1. **Dọn việc dở lượt trước** — đọc tab "4.Tìm KOC" cột S, dòng nào = `Mời` mà
   cột T còn trống → gửi lời mời Cộng tác mục tiêu cho người đó trước (xem
   "Gửi lời mời" dưới), ghi ngày vào T.
2. **Tìm KOC mới** — vào `affiliate.tiktok.com/affiliate/creator` (menu
   "Khám phá các nhà sáng tạo" → "Tìm nhà sáng tạo"), lọc **Hạng mục sản phẩm
   = Trang phục nữ & đồ lót**, tick **"Chưa mời trong 90 ngày qua"**. Đọc
   `get_page_text` lấy danh sách (tên, GMV, số món, view TB — đủ lọc sơ bộ),
   bấm "Mời" trên từng dòng để mở hồ sơ chi tiết (hoặc mở link
   `affiliate/creator/detail?cid=...`) lấy đủ số liệu chấm: Số món bán ra, %
   theo hạng mục (đọc ở khối "GMV theo hạng mục sản phẩm" — nếu không thấy %
   trong `get_page_text`, **resize cửa sổ rộng ra trước** vì bảng chú thích dễ
   bị cắt ở màn hẹp), GPM video, Lượt xem video trung bình, GPM LIVE, Buổi
   LIVE, GMV/khách, **% theo nhóm tuổi ở khối "Người theo dõi"** (cửa 2), và
   **lướt qua "Video ví dụ"** xem có cảnh mặc đồ lên người không (cửa 3).
3. **Dedupe trước khi ghi**: bỏ qua KOC đã có ở cột C tab "2.Chấm KOC", cột C
   tab "9.Nhập KOC (cũ, dừng 4/12/2026)", **và** cột C tab "4.Tìm KOC" (đọc hết
   3 cột này trước khi quét để không ghi trùng).
4. **Xét đủ 3 cửa trước khi quyết định ghi** (xem mục chốt 05/12/2026 ở trên:
   M≥85, tuổi 18-24 đông nhất, có video mặc đồ). **Thiếu 1 trong 3 → bỏ qua
   hẳn, không ghi dòng nào cho KOC đó** — khác Part 1, nơi mọi KOC xin mẫu đều
   phải có mặt trong tab dù đạt hay không.
5. **Chỉ KOC đạt đủ 3 cửa mới ghi** A:K + O:Q như Step 6 của Part 1 (tự nhân
   Món thời trang = số món × %TT, DT mỗi video = view TB × GPM video ÷ 1000;
   O/P ghi `Có`/`Có`; Q để trống trừ khi nghi ngờ AI-gen). Ghi số thô vào R
   để kiểm.
6. Dừng khi đủ **20 dòng đạt đủ 3 cửa** trong lượt, hoặc hết trang kết quả phù hợp.
7. Báo Telegram: số KOC đã quét, số đạt đủ 3 cửa (tên rút gọn), số bị loại vì
   thiếu cửa nào (gộp số, không cần liệt kê từng người), số lời mời đã gửi ở
   bước 1, nhắc chủ shop vào tab "4.Tìm KOC" điền cột S cho các dòng mới.

### GMV/khách hiển thị dạng khoảng — CHỐT 10/12/2026: lấy cận trên

Trang hồ sơ nhà sáng tạo (`affiliate/creator/detail`) hiển thị **"GMV từ mỗi
khách hàng"** là một **KHOẢNG** (vd `0₫-130,4K₫` hoặc `130,4K₫-260,9K₫`), KHÔNG
phải một số điểm như cột GMV/khách KOC tự đến (tab 2) vốn lấy từ số liệu thật
sau khi đã cộng tác. Hai KOC chạy thử (05/12/2026):

- `hoakhenh26`: khoảng 0–130,4K. Lấy cận dưới (0) → Khách 0đ → Tổng 60đ → KHÔNG
  DUYỆT. Lấy cận trên (130,4) → Khách 15đ → Tổng 75đ → **vẫn KHÔNG DUYỆT** (ngưỡng
  85). May là trường hợp này không đổi kết quả dù chọn đầu nào.
- `huongtrancamau`: khoảng 130,4K–260,9K, cả 2 đầu đều ≥100 → Khách luôn 15đ,
  không ảnh hưởng. Tổng 90đ → DUYỆT.

**Chủ shop chốt 10/12/2026: dùng cận trên của khoảng** làm số ghi vào cột I
(thay cho "tạm lấy trung điểm" trước đó) — lý do: cận trên là mức GMV/khách
*tốt nhất* mà kênh đó đã từng đạt trong khoảng hiển thị, phù hợp tinh thần
Part 4 là chủ động đi mời KOC có tiềm năng, nên ưu tiên không bỏ sót người có
thể đạt ngưỡng cao. Luôn ghi rõ khoảng gốc + cận trên đã lấy vào cột R để chủ
shop kiểm lại.

**05/12/2026 — đã xoá 2 dòng chạy thử khỏi sheet.** Sau khi chủ shop siết
thêm cửa 2 (tuổi 18-24) cùng ngày, soát lại 2 KOC chạy thử ban đầu
(`hoakhenh26`, `huongtrancamau`) thì **cả 2 đều KHÔNG đạt cửa 2** —
`hoakhenh26` nhóm đông nhất là 35-44 (37,3%, 18-24 chỉ 7,6%); `huongtrancamau`
nhóm đông nhất là 25-34 (45,9%, 18-24 chỉ 21,6%). Đã xoá cả 2 dòng (A2:K3 +
O2:U3) — sheet hiện trống, đúng tinh thần "chỉ ghi KOC đạt đủ điều kiện".

### Mẹo quét nhanh hơn + các kiểu bị loại ở cửa 3 (chốt 11/12/2026)

Lượt chạy thử 20 KOC đầu tiên (11/12/2026, theo yêu cầu chủ shop "lên danh
sách thử 20 koc đi") rút ra mấy điều sau, áp dụng cho mọi lượt chạy sau:

**Mẹo lọc nhanh cửa 2 ngay từ danh sách, chưa cần mở hồ sơ:** dòng rút gọn ở
trang "Tìm nhà sáng tạo" (vd `109,5K, Nam 47%, 18-24`) đã hiện sẵn **nhóm tuổi
đông nhất** của kênh đó ngay sau %giới tính — tin được, khớp với số liệu đầy
đủ khi mở hồ sơ. Chỉ cần mở hồ sơ đầy đủ (tốn thời gian hơn) với KOC nào dòng
rút gọn ghi đúng `18-24`; các dòng ghi `25-34`/`35-44`/... bỏ qua luôn, khỏi
mất công mở — cửa 2 chắc chắn không đạt.

**Các kiểu hay gặp ở cửa 3 (có mẫu mặc lên người) khiến KOC đạt cửa 1+2 vẫn bị
loại** — xem kỹ cả 3 thumbnail bằng `zoom`, đừng chỉ nhìn 1 cái:
- Hàng **treo trên móc/giá quần áo**, tay chỉ cầm hoặc chỉ vào, không ai mặc
  (vd `trongtrung05062002`, `taothao2410`).
- Phụ kiện/đồ vật chỉ **cầm trên tay để quay cận** (cà vạt, dây chuyền, đồ
  chơi...), không phải mặc lên người (vd `tungtam.review`).
- Sản phẩm đặt trên bàn/mannequin, không có người (vd `banhangcotam01` —
  video ban đầu `get_page_text` đọc ra rỗng vì trang chưa load xong, phải
  `wait` + chụp lại rồi đọc lại mới thấy đúng là có số liệu, không phải "chưa
  có doanh số").

**Kênh quá ít follower có thể thiếu hẳn khối "Người theo dõi"** (vd
`jiet_riviu`, 3,4K follower) — không có %giới tính/tuổi để kiểm cửa 2 →
**bỏ qua vì thiếu dữ liệu**, không đoán, giống quy tắc đã có ở trên.

**+10 điểm "có live" chỉ cần ≥1 buổi, KHÔNG cần ≥10 buổi** — cột M công thức
tự tính, đã đúng theo bảng rubric ở trên (`2b. Có live (G ≥ 1 buổi) → +10`,
tách biệt hẳn với ngưỡng "35đ kênh" ở dòng 2 vốn mới cần ≥10 buổi). Lượt
11/12/2026 có 2 KOC chỉ live 1–2 buổi vẫn được cộng +10 — đúng công thức, một
số ghi chú thủ công (cột R) ở vài dòng từng nhầm là "buổi <10 nên không cộng",
đã sửa lại cho khớp — khi tính tay nhớ chỉ nhìn cột G/H này, đừng áp nhầm
ngưỡng ≥10 buổi của cửa "kênh bán hàng 35đ" sang đây.

### Gửi lời mời — ĐÃ DÒ XONG form (05/12/2026), VẪN CHƯA BẤM GỬI THẬT

Bấm "Mời" trên một dòng ở "Tìm nhà sáng tạo" (hoặc nút "Mời" trên trang chi
tiết hồ sơ) mở modal **"Mời @{username} để cộng tác"**, có sẵn 2 tab:

- **"Đang diễn ra"** — danh sách các lời mời Cộng tác mục tiêu **đã có sẵn**,
  tick chọn 1 cái rồi bấm "Mời" ở cuối modal là **thêm luôn creator này vào
  lời mời đó** (không phải tạo lời mời mới, không phải nhập lại SKU/hoa hồng).
- **"Tạo lời mời mới"** — làm từ đầu, chỉ dùng khi không có sẵn lời mời phù hợp.

**Phát hiện quan trọng: chủ shop ĐÃ CÓ SẴN lời mời tên "Quần lông 9%"**
(`invitation_id=7714234618759022337`, link
`affiliate/collaboration/target-invitation/detail?invitation_id=7714234618759022337`),
tạo từ trước, **hiệu lực tới 31/8/2027**. Chi tiết:

- Sản phẩm gắn sẵn: **"Quần Chất Lông 2 Mặt Hoạt Hình Shin Cậu Bé Bút Chì
  Sometime Ống Rộng Có Túi Mặc Ở Nhà Siêu Ấm"** (ID `1733705750182134930`,
  169.000₫) — **chỉ 1 mẫu**, hoa hồng tiêu chuẩn 9% + Quảng cáo cửa hàng
  **2,00%**.
- Tài khoản Zalo liên hệ: `(+84) 0988884610`.
- Nội dung lời mời soạn sẵn ghi "quần caro" (chữ cũ copy nhầm từ lời mời
  khác) — chủ shop sẽ tự sửa trên TikTok, Claude không tự sửa nội dung lời
  mời kinh doanh.
- Đã mời **1 người: `vuvuiveeee`** (0 sản phẩm thêm vào trang trưng bày, 0 nội
  dung đã đăng) — tên này trùng với 1 dòng trong tab "9.Nhập KOC (cũ, dừng
  4/12/2026)", tức KOC này **đã có trong hệ dedupe hiện tại**, không bị mời
  trùng nếu chạy Part 4.

**Chủ shop chốt 10/12/2026 (3 điểm từng để ngỏ):**
1. Chữ "quần caro" → chủ shop tự sửa trên TikTok, không cần Claude làm.
2. **Chỉ giữ đúng 1 mẫu quần chất lông (Shin)** trong lời mời — không thêm CL
   khác/combo. Lời mời này chỉ dành riêng cho dòng quần chất lông.
3. **Quảng cáo cửa hàng = 2%** (không phải 3%) — mức 2% là đúng cho lời mời
   "Quần lông 9%" này, dù chính sách chung ở
   [koc-retention-strategy.md](references/koc-retention-strategy.md) (dòng
   "Hoa hồng Quảng cáo cửa hàng") ghi 3% cho mọi KOC đang hợp tác. Đây là
   **ngoại lệ có chủ ý cho riêng lời mời outreach KOC mới của Part 4** — chủ
   shop xác nhận không phải lỗi, không cần sửa chính sách chung.

Cả 3 điểm đã chốt, lời mời "Quần lông 9%" dùng được ngay sau khi chủ shop sửa
xong chữ "quần caro". Bước 1 của luồng mỗi lượt (ở trên) sẽ: mở modal Mời cho
từng KOC có cột S = `Mời`, chọn tab "Đang diễn ra" → tick "Quần lông 9%" →
bấm "Mời" ở cuối modal, rồi ghi ngày vào T. Chưa thử bấm nút "Mời" cuối cùng
này lần nào (05/12/2026 chỉ mở tới "Xem chi tiết", đã Hủy/đóng lại, không gửi
gì) — **vẫn chờ chủ shop duyệt cho bấm gửi thật lần đầu** sau khi xem danh
sách thử.

### Tin nhắn mời (nháp, CHƯA chủ shop duyệt chữ)

> Chào bạn, mình là Sometime, shop đồ ngủ trên TikTok Shop. Mình xem kênh bạn
> thấy rất hợp với dòng quần lông đang bán tốt bên mình, nên vừa gửi bạn lời
> mời hợp tác với hoa hồng 9%. Bạn nhận lời mời xong có thể thêm sản phẩm lên
> giỏ hàng và làm nội dung nhé. Nếu cần thông tin sản phẩm hay muốn trải
> nghiệm mẫu, bạn nhắn mình ạ. Cảm ơn bạn!

Chưa thêm vào tab `inbox` — chờ chủ shop duyệt chữ trước.
