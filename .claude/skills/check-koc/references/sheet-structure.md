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

> ⛔ **Đổi cột 04/12/2026 (lần 3, chủ shop yêu cầu):** ô tìm KOC chuyển lên
> **A1** ở cả 2 tab; **xoá cột D "Cộng tác ≥80%"** của tab 2.Chấm KOC (mọi cột sau
> đó lùi 1 chữ); **xoá toàn bộ cột I–U** của tab Book (khối hiệu quả + Ghi chú).
> Bản trước khi sửa lưu ở 2 tab ẩn `_sao lưu 4-12 Chấm KOC` / `_sao lưu 4-12 Book`
> — không đọc, không ghi 2 tab đó.

21 cột (A–U), 3000 dòng, đóng băng 1 hàng + 3 cột. S–U ẩn, trống.

| Col | Name | Type |
|---|---|---|
| A | STT (ô **A1 = ô tìm KOC**) | manual, int (từ 1) |
| B | Ngày nhập KOC | manual, ghi chuỗi `DD/MM/YYYY` (cột format dd/MM/yyyy) |
| C | Tên KOC | manual, TikTok username — **cột để dedupe + tìm dòng trống** |
| D | Món thời trang | manual, int = ROUND(số món bán ra × % thời trang). **Claude tự tính trước khi ghi** |
| E | DT mỗi video (nghìn) | manual, số = ROUND(view TB × GPM video ÷ 1000; 1). **Claude tự tính** |
| F | GPM LIVE (nghìn) | manual; trống nếu không live |
| G | Số buổi LIVE | manual; `0` nếu không live |
| H | GMV/khách (nghìn) | manual |
| I | % Khác (GMV) | manual, fraction 0–1, format `0.0%` — chỉ dùng cho luật CHỜ khi D = 0 |
| J | Hồ sơ | dropdown `Có số liệu` / `Không tìm được hồ sơ` / `Chưa có doanh số` (blank = Có số liệu) |
| **K** | Điểm thành phần | **formula**, text `Món 40 · Kênh 35 · Live +10 · Khách 15` |
| L | Ghi đè thủ công | dropdown `DUYỆT`/`KHÔNG DUYỆT`, để trống bình thường; chủ shop quyết ca CHỜ ANH XEM tại đây (hoặc Claude ghi hộ khi anh đổi G trên Book) |
| **M** | Tổng điểm | **formula** |
| **N** | Kết quả | **formula**: `DUYỆT` / `KHÔNG DUYỆT` / `CHỜ ANH XEM` |
| O | Ghi chú | manual — số thô, hạng mục GMV khi cần, lý do CHỜ ANH XEM, `⭐ KOC tốt: …`; cũng là ô dò từ khoá `hết hàng` / `sai giới tính` / `không phù hợp` cho cột P |
| **P** | Cảnh báo xử lý | **formula** |
| **Q** | RANK (ẩn - dùng cho Sheet 3) | **formula** mọi dòng — khoá tra của Book, **= 234 + thứ tự trong tab** |
| **R** | Lên Book (ẩn) | **formula** mọi dòng, 1/0 — giữ chỗ RANK cho DUYỆT + CHỜ ANH XEM kể cả sau khi ghi đè |
| S–U | (cột ẩn, trống) | không dùng |

Row 1 is the header. **STT `N` lives at spreadsheet row `N+1`.**

### ⚠️ Quy tắc ghi (task tự động)

- Tìm dòng trống theo **cột C**. Ghi bằng `update_values` **một dải `A:J`**
  (10 ô, toàn manual) + `O` khi cần. Không ghi K, M, N, P, Q, R (công thức tới
  dòng 3000). **Không bao giờ ghi vào A1** (ô tìm của chủ shop).
- B ghi chuỗi `DD/MM/YYYY`. I ghi số thập phân (0.021). D/E ghi số đã tính.
- Không dùng `append_values`/`insertDimension`/xoá dòng/Clear formatting.
- Dòng cần ghi > 2900 → dừng, báo chủ shop dựng thêm.

### Công thức (dòng `r`)

M — Tổng điểm:

