# Sheet structure — "Bảng Chấm Điểm KOC"

Spreadsheet id: `1-ccH9D7SklgEIqJbLlNEbKlpDlYkzHsikDNUy_Ss9Sc`

Thứ tự tab (từ 04/12/2026): **2.Chấm KOC** · 3.Quản lý Book · inbox ·
0.Danh mục SKU · 1.Quy định · **9.Nhập KOC (cũ, dừng 4/12/2026)**.

## Tab "2.Chấm KOC" (sheetId `20261204`) — TAB CHẤM ĐIỂM ĐANG DÙNG

**Tạo 04/12/2026** theo yêu cầu chủ shop (bảng cũ để cột tiêu chí mới tận S–Z
ngoài màn hình, 3 cột tiêu chí cũ đứng giữa bảng nhưng trống → nhìn như chưa
làm). Tab này **chỉ chứa KOC chấm từ 01/12/2026** theo rubric mới (chủ shop
chốt: "KOC cũ bỏ đi, có ở bảng cũ rồi"), **STT bắt đầu lại từ 1** (STT 1 =
thichmuasam124, 01/12). Tab cũ "2.Nhập KOC" đổi tên thành "9.Nhập KOC (cũ, dừng
4/12/2026)", chuyển xuống cuối, **không ghi gì vào đó nữa** — nhưng **vẫn phải
đọc cột C của nó khi dedupe** (374 KOC cũ không có trong tab mới).

**Khớp với Book:** 234 dòng Book cũ (RANK 1–234, Book row 2–235) đã **đóng băng
thành giá trị tĩnh** ở A–D (04/12/2026). Từ Book row 236 trở đi A–D là công thức
tra tab mới, và cột W (RANK) của tab mới **đếm tiếp từ 235** (`234 + …`). Vì vậy
RANK trên tab mới = số dòng Book − 1 như trước, không có gì đổi với E/F/G/U.

29 cột (A–AC), 3000 dòng, đóng băng 1 hàng + 3 cột (tới Tên KOC). AA–AC ẩn
(trống — chỉ giữ để khớp cấu trúc, có thể xoá).

| Col | Name | Type |
|---|---|---|
| A | STT | manual, int |
| B | Ngày nhập KOC | manual, ghi chuỗi `DD/MM/YYYY` (cột format dd/MM/yyyy) |
| C | Tên KOC | manual, TikTok username — **cột để dedupe + tìm dòng trống** |
| D | Cộng tác ≥80% | manual dropdown `Có`/`Không` — không tính điểm, chỉ bật tin nhắc lên bài |
| E | Có SP liên quan | manual dropdown `Có`/`Không` = `Có` nếu G > 0 (giữ cho quen mắt, công thức không dùng) |
| F | Số món bán ra | manual, int |
| G | % GMV thời trang | manual, fraction 0–1, format `0.0%` |
| H | % Khác (GMV) | manual, fraction 0–1, format `0.0%` |
| **I** | Món thời trang (= số món × %) | **formula** `=ROUND(F×G)` — ĐỪNG GHI ĐÈ |
| J | GPM video (nghìn) | manual, ₫ ÷ 1000 — khối **Video**, KHÔNG phải GPM tổng |
| K | View TB video | manual, int |
| **L** | DT mỗi video (nghìn) | **formula** `=K/1000×J` — ĐỪNG GHI ĐÈ |
| M | GPM LIVE (nghìn) | manual; trống nếu không live |
| N | Số buổi LIVE | manual; `0` nếu không live |
| O | GMV/khách (nghìn) | manual |
| P | Hồ sơ | dropdown `Có số liệu` / `Không tìm được hồ sơ` / `Chưa có doanh số` (blank = Có số liệu) |
| **Q** | Điểm thành phần | **formula**, text `Món 40 · Kênh 35 · Live +10 · Khách 15` |
| R | Ghi đè thủ công | dropdown `DUYỆT`/`KHÔNG DUYỆT`, để trống bình thường; chủ shop quyết ca CHỜ ANH XEM tại đây (hoặc Claude ghi hộ khi anh đổi G trên Book) |
| **S** | Tổng điểm | **formula** |
| **T** | Kết quả | **formula**: `DUYỆT` / `KHÔNG DUYỆT` / `CHỜ ANH XEM` |
| U | Ghi chú | manual — cũng là ô dò từ khoá `hết hàng` / `sai giới tính` / `không phù hợp` cho cột V |
| **V** | Cảnh báo xử lý | **formula** |
| **W** | RANK (ẩn - dùng cho Sheet 3) | **formula** mọi dòng — khoá tra của Book, **= 234 + thứ tự trong tab** |
| **X** | Lên Book (ẩn) | **formula** mọi dòng, 1/0 — giữ chỗ RANK cho DUYỆT + CHỜ ANH XEM kể cả sau khi ghi đè |
| Y | Tìm KOC | label |
| Z | (ô gõ tìm) | manual — Z1 |
| AA–AC | (cột ẩn, trống) | không dùng |

