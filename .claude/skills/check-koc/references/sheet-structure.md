# Sheet structure — "Bảng Chấm Điểm KOC"

Spreadsheet id: `1-ccH9D7SklgEIqJbLlNEbKlpDlYkzHsikDNUy_Ss9Sc`

## Tab "2.Nhập KOC" (sheetId `723578113`)

| Col | Name | Type |
|---|---|---|
| A | STT | manual, sequential int |
| B | Ngày nhập KOC | manual, `DD/MM/YYYY` |
| C | Tên KOC | manual, TikTok username |
| D | Cộng tác ≥80% | manual, `Có`/`Không` |
| E | Có SP liên quan | manual, `Có`/`Không` |
| F | Số đơn bán | manual, raw int |
| G | GPM (nghìn VNĐ/đơn) | manual, number (thousands) |
| H | KH 18-34 (%) | manual, fraction 0-1, cell formatted as `0.0%` |
| I | Style kênh | manual, `Phù hợp ít`/`Phù hợp vừa`/`Phù hợp nhiều` |
| J | Ghi đè thủ công | manual, optional (`DUYỆT`/`KHÔNG DUYỆT` override) — leave blank normally |
| K | Tổng điểm | **formula**, see below |
| L | Kết quả | **formula**, see below |
| M | Ghi chú | manual free text — also the trigger field for "hết hàng"/"sai giới tính"/"không phù hợp" keywords read by column O |
| N | Trạng thái duyệt mẫu | unused, leave blank |
| O | Cảnh báo xử lý | **formula**, see below |
| P | RANK (ẩn) | **formula**, see below — hidden column, feeds Book tab |
| Q | Tìm KOC | label for the search box |
| R | (live search input) | manual, whatever the shop owner last searched |
| **S** | % GMV thời trang | manual, fraction 0-1, format `0.0%` (**mới 01/12/2026**) |
| **T** | % Khác (GMV) | manual, fraction 0-1, format `0.0%` — % của dòng "Khác" trên biểu đồ |
| **U** | GPM video (nghìn) | manual, number (₫ ÷ 1000) — từ khối **Video**, KHÔNG phải GPM tổng |
| **V** | View TB video | manual, int |
| **W** | GPM LIVE (nghìn) | manual, number; trống nếu không live |
| **X** | Số buổi LIVE | manual, int; `0` nếu không live |
| **Y** | GMV/khách (nghìn) | manual, number |
| **Z** | Hồ sơ | dropdown: `Có số liệu` / `Không tìm được hồ sơ` / `Chưa có doanh số` (blank = Có số liệu) |
| **AA** | Lên Book (ẩn) | **formula** 1/0 — giữ chỗ RANK cho dòng DUYỆT + CHỜ ANH XEM, kể cả sau khi bị ghi đè |

Row 1 is the header. **STT `N` lives at spreadsheet row `N+1`.**

Sheet có đúng 27 cột (A–AA), 3105 dòng. Cột G/H/I để trống từ dòng 376.

## ⚠️ HAI ĐỜI CÔNG THỨC (chốt 01/12/2026)

- **Dòng 2–375 (STT ≤374):** rubric cũ 5 chỉ số (D/E/F/G/H/I) — giữ nguyên,
  **cố ý không sửa** (sửa cả cột làm RANK lệch → ~230 dòng Book gán nhầm người,
  cùng lý do lần đổi 05/11).
- **Dòng 376–3000:** rubric mới 3 cột (F×S, U/V/W/X, Y) + trạng thái thứ ba
  `CHỜ ANH XEM` + cột AA. Đã nhân sẵn công thức K/L/O/P/AA tới dòng 3000
  (01/12/2026, copyPaste PASTE_FORMULA từ dòng 376).
- Thêm dòng mới: **không ghi K/L/O/P/AA**, công thức đã có.

### Column K formula — ĐỜI MỚI (dòng ≥376, per row `r`)

```
=IF(Cr="";"";IF(NOT(OR(Zr="";Zr="Có số liệu"));"";IF(Fr*Sr>=1000;40;IF(Fr*Sr>=300;20;0))+CHOOSE(MAX(IF(Vr/1000*Ur>=60;3;IF(Vr/1000*Ur>=20;2;1));IF(AND(Wr>=500;Xr>=10);3;IF(Xr>=1;2;1)));5;20;35)+IF(Xr>=1;10;0)+IF(Yr>=100;15;IF(Yr>=60;10;0))))
```