```
=IF(Cr="";"";IF(NOT(OR(Jr="";Jr="Có số liệu"));"";IF(Dr>=1000;40;IF(Dr>=300;20;0))+CHOOSE(MAX(IF(Er>=60;3;IF(Er>=20;2;1));IF(AND(Fr>=500;Gr>=10);3;IF(Gr>=1;2;1)));5;20;35)+IF(Gr>=1;10;0)+IF(Hr>=100;15;IF(Hr>=60;10;0))))
```

Món thời trang D 40/20/0 · kênh mạnh hơn trong video (E ≥60 / ≥20) và live
(F≥500 & G≥10 / G≥1) → 35/20/5 · +10 nếu có live · GMV/khách H 15/10/0.
J ≠ Có số liệu → M trống.

N — Kết quả:

```
=IF(Cr="";"";IF(Lr<>"";Lr;IF(NOT(OR(Jr="";Jr="Có số liệu"));"CHỜ ANH XEM";IF(Dr=0;IF(Ir>=0,3;"CHỜ ANH XEM";"KHÔNG DUYỆT");IF(Mr>=60;"DUYỆT";"KHÔNG DUYỆT")))))
```

Ngưỡng **`M>=60`** là DUYỆT. D = 0 → KHÔNG DUYỆT, trừ khi I (% Khác) ≥ 30% →
CHỜ ANH XEM.

K — Điểm thành phần:

```
=IF(OR(Cr="";Mr="");"";"Món "&IF(Dr>=1000;40;IF(Dr>=300;20;0))&" · Kênh "&CHOOSE(MAX(IF(Er>=60;3;IF(Er>=20;2;1));IF(AND(Fr>=500;Gr>=10);3;IF(Gr>=1;2;1)));5;20;35)&" · Live +"&IF(Gr>=1;10;0)&" · Khách "&IF(Hr>=100;15;IF(Hr>=60;10;0)))
```

R — Lên Book:

```
=IF(Cr="";"";IF(OR(Nr="DUYỆT";NOT(OR(Jr="";Jr="Có số liệu"));AND(Dr=0;Ir>=0,3));1;0))
```

R = 1 nghĩa là dòng này **có chỗ trên Book**. Điều kiện CHỜ ANH XEM được xét độc
lập với L, nên chủ shop ghi đè L = KHÔNG DUYỆT cho một dòng CHỜ thì R vẫn = 1 →
dòng Book giữ nguyên vị trí, không dồn các dòng sau lên.

Q — RANK:

```
=IF(AND(Cr<>"";Rr=1);234+SUMPRODUCT(($N$2:Nr="DUYỆT")*($C$2:Cr<>""))+SUMPRODUCT(($R$2:Rr=1)*($N$2:Nr<>"DUYỆT"));"")
```

⚠️ Số 234 là hằng (số dòng Book cũ đóng băng) — **đừng xoá/thêm dòng trong Book
row 2–235**.

P — Cảnh báo xử lý:

```
=IF(Cr="";"";TEXTJOIN(" | ";TRUE;IF(Nr="KHÔNG DUYỆT";"Nhắn KOC chọn hoàn tiền mẫu";IF(Nr="CHỜ ANH XEM";"Chờ chủ shop xem - KHÔNG nhắn KOC";""));IF(ISNUMBER(SEARCH("hết hàng";Or));"Nhắn KOC chờ hàng";"");IF(OR(ISNUMBER(SEARCH("sai giới tính";Or));ISNUMBER(SEARCH("không phù hợp";Or)));"Nhắn KOC đổi mẫu khác";"")))
```

Từ 04/12/2026 **không còn cờ "Đã tự duyệt (cộng tác <80%) - nhắc KOC lên bài"**
(cột Cộng tác đã xoá).

### Ô tìm KOC (A1) + tô màu

- **A1 của cả 2 tab** là ô tìm (chữ mặc định `🔍 Tìm KOC`, nền vàng, cột A rộng
  150px). Gõ đúng tên KOC → dòng đó tô đỏ; A1 xanh = có trong tab, đỏ nhạt =
  không có. Tab 2 chỉ chứa KOC từ 01/12 nên KOC cũ hơn sẽ báo không có.
- Luật tab 2: `=AND(TRIM($A$1)<>"";TRIM($C2)=TRIM($A$1))` (A2:R3000). Book:
  `=AND(TRIM($A$1)<>"";TRIM($B2)=TRIM($A$1))` (A2:H3100).
