# Sheet structure — "Bảng Chấm Điểm KOC"

Spreadsheet id: `1-ccH9D7SklgEIqJbLlNEbKlpDlYkzHsikDNUy_Ss9Sc`

Thứ tự tab (từ 04/12/2026): **2.Chấm KOC** · 3.Quản lý Book · inbox ·
0.Danh mục SKU · 1.Quy định · **9.Nhập KOC (cũ, dừng 4/12/2026)**.

## Tab "2.Chấm KOC" (sheetId `20261204`) — TAB CHẤM ĐIỂM ĐANG DÙNG

**Tạo 04/12/2026** theo yêu cầu chủ shop. Chỉ chứa **KOC chấm từ 01/12/2026**
theo rubric mới (chủ shop chốt: "KOC cũ bỏ đi, có ở bảng cũ rồi"), **STT bắt đầu
lại từ 1** (STT 1 = thichmuasam124, 01/12). Tab cũ "2.Nhập KOC" đổi tên thành
"9.Nhập KOC (cũ, dừng 4/12/2026)", chuyển xuống cuối, **không ghi gì vào đó nữa**
— nhưng **vẫn phải đọc cột C của nó khi dedupe** (374 KOC cũ không có trong tab
mới).

**Cùng ngày chủ shop chốt thêm 2 lần rút gọn:** (1) bỏ cột "Có SP liên quan"
(Món thời trang thay nó); (2) **chỉ giữ chỉ số cuối dùng để chấm điểm** — bỏ 4
cột số thô Số món / % thời trang / GPM video / View TB. Claude **tự nhân** Món
thời trang (= số món × % thời trang) và DT mỗi video (= view TB × GPM video ÷
1000) rồi ghi số đã tính; số thô ghi gọn vào Ghi chú để còn kiểm được.

**Khớp với Book:** 234 dòng Book cũ (RANK 1–234, Book row 2–235) đã **đóng băng
thành giá trị tĩnh** ở A–D. Từ Book row 236 trở đi A–D là công thức tra tab mới,
và cột R (RANK) của tab mới **đếm tiếp từ 235** (`234 + …`).

24 cột (A–X), 3000 dòng, đóng băng 1 hàng + 3 cột. V–X ẩn, trống.

| Col | Name | Type |
|---|---|---|
| A | STT | manual, int (từ 1) |
| B | Ngày nhập KOC | manual, ghi chuỗi `DD/MM/YYYY` (cột format dd/MM/yyyy) |
| C | Tên KOC | manual, TikTok username — **cột để dedupe + tìm dòng trống** |
| D | Cộng tác ≥80% | manual dropdown `Có`/`Không` — không tính điểm, chỉ bật tin nhắc lên bài |
| E | Món thời trang | manual, int = ROUND(số món bán ra × % thời trang). **Claude tự tính trước khi ghi** |
| F | DT mỗi video (nghìn) | manual, số = ROUND(view TB × GPM video ÷ 1000; 1). **Claude tự tính** |
| G | GPM LIVE (nghìn) | manual; trống nếu không live |
| H | Số buổi LIVE | manual; `0` nếu không live |
| I | GMV/khách (nghìn) | manual |
| J | % Khác (GMV) | manual, fraction 0–1, format `0.0%` — chỉ dùng cho luật CHỜ khi E = 0 |
| K | Hồ sơ | dropdown `Có số liệu` / `Không tìm được hồ sơ` / `Chưa có doanh số` (blank = Có số liệu) |
| **L** | Điểm thành phần | **formula**, text `Món 40 · Kênh 35 · Live +10 · Khách 15` |
| M | Ghi đè thủ công | dropdown `DUYỆT`/`KHÔNG DUYỆT`, để trống bình thường; chủ shop quyết ca CHỜ ANH XEM tại đây (hoặc Claude ghi hộ khi anh đổi G trên Book) |
| **N** | Tổng điểm | **formula** |
| **O** | Kết quả | **formula**: `DUYỆT` / `KHÔNG DUYỆT` / `CHỜ ANH XEM` |
| P | Ghi chú | manual — số thô (`57.580 món × 97,9% · 704 view × GPM 120,8K`), hạng mục GMV khi cần; cũng là ô dò từ khoá `hết hàng` / `sai giới tính` / `không phù hợp` cho cột Q |
| **Q** | Cảnh báo xử lý | **formula** |
| **R** | RANK (ẩn - dùng cho Sheet 3) | **formula** mọi dòng — khoá tra của Book, **= 234 + thứ tự trong tab** |
| **S** | Lên Book (ẩn) | **formula** mọi dòng, 1/0 — giữ chỗ RANK cho DUYỆT + CHỜ ANH XEM kể cả sau khi ghi đè |
| T | Tìm KOC | label |
| U | (ô gõ tìm) | manual — U1 |
| V–X | (cột ẩn, trống) | không dùng |