Đọc: số món thời trang (F×S) 40/20/0 · kênh mạnh hơn trong video (V/1000×U
≥60 / ≥20) và live (W≥500 & X≥10 / X≥1) → 35/20/5 · +10 nếu có live · GMV/khách
15/10/0. Z ≠ Có số liệu → K trống.

### Column L formula — ĐỜI MỚI (dòng ≥376)

```
=IF(Cr="";"";IF(Jr<>"";Jr;IF(NOT(OR(Zr="";Zr="Có số liệu"));"CHỜ ANH XEM";IF(Sr=0;IF(Tr>=0,3;"CHỜ ANH XEM";"KHÔNG DUYỆT");IF(Kr>=60;"DUYỆT";"KHÔNG DUYỆT")))))
```

Ngưỡng đời mới là **`K>=60`** (60 điểm là DUYỆT) — khác đời cũ `>60`.

### Column AA formula — ĐỜI MỚI (dòng ≥376)

```
=IF(Cr="";"";IF(OR(Lr="DUYỆT";NOT(OR(Zr="";Zr="Có số liệu"));AND(Sr=0;Tr>=0,3));1;0))
```

AA = 1 nghĩa là dòng này **có chỗ trên Book**. Điều kiện CHỜ ANH XEM được xét
độc lập với J, nên khi chủ shop ghi đè J = KHÔNG DUYỆT cho một dòng CHỜ, AA vẫn
= 1 → dòng Book giữ nguyên vị trí (D hiện KHÔNG DUYỆT, chủ shop đặt G = Đã từ
chối). Không có AA thì ghi đè sẽ rút dòng khỏi RANK và dồn mọi dòng Book sau
lên 1 bậc.

### Column P formula — ĐỜI MỚI (dòng ≥376)

```
=IF(AND(Cr<>"";AAr=1);SUMPRODUCT(($L$2:Lr="DUYỆT")*($C$2:Cr<>""))+SUMPRODUCT(($AA$2:AAr=1)*($L$2:Lr<>"DUYỆT"));"")
```

= số dòng DUYỆT từ đầu tới đây (cả đời cũ) + số dòng đời mới có AA=1 nhưng L ≠
DUYỆT (tức CHỜ ANH XEM, hoặc CHỜ đã bị ghi đè KHÔNG DUYỆT). Dãy RANK vẫn liên
tục 1, 2, 3… nên Book không đổi.

### Column O formula — ĐỜI MỚI (dòng ≥376)

```
=IF(Cr="";"";TEXTJOIN(" | ";TRUE;IF(Lr="KHÔNG DUYỆT";"Nhắn KOC chọn hoàn tiền mẫu";IF(AND(Dr="Không";Lr="DUYỆT");"Đã tự duyệt (cộng tác <80%) - nhắc KOC lên bài";IF(Lr="CHỜ ANH XEM";"Chờ chủ shop xem - KHÔNG nhắn KOC";"")));IF(ISNUMBER(SEARCH("hết hàng";Mr));"Nhắn KOC chờ hàng";"");IF(OR(ISNUMBER(SEARCH("sai giới tính";Mr));ISNUMBER(SEARCH("không phù hợp";Mr)));"Nhắn KOC đổi mẫu khác";"")))
```

Bỏ cờ `Rcm KOC thêm 1 sản phẩm` (chủ shop chốt bỏ bước mời thêm mẫu 01/12/2026).

Đã test 01/12/2026 trên 8 dòng giả (xoá ngay sau): 5 KOC thật ra 100/80/80/35/20
đúng tính tay; dòng không tìm được hồ sơ → CHỜ ANH XEM + lên Book; dòng Khác
45% & thời trang 0% → CHỜ ANH XEM; dòng CHỜ bị ghi đè J=KHÔNG DUYỆT → vẫn giữ
chỗ Book (RANK 240) với D = KHÔNG DUYỆT.

### Định dạng / dropdown thêm 01/12/2026

- Tab 2: S376:T3105 format `0.0%`; Z376:Z3105 dropdown 3 giá trị; luật tô
  màu cột L thêm `CHỜ ANH XEM` = cam (cùng màu luật "XEM XÉT" cũ).
- Book: dropdown G có thêm `Chờ anh duyệt tay` (5 giá trị); luật tô cả dòng
  **vàng nhạt `#FFF2CC`** khi `$G2="Chờ anh duyệt tay"` (index 4, sau Đã từ chối).

---