- Cột N: `DUYỆT` xanh lá, `KHÔNG DUYỆT` đỏ, `CHỜ ANH XEM` cam. Tên trùng ở C tô
  tím. Dropdown J, L như bảng trên.

## Tab "3.Quản lý Book" (sheetId `1952146322`)

Only rows for DUYỆT KOC (và từ 01/12/2026: **cả CHỜ ANH XEM**) exist here,
auto-populated via the RANK key. Chủ shop **chỉ xem tab này**, nên mọi ca cần
anh quyết phải có mặt ở đây. **A–D (row ≥236) tra sang `'2.Chấm KOC'`** (cột
Q = RANK, C = tên, M = điểm, N = kết quả).

| Col | Name | Type |
|---|---|---|
| A | STT (=RANK) — ô **A1 = ô tìm KOC** | **Row 2–235: giá trị tĩnh** (234 KOC đời cũ). **Row ≥236: formula** `=IF(ISNUMBER(MATCH(ROW()-1;'2.Chấm KOC'!$Q:$Q;0));ROW()-1;"")` |
| B | Tên KOC | row 2–235 tĩnh; row ≥236 **formula** `=IF($A236="";"";INDEX('2.Chấm KOC'!$C:$C;MATCH($A236;'2.Chấm KOC'!$Q:$Q;0)))` |
| C | Điểm | row ≥236 same pattern pulling column M |
| D | Kết quả | row ≥236 same pattern pulling column N |
| E | Sản phẩm KOC yêu cầu | manual — chip dropdown, source `'0.Danh mục SKU'!$F$2:$F$45` |
| F | Sản phẩm gửi cho KOC | manual — same dropdown source as E |
| G | Hành động | manual — dropdown 4 giá trị (chốt 17/12/2026): `Chưa bấm duyệt mẫu` / `Yêu cầu huỷ / Hết hạn` / `Đã duyệt` / `Đã từ chối`. Claude ghi `Chưa bấm duyệt mẫu` cho DUYỆT **và** CHỜ ANH XEM; `Yêu cầu huỷ / Hết hạn` khi yêu cầu mẫu đã rời tab "Chờ xem xét" sang Đã huỷ/Hết hạn. Chủ shop đổi sang `Đã duyệt` / `Đã từ chối`. **Always write an explicit value.** Giá trị cũ `Chờ anh duyệt tay` (01/12–17/12/2026) đã bỏ. |
| H | Ghi chú | **manual, CỦA CHỦ SHOP** — anh ghi lý do không duyệt. Claude chỉ đọc. (Trước 17/12/2026 là cột `Cảnh báo` công thức `=IF(Fr<>"";"Điền vào sổ kho";"")`, đã bỏ công thức.) |

Bảng chỉ còn A–H (chủ shop xoá cột I–U ngày 04/12/2026). **Không ghi gì vào cột
I trở đi.**

Row `RANK n` lives at spreadsheet row `n + 1`.

### Conditional formatting (don't need to touch, just context)

Cả 2 tab đã dựng sẵn format + dropdown + công thức đến **dòng 3000**. Task chỉ
ghi giá trị.

- Book — `=$G2="Đã duyệt"` xanh lá · `=$G2="Đã từ chối"` đỏ nhạt ·
  `=$G2="Yêu cầu huỷ / Hết hạn"` xám (17/12/2026, thay luật vàng của `Chờ anh
  duyệt tay`). Tô đỏ dòng đang tìm (A1) ưu tiên cao nhất.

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

## Tab "4.Tìm KOC" (sheetId `1014644964`) — chốt 05/12/2026, Part 4

Tạo riêng cho luồng Claude **chủ động tìm & mời KOC mới** (xem
[SKILL.md Part 4](../SKILL.md)) — KHÔNG dùng chung với tab "2.Chấm KOC" vì
KOC ở đây chưa hề xin mẫu, không nên rơi vào Book qua RANK. Cấu trúc cột, công
thức L/M/N (nhân xuống dòng 500 bằng copyPaste), ngưỡng DUYỆT **85đ** (khác
ngưỡng 60đ của tab 2), và vướng mắc "GMV/khách là khoảng chứ không phải số
điểm" khi lấy từ trang Tìm nhà sáng tạo — toàn bộ chi tiết nằm ở SKILL.md Part
4, không lặp lại ở đây để tránh 2 nguồn lệch nhau khi sửa.