Row 1 is the header. **STT `N` lives at spreadsheet row `N+1`.**

### ⚠️ Quy tắc ghi (task tự động)

- Tìm dòng trống theo **cột C**. Ghi bằng `update_values` thành **3 dải tách
  nhau**: `A:H`, `J:K`, `M:P` (+ `U` khi cần). **TUYỆT ĐỐI không ghi dải trùm
  qua I hoặc L** (vd `A:P`) — chuỗi rỗng sẽ xoá công thức I/L (đã dính thật khi
  test 04/12/2026, phải copyPaste lại). Không ghi I, L, Q, S, T, V, W, X.
- B ghi chuỗi `DD/MM/YYYY`. G/H ghi số thập phân (0.9794).
- Không dùng `append_values`/`insertDimension`/xoá dòng/Clear formatting.
- Dòng cần ghi > 2900 → dừng, báo chủ shop dựng thêm.

### Công thức phủ mọi dòng 2–3000

Tab mới chỉ có rubric mới, nên I, L, Q, S, T, V, W, X đều là công thức từ dòng 2
tới 3000 (đã nhân sẵn 04/12/2026). Không còn "hai đời" trong tab này — đời cũ
nằm nguyên ở tab 9.

### Column S — Tổng điểm (per row `r`)

```
=IF(Cr="";"";IF(NOT(OR(Pr="";Pr="Có số liệu"));"";IF(Fr*Gr>=1000;40;IF(Fr*Gr>=300;20;0))+CHOOSE(MAX(IF(Kr/1000*Jr>=60;3;IF(Kr/1000*Jr>=20;2;1));IF(AND(Mr>=500;Nr>=10);3;IF(Nr>=1;2;1)));5;20;35)+IF(Nr>=1;10;0)+IF(Or>=100;15;IF(Or>=60;10;0))))
```

Đọc: món thời trang (F×G) 40/20/0 · kênh mạnh hơn trong video (K/1000×J ≥60 /
≥20) và live (M≥500 & N≥10 / N≥1) → 35/20/5 · +10 nếu có live · GMV/khách
15/10/0. P ≠ Có số liệu → S trống.

### Column T — Kết quả (dòng ≥376)

```
=IF(Cr="";"";IF(Rr<>"";Rr;IF(NOT(OR(Pr="";Pr="Có số liệu"));"CHỜ ANH XEM";IF(Gr=0;IF(Hr>=0,3;"CHỜ ANH XEM";"KHÔNG DUYỆT");IF(Sr>=60;"DUYỆT";"KHÔNG DUYỆT")))))
```

Ngưỡng **`S>=60`** (60 điểm là DUYỆT).

### Column Q — Điểm thành phần (dòng ≥376)