Row 1 is the header. **STT `N` lives at spreadsheet row `N+1`.**

### ⚠️ Quy tắc ghi (task tự động)

- Tìm dòng trống theo **cột C**. Ghi bằng `update_values` **một dải `A:K`**
  (11 ô, toàn manual, không còn công thức xen giữa) + `P` khi cần. Không ghi
  L, N, O, Q, R, S (công thức tới dòng 3000).
- B ghi chuỗi `DD/MM/YYYY`. J ghi số thập phân (0.021). E/F ghi số đã tính.
- Không dùng `append_values`/`insertDimension`/xoá dòng/Clear formatting.
- Dòng cần ghi > 2900 → dừng, báo chủ shop dựng thêm.

### Column N — Tổng điểm (per row `r`)

```
=IF(Cr="";"";IF(NOT(OR(Kr="";Kr="Có số liệu"));"";IF(Er>=1000;40;IF(Er>=300;20;0))+CHOOSE(MAX(IF(Fr>=60;3;IF(Fr>=20;2;1));IF(AND(Gr>=500;Hr>=10);3;IF(Hr>=1;2;1)));5;20;35)+IF(Hr>=1;10;0)+IF(Ir>=100;15;IF(Ir>=60;10;0))))
```

Đọc: món thời trang E 40/20/0 · kênh mạnh hơn trong video (F ≥60 / ≥20) và
live (G≥500 & H≥10 / H≥1) → 35/20/5 · +10 nếu có live · GMV/khách I 15/10/0.
K ≠ Có số liệu → N trống.

### Column O — Kết quả

```
=IF(Cr="";"";IF(Mr<>"";Mr;IF(NOT(OR(Kr="";Kr="Có số liệu"));"CHỜ ANH XEM";IF(Er=0;IF(Jr>=0,3;"CHỜ ANH XEM";"KHÔNG DUYỆT");IF(Nr>=60;"DUYỆT";"KHÔNG DUYỆT")))))
```

Ngưỡng **`N>=60`** (60 điểm là DUYỆT). E = 0 (không món thời trang) → KHÔNG
DUYỆT, trừ khi J (% Khác) ≥ 30% → CHỜ ANH XEM.

### Column L — Điểm thành phần

```
=IF(OR(Cr="";Nr="");"";"Món "&IF(Er>=1000;40;IF(Er>=300;20;0))&" · Kênh "&CHOOSE(MAX(IF(Fr>=60;3;IF(Fr>=20;2;1));IF(AND(Gr>=500;Hr>=10);3;IF(Hr>=1;2;1)));5;20;35)&" · Live +"&IF(Hr>=1;10;0)&" · Khách "&IF(Ir>=100;15;IF(Ir>=60;10;0)))
```

### Column S — Lên Book

```
=IF(Cr="";"";IF(OR(Or="DUYỆT";NOT(OR(Kr="";Kr="Có số liệu"));AND(Er=0;Jr>=0,3));1;0))
```

S = 1 nghĩa là dòng này **có chỗ trên Book**. Điều kiện CHỜ ANH XEM được xét
độc lập với M, nên khi chủ shop ghi đè M = KHÔNG DUYỆT cho một dòng CHỜ, S vẫn
= 1 → dòng Book giữ nguyên vị trí (D hiện KHÔNG DUYỆT, chủ shop đặt G = Đã từ
chối). Không có S thì ghi đè sẽ rút dòng khỏi RANK và dồn mọi dòng Book sau
lên 1 bậc.

### Column R — RANK

```
=IF(AND(Cr<>"";Sr=1);234+SUMPRODUCT(($O$2:Or="DUYỆT")*($C$2:Cr<>""))+SUMPRODUCT(($S$2:Sr=1)*($O$2:Or<>"DUYỆT"));"")
```

= **234** (số dòng Book cũ đã đóng băng) + số dòng DUYỆT từ đầu tab tới đây +
số dòng S=1 nhưng O ≠ DUYỆT (CHỜ ANH XEM, hoặc CHỜ đã bị ghi đè KHÔNG DUYỆT).
Dãy RANK liên tục 235, 236, … Đã đối chiếu 04/12/2026 sau mỗi lần sửa cấu trúc:
240 dòng Book **giống hệt** tên + điểm; dòng thử CHỜ ANH XEM nhận RANK 241 →
Book row 242. ⚠️ Số 234 là hằng — **đừng xoá/thêm dòng trong Book row 2–235**.