## Công thức ĐỜI CŨ (dòng 2–375) — chỉ để đọc hiểu, không dùng cho dòng mới

### Column K formula (per row `r`)

```
=IF(Cr="";"";IF(Er="Có";(IF(Fr>=301;50;IF(Fr>=101;30;IF(Fr>=30;10;0))))+(IF(Gr>=100;20;IF(Gr>=50;10;5)))+(IF(Hr>0,6;15;IF(Hr>=0,5;10;5)))+(IF(Ir="Phù hợp nhiều";15;IF(Ir="Phù hợp vừa";10;IF(Ir="Phù hợp ít";5;0))));0))
```

### Column L formula (per row `r`)

```
=IF(Cr="";"";IF(Jr<>"";Jr;IF(Er<>"Có";"KHÔNG DUYỆT";IF(Kr>60;"DUYỆT";"KHÔNG DUYỆT"))))
```

**Ngưỡng duyệt là `K>60` cho MỌI KOC — cộng tác <80% không còn bị nâng
ngưỡng nữa (chốt 2026-11-05, thay cho quy tắc cũ "D=Không thì phải
K>80").**

Lý do chủ shop đổi: KOC `maingoccao68` được 80 điểm, hồ sơ tốt
(GPM 683k, phù hợp nhiều) nhưng cộng tác <80% nên công thức cũ trả
KHÔNG DUYỆT (80 không > 80) → phải ghi đè tay cột J. Chủ shop chốt:
cộng tác thấp **không phải lý do từ chối**, chỉ cần **nhắn nhắc bạn đó
nhớ lên bài** (dòng 3 tab `inbox` — "cf sẽ lên bài") rồi duyệt bình
thường như mọi KOC khác. Cột D vẫn giữ để cột O biết có cần gửi tin
nhắc lên bài hay không.

⚠️ **Công thức mới chỉ nằm từ dòng 128 (STT127) trở xuống.** Các dòng
2–127 vẫn giữ công thức cũ (có nhánh `K>80`) — **cố ý, đừng "sửa cho
đồng bộ"**. Chủ shop chốt 2026-11-05 chỉ áp dụng từ nay, vì nếu đổi cả
cột thì 6 KOC cũ (STT 7, 63, 73, 92, 105, 107 — đều 65–75 điểm, cộng tác
<80%) sẽ lật từ KHÔNG DUYỆT sang DUYỆT, chen vào giữa dãy RANK (cột P) →
RANK của mọi KOC sau đó nhích 1–6 bậc, mà tab Book có cột B/C/D chạy
theo RANK còn E/F/G điền tay thì đứng im → ~80 dòng book bị gán lệch
người. 6 bạn đó đã nhắn từ chối từ lâu, giữ nguyên.

Mốc vẫn là **strictly `>60`**: KOC đúng 60 điểm vẫn KHÔNG DUYỆT (chủ shop
xác nhận lại 2026-11-05).

Khi thêm dòng mới vẫn copy công thức L từ **dòng ngay trên** như quy
trình cũ — làm vậy là tự có công thức mới.

### Column O formula (per row `r`)

```
=IF(Cr="";"";TEXTJOIN(" | ";TRUE;IF(Lr="KHÔNG DUYỆT";"Nhắn KOC chọn hoàn tiền mẫu";IF(AND(Dr="Không";Lr="DUYỆT");"Đã tự duyệt (cộng tác <80%) - nhắc KOC lên bài";""));IF(Fr>=3000;"Rcm KOC thêm 1 sản phẩm";"");IF(ISNUMBER(SEARCH("hết hàng";Mr));"Nhắn KOC chờ hàng";"");IF(OR(ISNUMBER(SEARCH("sai giới tính";Mr));ISNUMBER(SEARCH("không phù hợp";Mr)));"Nhắn KOC đổi mẫu khác";"")))
```

### Column P formula (per row `r`) — RANK, feeds Book tab

```
=IF(AND(Cr<>"";Lr="DUYỆT");SUMPRODUCT(($L$2:Lr="DUYỆT")*($C$2:Cr<>""));"")
```

This assigns a running count (1, 2, 3, ...) to DUYỆT rows only, in sheet
order. Book tab row `RANK + 1` pulls from whichever Nhập-KOC row has that
RANK value.

## Tab "3.Quản lý Book" (sheetId `1952146322`)

Only rows for DUYỆT KOC (và từ 01/12/2026: **cả CHỜ ANH XEM**) exist here,
auto-populated via the RANK key. Chủ shop **chỉ xem tab này**, nên mọi ca cần
anh quyết phải có mặt ở đây.

| Col | Name | Type |
|---|---|---|
| A | STT (=RANK) | **formula**: `=IF(ISNUMBER(MATCH(ROW()-1;'2.Nhập KOC'!$P:$P;0));ROW()-1;"")` |
| B | Tên KOC | **formula**: `=IF($A2="";"";INDEX('2.Nhập KOC'!$C:$C;MATCH($A2;'2.Nhập KOC'!$P:$P;0)))` (adjust `2` per row) |
| C | Điểm | **formula**, same INDEX/MATCH pattern pulling column K |
| D | Kết quả | **formula**, same pattern pulling column L |
| E | Sản phẩm KOC yêu cầu | manual — chip dropdown, source `'0.Danh mục SKU'!$F$2:$F$45` |
| F | Sản phẩm gửi cho KOC | manual — same dropdown source as E |
| G | Hành động | manual — dropdown, 5 values (01/12/2026): `Chưa bấm duyệt mẫu` / **`Chờ anh duyệt tay`** / `Chờ KOC phản hồi thêm mẫu` / `Đã duyệt` / `Đã từ chối`. **Always write an explicit value, never leave blank.** |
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
| U | Ghi chú | manual (Book-specific notes, separate from Nhập KOC's column M). Từ 01/12/2026 task ghi vào đây: lý do CHỜ ANH XEM, và `⭐ KOC tốt: …` |
| V | Tìm KOC | label |
| W | (live search input) | manual |

**Đổi cấu trúc 2026-10-28** (chủ shop chốt): khối theo dõi hiệu quả KOC được
gộp thẳng vào tab Book từ **cột I**, thay cho 2 cột cũ `Giá book` + `Deadline
đăng` (cả hai đều đang trống ở mọi dòng, không mất dữ liệu). `Ghi chú` và ô
`Tìm KOC` bị đẩy sang phải nhưng giữ nguyên — ô gõ tìm giờ là **W1** (công
thức tô sáng đã tự đổi thành `=AND(TRIM($W$1)<>"";TRIM($B2)=TRIM($W$1))`).
Chi tiết cách điền: [koc-post-tracking.md](koc-post-tracking.md).

Row `RANK n` lives at spreadsheet row `n + 1` (row 1 = header, same as
Nhập KOC).

### Conditional formatting (don't need to touch, just context)

**Chốt 2026-11-16:** cả 2 tab đã dựng sẵn format + dropdown + công thức đến
**dòng 3000**, luật tô màu phủ hết tab (không giới hạn dòng). Task chỉ ghi
giá trị, xem SKILL.md Step 6 mục 5.

- Book — Green "Đã duyệt": `=$G2="Đã duyệt"`; mọi trạng thái khác = trắng
  (đã XOÁ luật vàng "cần xử lý" và xám "Đã từ chối" cũ cho đỡ lộn xộn).
- Book — **Đỏ nhạt "Đã từ chối"** (chốt 23/11/2026, chủ shop yêu cầu để nhìn
  ra ngay KOC đã từ chối, thay cho quy tắc 16/11 "Đã từ chối = trắng"):
  `=$G2="Đã từ chối"`, nền `#F4CCCC`, phủ A2:W3100, đặt ngay sau luật xanh
  "Đã duyệt" (sau luật tìm KOC nên ô tìm vẫn tô đỏ đậm đè lên được).
- Book — Search highlight (ưu tiên cao nhất): `=AND(TRIM($W$1)<>"";TRIM($B2)=TRIM($W$1))`
  tô đỏ; ô W1 xanh nếu tìm thấy, hồng nếu không. Dùng `TRIM()` vì ô tìm từng
  có ký tự khoảng trắng thừa làm `<>""` khớp mọi dòng trống.
- Nhập KOC — Q1/R1 làm tương tự trên cột C; tô tím tên KOC trùng.
- Công thức trong luật dùng dải mở `$C$2:$C` / `$B$2:$B` (không chặn ở dòng cố định).

## SKU dropdown source — tab "0.Danh mục SKU", column F (rows 2-45)

Format is `{CODE} - {Tên phân loại}`, e.g. `CL01 - Chất Lông-Shin`,
`CT01 - Chất Thun-Màu 01`. Pull the live list before mapping a creator's
requested pattern name to the dropdown value — don't guess the code.