```
=IF(OR(Cr="";Sr="");"";"Món "&IF(Fr*Gr>=1000;40;IF(Fr*Gr>=300;20;0))&" · Kênh "&CHOOSE(MAX(IF(Kr/1000*Jr>=60;3;IF(Kr/1000*Jr>=20;2;1));IF(AND(Mr>=500;Nr>=10);3;IF(Nr>=1;2;1)));5;20;35)&" · Live +"&IF(Nr>=1;10;0)&" · Khách "&IF(Or>=100;15;IF(Or>=60;10;0)))
```

### Column I, L — hiển thị (mọi dòng)

```
I: =IF(Cr="";"";IF(OR(Fr="";Gr="");"";ROUND(Fr*Gr;0)))
L: =IF(Cr="";"";IF(OR(Jr="";Kr="");"";ROUND(Kr/1000*Jr;1)))
```

### Column X — Lên Book (mọi dòng)

```
=IF(Cr="";"";IF(OR(Tr="DUYỆT";NOT(OR(Pr="";Pr="Có số liệu"));AND(Gr=0;Hr>=0,3));1;0))
```

X = 1 nghĩa là dòng này **có chỗ trên Book**. Điều kiện CHỜ ANH XEM được xét
độc lập với R, nên khi chủ shop ghi đè R = KHÔNG DUYỆT cho một dòng CHỜ, X vẫn
= 1 → dòng Book giữ nguyên vị trí (D hiện KHÔNG DUYỆT, chủ shop đặt G = Đã từ
chối). Không có X thì ghi đè sẽ rút dòng khỏi RANK và dồn mọi dòng Book sau
lên 1 bậc.

### Column W — RANK (mọi dòng)

```
=IF(AND(Cr<>"";Xr=1);234+SUMPRODUCT(($T$2:Tr="DUYỆT")*($C$2:Cr<>""))+SUMPRODUCT(($X$2:Xr=1)*($T$2:Tr<>"DUYỆT"));"")
```

= **234** (số dòng Book cũ đã đóng băng) + số dòng DUYỆT từ đầu tab tới đây +
số dòng X=1 nhưng T ≠ DUYỆT (CHỜ ANH XEM, hoặc CHỜ đã bị ghi đè KHÔNG DUYỆT).
Dãy RANK liên tục 235, 236, … Đã đối chiếu 04/12/2026: 240 dòng Book trước/sau
**giống hệt** tên + điểm; dòng thử CHỜ ANH XEM nhận RANK 241 → Book row 242.
⚠️ Số 234 là hằng — **đừng xoá/thêm dòng trong Book row 2–235**.

### Column V — Cảnh báo xử lý (dòng ≥376)

```
=IF(Cr="";"";TEXTJOIN(" | ";TRUE;IF(Tr="KHÔNG DUYỆT";"Nhắn KOC chọn hoàn tiền mẫu";IF(AND(Dr="Không";Tr="DUYỆT");"Đã tự duyệt (cộng tác <80%) - nhắc KOC lên bài";IF(Tr="CHỜ ANH XEM";"Chờ chủ shop xem - KHÔNG nhắn KOC";"")));IF(ISNUMBER(SEARCH("hết hàng";Ur));"Nhắn KOC chờ hàng";"");IF(OR(ISNUMBER(SEARCH("sai giới tính";Ur));ISNUMBER(SEARCH("không phù hợp";Ur)));"Nhắn KOC đổi mẫu khác";"")))
```

Không còn cờ `Rcm KOC thêm 1 sản phẩm` (bỏ 01/12/2026).

### Định dạng / dropdown / tô màu tab 2.Chấm KOC

- D:E, P, R dropdown như bảng trên. G:H và AB format `0.0%`; B format `dd/MM/yyyy`.
- Luật tô cột T: `DUYỆT` xanh lá, `KHÔNG DUYỆT` đỏ, `CHỜ ANH XEM` cam. Tên trùng
  ở C tô tím. Ô tìm **Z1**: `=AND(TRIM($Z$1)<>"";TRIM($C2)=TRIM($Z$1))` tô đỏ A:Y.