### Column Q — Cảnh báo xử lý

```
=IF(Cr="";"";TEXTJOIN(" | ";TRUE;IF(Or="KHÔNG DUYỆT";"Nhắn KOC chọn hoàn tiền mẫu";IF(AND(Dr="Không";Or="DUYỆT");"Đã tự duyệt (cộng tác <80%) - nhắc KOC lên bài";IF(Or="CHỜ ANH XEM";"Chờ chủ shop xem - KHÔNG nhắn KOC";"")));IF(ISNUMBER(SEARCH("hết hàng";Pr));"Nhắn KOC chờ hàng";"");IF(OR(ISNUMBER(SEARCH("sai giới tính";Pr));ISNUMBER(SEARCH("không phù hợp";Pr)));"Nhắn KOC đổi mẫu khác";"")))
```

Không còn cờ `Rcm KOC thêm 1 sản phẩm` (bỏ 01/12/2026).

### Định dạng / dropdown / tô màu tab 2.Chấm KOC

- D, K, M dropdown như bảng trên. J format `0.0%`; B format `dd/MM/yyyy`.
- Luật tô cột O: `DUYỆT` xanh lá, `KHÔNG DUYỆT` đỏ, `CHỜ ANH XEM` cam. Tên trùng
  ở C tô tím cả dòng. Ô tìm **U1**: `=AND(TRIM($U$1)<>"";TRIM($C2)=TRIM($U$1))`
  tô đỏ A:T.
- Đã test 04/12/2026: dòng `Không tìm được hồ sơ` → O = CHỜ ANH XEM, Q = "Chờ chủ
  shop xem - KHÔNG nhắn KOC", lên Book với D = CHỜ ANH XEM; 22 KOC chấm 1–4/12 ra
  điểm **y hệt** sau 3 lần đổi cấu trúc trong ngày.

## Tab "3.Quản lý Book" (sheetId `1952146322`)

Only rows for DUYỆT KOC (và từ 01/12/2026: **cả CHỜ ANH XEM**) exist here,
auto-populated via the RANK key. Chủ shop **chỉ xem tab này**, nên mọi ca cần
anh quyết phải có mặt ở đây. **Từ 04/12/2026 A–D (row ≥236) tra sang
`'2.Chấm KOC'`** (cột R = RANK, C = tên, N = điểm, O = kết quả).