- Đã test 04/12/2026: dòng `Không tìm được hồ sơ` → T = CHỜ ANH XEM, V = "Chờ chủ
  shop xem - KHÔNG nhắn KOC", lên Book với D = CHỜ ANH XEM; dòng live 900K/20
  buổi + 1.200 món → 100 điểm, Q đúng. 22 KOC chấm 1–4/12 ra điểm **y hệt** tab cũ.

## Tab "3.Quản lý Book" (sheetId `1952146322`)

Only rows for DUYỆT KOC (và từ 01/12/2026: **cả CHỜ ANH XEM**) exist here,
auto-populated via the RANK key. Chủ shop **chỉ xem tab này**, nên mọi ca cần
anh quyết phải có mặt ở đây. **Từ 04/12/2026 A–D tra sang `'2.Chấm KOC'`**
(cột W = RANK, C = tên, S = điểm, T = kết quả).

| Col | Name | Type |
|---|---|---|
| A | STT (=RANK) | **Row 2–235: giá trị tĩnh** (234 KOC đời cũ, đóng băng 04/12/2026). **Row ≥236: formula** `=IF(ISNUMBER(MATCH(ROW()-1;'2.Chấm KOC'!$W:$W;0));ROW()-1;"")` |
| B | Tên KOC | row 2–235 tĩnh; row ≥236 **formula** `=IF($A236="";"";INDEX('2.Chấm KOC'!$C:$C;MATCH($A236;'2.Chấm KOC'!$W:$W;0)))` |
| C | Điểm | row 2–235 tĩnh; row ≥236 same INDEX/MATCH pattern pulling column S |
| D | Kết quả | row 2–235 tĩnh; row ≥236 same pattern pulling column T |
| E | Sản phẩm KOC yêu cầu | manual — chip dropdown, source `'0.Danh mục SKU'!$F$2:$F$45` |
| F | Sản phẩm gửi cho KOC | manual — same dropdown source as E |
| G | Hành động | manual — dropdown **4 giá trị (chủ shop rút gọn 04/12/2026)**: `Chưa bấm duyệt mẫu` / `Chờ anh duyệt tay` / `Đã duyệt` / `Đã từ chối`. Đã bỏ `Chờ KOC phản hồi thêm mẫu` (9 dòng cũ đang mang giá trị đó — Book 96, 101, 102, 104, 106, 109, 113, 119, 156 — đã chuyển về `Chưa bấm duyệt mẫu`). **Always write an explicit value, never leave blank.** |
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
| U | Ghi chú | manual (Book-specific notes, separate from tab 2's column U). Từ 01/12/2026 task ghi vào đây: lý do CHỜ ANH XEM, và `⭐ KOC tốt: …` |
| V | Tìm KOC | label |
| W | (live search input) | manual |

**Đổi cấu trúc 2026-10-28** (chủ shop chốt): khối theo dõi hiệu quả KOC được
gộp thẳng vào tab Book từ **cột I**, thay cho 2 cột cũ `Giá book` + `Deadline
đăng` (cả hai đều đang trống ở mọi dòng, không mất dữ liệu). `Ghi chú` và ô
`Tìm KOC` bị đẩy sang phải nhưng giữ nguyên — ô gõ tìm giờ là **W1** (công
thức tô sáng đã tự đổi thành `=AND(TRIM($W$1)<>"";TRIM($B2)=TRIM($W$1))`).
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
lẫn cột C tab mới. Giữ để đối chiếu lịch sử: cột D–I là 5 tiêu chí cũ (Cộng tác, Có SP liên quan, Số đơn, GPM
tổng, KH 18-34, Style kênh), K/L/O/P công thức đời cũ (dòng 2–375) và đời mới
tạm (376–3000, cột S–AA). Công thức đời cũ để tham khảo:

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