| Col | Name | Type |
|---|---|---|
| A | STT (=RANK) | **Row 2–235: giá trị tĩnh** (234 KOC đời cũ, đóng băng 04/12/2026). **Row ≥236: formula** `=IF(ISNUMBER(MATCH(ROW()-1;'2.Chấm KOC'!$R:$R;0));ROW()-1;"")` |
| B | Tên KOC | row 2–235 tĩnh; row ≥236 **formula** `=IF($A236="";"";INDEX('2.Chấm KOC'!$C:$C;MATCH($A236;'2.Chấm KOC'!$R:$R;0)))` |
| C | Điểm | row 2–235 tĩnh; row ≥236 same INDEX/MATCH pattern pulling column N |
| D | Kết quả | row 2–235 tĩnh; row ≥236 same pattern pulling column O |
| E | Sản phẩm KOC yêu cầu | manual — chip dropdown, source `'0.Danh mục SKU'!$F$2:$F$45` |
| F | Sản phẩm gửi cho KOC | manual — same dropdown source as E |
| G | Hành động | manual — dropdown **4 giá trị (chủ shop rút gọn 04/12/2026)**: `Chưa bấm duyệt mẫu` / `Chờ anh duyệt tay` / `Đã duyệt` / `Đã từ chối`. Đã bỏ `Chờ KOC phản hồi thêm mẫu` (9 dòng cũ — Book 96, 101, 102, 104, 106, 109, 113, 119, 156 — đã chuyển về `Chưa bấm duyệt mẫu`). **Always write an explicit value, never leave blank.** |
| H | Cảnh báo | **formula**: `=IF(Fr<>"";"Điền vào sổ kho";"")` |
| I | Đã lên bài? | **script ghi** — `Đã lên` / `Chưa lên` |
| J | Ngày lên bài | **script ghi** — `DD/MM/YYYY` |
| K | Link bài đăng | **script ghi** |
| L | View | **script ghi** (số) |
| M | Số đơn | **script ghi** (số) |
| N | GMV (doanh thu) | **script ghi** (số, đ) |
| O | Số video | **script ghi** (số) |
| P | Hoa hồng đã trả | **script ghi** (số, đ) |
| Q | Đơn/1.000 view | **formula**: `=IF(OR($L2="";$L2=0);"";ROUND($M2/$L2*1000;2))` |
| R | Giá vốn mẫu | **script ghi** (tra `cost-catalog.json` theo cột F) |
| S | ROI (GMV/vốn) | **formula**: `=IF(OR($R2="";$R2=0;$N2="");"";ROUND($N2/$R2;1))` |
| T | Xếp loại | **formula**: `=IF($S2="";"";IF($S2>=50;"Hiệu quả";IF($S2>=20;"Tạm";"Kém")))` |
| U | Ghi chú | manual (Book-specific notes, separate from tab 2's column P). Từ 01/12/2026 task ghi vào đây: lý do CHỜ ANH XEM, và `⭐ KOC tốt: …` |
| V | Tìm KOC | label |
| W | (live search input) | manual |

**Đổi cấu trúc 2026-10-28** (chủ shop chốt): khối theo dõi hiệu quả KOC được
gộp thẳng vào tab Book từ **cột I**, thay cho 2 cột cũ `Giá book` + `Deadline
đăng`. Ô gõ tìm là **W1** (luật tô `=AND(TRIM($W$1)<>"";TRIM($B2)=TRIM($W$1))`).
Chi tiết cách điền: [koc-post-tracking.md](koc-post-tracking.md).

Row `RANK n` lives at spreadsheet row `n + 1` (row 1 = header, same as tab 2).

### Conditional formatting (don't need to touch, just context)

**Chốt 2026-11-16:** cả 2 tab đã dựng sẵn format + dropdown + công thức đến
**dòng 3000**, luật tô màu phủ hết tab (không giới hạn dòng). Task chỉ ghi
giá trị.

- Book — Green "Đã duyệt": `=$G2="Đã duyệt"`.
- Book — **Đỏ nhạt "Đã từ chối"** (chốt 23/11/2026): `=$G2="Đã từ chối"`, nền `#F4CCCC`.
- Book — **Vàng nhạt "Chờ anh duyệt tay"** (thêm 01/12/2026): `=$G2="Chờ anh duyệt tay"`, nền `#FFF2CC`.
- Book — Search highlight (ưu tiên cao nhất): `=AND(TRIM($W$1)<>"";TRIM($B2)=TRIM($W$1))`
  tô đỏ. Dùng `TRIM()` vì ô tìm từng có ký tự khoảng trắng thừa.
- Công thức trong luật dùng dải mở `$C$2:$C` / `$B$2:$B`.

## Tab "9.Nhập KOC (cũ, dừng 4/12/2026)" (sheetId `723578113`) — LƯU TRỮ

Bảng chấm cũ, 374 dòng rubric cũ + 22 dòng (376–397) rubric mới đợt 1–4/12 đã
được chép sang tab mới. **Không ghi, không tra kết quả từ tab này nữa.** Chỉ
còn 1 việc dùng tới: **Step 1 dedupe phải đọc cả cột C tab này** (374 tên cũ)
lẫn cột C tab mới. Giữ để đối chiếu lịch sử: cột D–I là 5 tiêu chí cũ (Cộng
tác, Có SP liên quan, Số đơn, GPM tổng, KH 18-34, Style kênh), K/L/O/P công thức
đời cũ (dòng 2–375) và đời mới tạm (376–3000, cột S–AA). Công thức đời cũ:

```
K: =IF(Cr="";"";IF(Er="Có";(IF(Fr>=301;50;IF(Fr>=101;30;IF(Fr>=30;10;0))))+(IF(Gr>=100;20;IF(Gr>=50;10;5)))+(IF(Hr>0,6;15;IF(Hr>=0,5;10;5)))+(IF(Ir="Phù hợp nhiều";15;IF(Ir="Phù hợp vừa";10;IF(Ir="Phù hợp ít";5;0))));0))
L: =IF(Cr="";"";IF(Jr<>"";Jr;IF(Er<>"Có";"KHÔNG DUYỆT";IF(Kr>60;"DUYỆT";"KHÔNG DUYỆT"))))
```

(Dòng 2–127 còn nhánh `K>80` cho cộng tác <80% — bỏ 05/11/2026 nhưng cố ý không
sửa dòng cũ để RANK không lệch.)

## SKU dropdown source — tab "0.Danh mục SKU", column F (rows 2-45)

Format is `{CODE} - {Tên phân loại}`, e.g. `CL01 - Chất Lông-Shin`,
`CT01 - Chất Thun-Màu 01`. Pull the live list before mapping a creator's
requested pattern name to the dropdown value — don't guess the code.
