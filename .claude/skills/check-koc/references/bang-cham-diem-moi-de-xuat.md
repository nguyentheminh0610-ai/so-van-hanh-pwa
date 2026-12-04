# Bộ chỉ số chấm điểm KOC mới — ✅ ĐÃ ÁP DỤNG 01/12/2026 (bản 3 cột)

Ngày ghi: 26/11/2026. **Chủ shop chốt và Claude đã đưa vào sheet ngày
01/12/2026** từ dòng 376 (STT 375) trở xuống. **04/12/2026: chuyển sang tab
mới "2.Chấm KOC"** (cột tiêu chí mới nằm ngay sau Số món, có cột Món thời trang
/ DT mỗi video / Điểm thành phần hiện sẵn; tab cũ lưu trữ ở cuối). Rubric đang
chạy thật nằm ở SKILL.md Step 3; công thức + chữ cái cột thật ở sheet-structure.md. File này giữ **lịch sử
đi tới quyết định** (các bản 5 cột / 3 bậc / đổi chỗ Live…) và dữ liệu chạy thử.

## BẢN CHỐT 01/12/2026 — 3 cột (thay mọi bảng bên dưới)

| Cột | Đạt | Tạm | Yếu |
|---|---|---|---|
| 1. Số món thời trang = số món × % thời trang | ≥1.000 → **40** | 300–999 → **20** | <300 → **0** |
| 2. Kênh bán hàng, lấy kênh mạnh hơn | Video ≥60K/video **hoặc** Live GPM ≥500K & ≥10 buổi → **35** | Video 20–60K **hoặc** có live chưa đạt → **20** | cả hai yếu → **5** |
| 2b. Có live | **+10** | | |
| 3. GMV mỗi khách | ≥100K → **15** | 60–100K → **10** | <60K → **0** |

DUYỆT khi **≥60**. % thời trang = 0 → KHÔNG DUYỆT, trừ khi "Khác" ≥30% → CHỜ
ANH XEM. KOC mới / không tìm được hồ sơ → CHỜ ANH XEM, không nhắn, lên Book
cho chủ shop quyết. ⭐ KOC tốt = ≥85 hoặc live đạt chuẩn.

Vì sao gộp 5 cột thành 3 (chủ shop OK 01/12/2026): bảng 5 cột **phạt cả KOC
chuyên live lẫn chuyên video** (chỉ ai giỏi cả 2 kênh mới ăn đủ 45 điểm),
**số món không phân biệt ngành** (KOC bán 5.000 món đồ gia dụng vẫn 30 điểm khi
thời trang chỉ còn 10), và **ngưỡng 60 thực chất là 65** vì bậc điểm lẻ 8.
Gộp kênh + nhân số món với % thời trang + mọi bậc chia hết cho 5 sửa cả 3 cùng
lúc. Chạy thử 5 KOC: 100 / 80 / 80 / 35 / 20 — `gucuaquatdca06` (312 món × 92% =
288, không live) và `minhrosivip` trượt; chủ shop chấp nhận.

Bỏ hẳn bước mời KOC "review thêm mẫu" (cờ Rcm) theo yêu cầu chủ shop 01/12/2026.

---

## LỊCH SỬ (các bản trước khi chốt)

Liên quan: [style-kenh-de-xuat.md](style-kenh-de-xuat.md) (cột I).

## Chỉ số chủ shop quan tâm (nêu 26/11/2026)

Số món bán ra · GMV từ mỗi khách hàng · GMV theo hạng mục SP · GPM video ·
lượt xem TB video · hiệu quả live · có live hay không.

## Nơi lấy số — TẤT CẢ nằm trên 1 trang (xác minh thật 26/11/2026)

Trang chi tiết nhà sáng tạo: `seller-vn.tiktok.com/affiliate/creator/detail?cid=…`
(vào bằng `seller-vn.tiktok.com/affiliate/creator` → ô tìm kiếm → click gợi ý →
click tên ở bảng kết quả; hồ sơ mở ở **tab mới**).

Khối "Doanh số" cho: GMV, Số món bán ra, GPM (tổng), **GMV từ mỗi khách hàng**,
**GMV từ mỗi kênh bán hàng** (Video / Thẻ SP / LIVE theo %), GMV theo hạng mục.
Khối "Video" cho: **GPM video**, số video, **Lượt xem video trung bình**.
Khối "LIVE" cho: **GPM LIVE**, số buổi LIVE, lượt xem LIVE TB.

Lấy nhanh bằng `javascript_tool` trên tab hồ sơ:

```js
(()=>{const t=document.body.innerText;const m=t.match(/GMV\s*\n[\s\S]*?(?:Xu hướng|Video ví dụ)/);return m?m[0].slice(0,2200):t.slice(0,1500)})()
```

⚠️ **GPM ở khối "Doanh số" KHÁC GPM video.** Cột G hiện nay đang ghi GPM tổng.
Với KOC bán chủ yếu qua live, GPM tổng cao vống lên so với GPM video: `ducph282`
có GPM tổng 1,2Tr nhưng **GPM video chỉ 77,3K** (98,59% GMV đến từ LIVE).
Nếu đổi sang bộ chỉ số mới phải nói rõ lấy GPM nào.

## A. Cách tính từng chỉ số (lấy số ở đâu, tính thế nào)

| # | Chỉ số | Lấy ở đâu trên hồ sơ KOC | Cách tính | Đơn vị |
|---|---|---|---|---|
| 1 | Số món bán ra | Khối **Doanh số** → ô "Số món bán ra" | Lấy nguyên con số. **KHÔNG dùng GMV** | món |
| 2 | DT mỗi video | Khối **Video** → "GPM video" + "Lượt xem video trung bình" | `view TB ÷ 1.000 × GPM video` | đồng |
| 3 | Live | Khối **LIVE** → "GPM LIVE" + số buổi LIVE | 0 buổi hoặc `--` = không live | đồng |
| 4 | GMV mỗi khách | Khối **Doanh số** → ô "GMV từ mỗi khách hàng" | Lấy nguyên. Nếu hiện dải (vd 129–258K) thì lấy **trung bình** | đồng |
| 5 | % GMV thời trang | Khối **Doanh số** → biểu đồ "GMV theo hạng mục sản phẩm" | **Cộng dồn %** của mọi hạng mục thời trang | % |

Chi tiết từng chỉ số:

**1. Số món bán ra.** Con số thô, không quy ra tiền. Mục đích: KOC đã bán được
hàng thật chưa, hay chỉ mới đi xin mẫu. Dùng số món thay GMV vì GMV bị méo bởi
giá sản phẩm (bán 1 cái điện thoại = bán 20 bộ đồ ngủ).

**2. DT mỗi video** = chỉ số GỘP của 2 thứ chủ shop quan tâm (GPM video + lượt
xem TB). Ý nghĩa: **một video của KOC này thường bán ra bao nhiêu tiền cho shop**.
Gộp lại để tránh 2 cái bẫy: GPM cao vống nhưng video chỉ vài trăm view, hoặc
view triệu nhưng không ai mua.
Ví dụ `thanhquyenreview1`: view TB 466, GPM video 175,1K →
`466 ÷ 1.000 × 175.100 = 81.597` ≈ **81,6K/video**.
⚠️ Phải lấy **GPM video** ở khối Video, KHÔNG lấy GPM tổng ở khối Doanh số
(xem cảnh báo ngay trên).

**3. Live** (vị trí 3, **20 điểm** — chủ shop chốt 30/11/2026, xem mục B).
Gộp 2 thứ chủ shop quan tâm (có live hay không + hiệu quả live). Mục đích: biết
có đưa KOC này vào **Flash Sale của nhà sáng tạo (live)** được không, hay chỉ làm
video. Lấy **GPM LIVE** ở khối LIVE, kèm **số buổi LIVE** (số buổi cho biết live
đều đặn hay lác đác).
Mốc "GPM thấp" = **dưới 500K**. Dải thật đo được rất xa nhau: 45,3K (10 buổi) /
1,4Tr (75 buổi) / 2,3Tr (70 buổi) → ai live đều đặn thì GPM tiền triệu, ai live
lác đác thì vài chục nghìn. ⚠️ Chỉ 3 mẫu nên mốc này còn TẠM.

**4. GMV mỗi khách.** Chấm **MỘT CHIỀU**: chỉ trừ điểm khi THẤP hơn tầm shop.
Khách quen chi cao hơn giá shop là lợi thế (họ thấy đồ shop rẻ, dễ chốt), không
phải điểm trừ. Tầm shop là **150–170K** (chủ shop cho biết 26/11/2026) nhưng chủ
shop chốt **≥100K đã là Đạt** (30/11/2026) — khách chi 100K+ là đã mua được đồ shop.
⚠️ Với mốc 100K thì **cả 5 KOC đo thử đều ăn đủ 15 điểm** → mục này thành **lưới
chặn thuần** (chỉ chặn KOC bán đồ vài chục nghìn), không còn tác dụng phân loại.

**5. % GMV thời trang** (chủ shop hỏi rõ 30/11/2026 — giải thích đầy đủ ở đây;
**10 điểm**, vị trí cuối).

Nguồn: biểu đồ tròn **"GMV theo hạng mục sản phẩm"** trong khối Doanh số của hồ
sơ KOC. Biểu đồ liệt kê từng ngành hàng KOC đã bán được, kèm % doanh thu.

Cách tính: **cộng % của mọi dòng thuộc thời trang**. Danh sách ngành thời trang
đúng theo tên TikTok dùng:

- Trang phục nam & đồ lót
- Trang phục nữ & đồ lót
- Phụ kiện thời trang
- Giày dép
- Hành lý & túi xách
- Thời trang trẻ em
- Thời trang Hồi giáo

Dòng **"Khác" KHÔNG tính**. Thể thao hiện cũng KHÔNG tính (câu hỏi còn treo,
xem mục cuối file).

Ví dụ thật:

| KOC | Biểu đồ GMV | % thời trang |
|---|---|---|
| `ducph282` | Trang phục nữ 99,80%, còn lại lẻ | **99,80%** |
| `luckyboy2xxx` | Thể thao 92,21%, Trang phục nữ 7,11% | **7,11%** |
| `landoxinhhh` | Trang phục nữ 20% + Hành lý & túi xách 6% | **26%** |

⚠️ **Thực tế chỉ số này gần như NHỊ PHÂN.** Đo 5 KOC: 4 bạn bán đồ mặc đều
**92–99,8%**, bạn không bán đồ mặc chỉ **7,11%**. Không ai nằm giữa. Nghĩa là nó
hoạt động như câu hỏi "KOC này có lấy đồ mặc làm nghề chính hay không", và bậc
**Tạm (1–49%) sẽ rất ít gặp**. Mốc 50% vì vậy là chỗ chia hợp lý.

Đây là bản nâng cấp của cột E hiện nay (Có/Không) thành chấm theo mức độ, nhưng
**vẫn giữ vai trò điều kiện loại**: 0% thời trang = loại thẳng, như cột E nay.

## B. KHUNG ĐIỂM — 3 BẬC (tổng 100, ngưỡng DUYỆT > 60)

Chủ shop chốt 30/11/2026: **gộp còn tối đa 3 bậc cho dễ nhớ**, thay bảng 5 bậc
cũ (bảng cũ giữ ở mục B-phụ dưới để đối chiếu).

Quy tắc: **Đạt = full điểm · Tạm = khoảng nửa điểm · Yếu = 0 (hoặc sàn nhỏ)**

| # | Chỉ số | Đạt | Tạm | Yếu |
|---|---|---|---|---|
| **1** | Số món bán ra | ≥1.000 → **30** | 300–999 → **15** | <300 → **0** |
| **2** | DT mỗi video | ≥60K → **25** | 20–60K → **15** | <20K → **5** |
| **3** | **Live** | GPM LIVE ≥500K → **20** | có live, GPM <500K → **10** | không live → **0** |
| **4** | GMV mỗi khách | ≥100K → **15** | 60–100K → **8** | <60K → **0** |
| **5** | **% GMV thời trang** | ≥50% → **10** | 1–49% → **5** | 0% → **LOẠI THẲNG** |

**5 mốc cần nhớ: 1.000 món · 60K/video · GPM live 500K · 100K/khách · 50% thời trang.**
Thang điểm **giảm dần đều 30 · 25 · 20 · 15 · 10**.

**Chủ shop chốt 30/11/2026 (lần 2): ĐỔI CHỖ Live ↔ % GMV thời trang.** Live lên
vị trí 3 ăn **20 điểm**, thời trang xuống vị trí 5 còn **10 điểm**. Lý do chủ shop
nêu: *"live quan trọng nên cho nhiều điểm hơn"* — KOC biết live mới dùng được cho
**Flash Sale của nhà sáng tạo**. Thời trang dù chỉ còn 10 điểm **vẫn giữ quyền
loại thẳng** khi = 0%, nên vai trò chặn không mất.

⚠️ **Hệ quả phải biết: KOC không live chỉ còn tối đa 80 điểm**, phải đạt **61/80**
mới qua ngưỡng >60 → buộc phải mạnh ở 2 cột đầu. KOC Tạm cả 2 cột đầu sẽ trượt
(xem ca `gucuaquatdca06` ở bảng chạy thử). Nếu chủ shop muốn nới cho nhóm không
live: cho bậc "không live" **8 điểm** thay vì 0 → `gucuaquatdca06` được 63, đậu sát.

Chủ shop chốt thêm 30/11/2026 (thay mốc Claude đề xuất trước đó):
- **Số món: Tạm = 300–999, Yếu = <300 → 0 điểm** (trước Claude để Tạm 100–999,
  Yếu <100). Siết lại khúc dưới: KOC dưới 300 món coi như chưa chứng minh được gì.
- **GMV mỗi khách: ≥100K đã là Đạt** (trước Claude để ≥150K theo đúng tầm shop
  150–170K). Nới ra vì khách chi 100K+ là đã mua được đồ shop.
- **GPM live mốc 500K** — Claude đề xuất, dựa trên dải thật đo được: 3 KOC có
  live là 45,3K (10 buổi) / 1,4Tr (75 buổi) / 2,3Tr (70 buổi). Mốc 50K ban đầu
  quá thấp, ai live thật sự cũng vượt. 500K nằm giữa khoảng trống 45K→1,4Tr.
  ⚠️ **Chỉ có 3 mẫu → mốc này là TẠM**, cần đo thêm ~10 KOC có live mới chốt.

**Kết quả:** tổng **> 60** → DUYỆT · đúng 60 hoặc thấp hơn → KHÔNG DUYỆT ·
% thời trang = 0 → KHÔNG DUYỆT bất kể tổng điểm.
Cột "Cộng tác ≥80%" vẫn **không tính điểm**, chỉ bật tin nhắc lên bài như nay.

⚠️ **Bậc "Yếu" của chỉ số 2 để sàn 5 điểm, không để 0** — có chủ ý. Thử để 0 thì
`ducph282` (DT/video 19,4K, chỉ hụt mốc 20K một chút) tụt xuống đúng 60 → trượt,
trong khi đó là KOC bán live khoẻ nhất nhóm (GPM LIVE 1,4Tr, 976 món) và chủ shop
đã duyệt thật. Một chỉ số hụt mốc không được "giết" cả hồ sơ.

### B-phụ. Bảng 5 bậc cũ (đã thay, giữ để đối chiếu — lưu ý trọng số Live/thời
trang ở bảng này là bản TRƯỚC khi đổi chỗ 30/11)

| Chỉ số | Bậc 1 | Bậc 2 | Bậc 3 | Bậc 4 | Bậc 5 |
|---|---|---|---|---|---|
| Số món | ≥1.000 → 30 | 300–999 → 22 | 100–299 → 14 | 30–99 → 6 | <30 → 0 |
| DT/video | ≥80K → 25 | 40–80K → 18 | 20–40K → 10 | <20K → 3 | — |
| % thời trang | ≥50% → 20 | 20–49% → 14 | 1–19% → 8 | 0% → LOẠI | — |
| GMV/khách | ≥150K → 15 | 100–150K → 10 | 60–100K → 5 | <60K → 0 | — |
| Live | ≥50K → 10 | có live → 5 | không live → 0 | — | — |

## ⚠️ Bài học từ lượt chạy thử: mốc nhóm 2 ban đầu SAI 50–100 lần

Mốc Claude đoán lúc đầu (≥5tr / 2–5tr / 500k–2tr / <500k) làm **cả 5 KOC đều
rơi xuống 3 điểm**, mục này mất hết tác dụng phân loại. Lý do: "Lượt xem video
trung bình" trên TikTok Shop là của **video có link bán hàng**, thực tế chỉ
**108–466 view**, không phải chục nghìn. DT kỳ vọng/video thật chỉ 14K–82K.
Mốc ở bảng trên đã sửa theo dải thật đo được. **Mọi mốc tiền phải đo rồi mới
chốt, không đoán.**

## Dữ liệu thật 5 KOC DUYỆT gần nhất (đo 26/11/2026, kỳ 25/10–24/11/2026)

| KOC | Số món | GPM video | View TB | DT/video | % thời trang | GMV/khách | LIVE |
|---|---|---|---|---|---|---|---|
| thanhquyenreview1 | 7.780 | 175,1K | 466 | 81,6K | 99,25% | 129,3K | GPM 45,3K · 10 buổi |
| gucuaquatdca06 | 312 | 205,1K | 252 | 51,7K | 92,28% | 216,6K | không live |
| ducph282 | 976 | 77,3K | 251 | 19,4K | 99,80% | 129–258K | GPM 1,4Tr · 75 buổi |
| minhrosivip | 146 | 132K | 108 | 14,3K | 96,92% | 215,5K | không live |
| luckyboy2xxx | 5.320 | 139,6K | 330 | 46,1K | 7,11% | 311,6K | GPM 2,3Tr · 70 buổi |

Điểm THÀNH PHẦN theo **khung 3 bậc** (bản đang dùng, chốt 30/11/2026):

| KOC | Số món (30) | DT/video (25) | Live (20) | GMV/khách (15) | % thời trang (10) | Tổng |
|---|---|---|---|---|---|---|
| thanhquyenreview1 | 7.780 → 30 | 81,6K → 25 | 45,3K/10 buổi → 10 | 129,3K → 15 | 99,25% → 10 | **90** |
| luckyboy2xxx | 5.320 → 30 | 46,1K → 15 | 2,3Tr/70 buổi → 20 | 311,6K → 15 | 7,11% → 5 | **85** |
| ducph282 | 976 → 15 | 19,4K → 5 | 1,4Tr/75 buổi → 20 | ~194K → 15 | 99,80% → 10 | **65** |
| gucuaquatdca06 | 312 → 15 | 51,7K → 15 | không live → **0** | 216,6K → 15 | 92,28% → 10 | **55** ⚠️ |
| minhrosivip | 146 → **0** | 14,3K → 5 | không live → 0 | 215,5K → 15 | 96,92% → 10 | **30** |

⚠️ **`gucuaquatdca06` LẬT sang KHÔNG DUYỆT (65 → 55)** sau khi Live lên 20 điểm.
Bạn này không live nên mất trắng 20 điểm thay vì 10. **Chủ shop đã duyệt thật
bạn này** → cần xác nhận có đúng ý không (phép thử thứ 2, cùng `minhrosivip`).

Nhìn hồ sơ thì trượt cũng có lý: chỉ 312 món, DT/video 51,7K — **Tạm cả 2 cột
đầu**, lại không live, không mặt nào nổi trội. Trước đây bạn ấy đậu chủ yếu nhờ
20 điểm thời trang, mà đó là điểm gần như mọi KOC bán đồ mặc đều có.

Thứ tự sau khi đổi: 2 KOC live mạnh (`luckyboy2xxx`, `ducph282`) được nâng lên,
2 KOC không live bị đẩy xuống — đúng ý "live quan trọng hơn".

Nhận xét rút ra từ bảng thành phần:

- **Số món** + **DT/video** + **Live** là 75/100 điểm → đây là phần phân loại
  thật. Mốc Số món siết lại (<300 = 0) và Live lên 20 càng làm 3 cột này quyết định.
- **GMV/khách: cả 5 KOC cùng 15 điểm** → với mốc ≥100K, mục này **không còn
  phân loại gì**, chỉ là lưới chặn KOC bán đồ vài chục nghìn. Chủ shop đã chốt
  mốc này, nên để nguyên 15 điểm; chỉ cần biết 15 điểm đó gần như ai cũng có.
- **% thời trang cũng gần như ai cũng ăn đủ** (4/5 KOC được 10/10) vì chỉ số này
  nhị phân. Sau khi hạ xuống 10 điểm thì **25/100 điểm là phần "gần như mặc định"**
  (GMV/khách 15 + thời trang 10). Thực tế KOC đua nhau trên 75 điểm còn lại.
- `minhrosivip` trượt vì **yếu đều cả 2 cột đầu** (146 món + view TB 108),
  không phải do một chỉ số lẻ.

So sánh với điểm theo công thức ĐANG CHẠY THẬT (cột K hiện nay):

| KOC | Công thức đang chạy | Bảng mới 3 bậc | Chênh |
|---|---|---|---|
| thanhquyenreview1 | 95 DUYỆT | 90 DUYỆT | −5 |
| luckyboy2xxx | 95 DUYỆT | 85 DUYỆT | −10 |
| ducph282 | 95 DUYỆT | 65 DUYỆT | −30 |
| gucuaquatdca06 | 95 DUYỆT | **55 KHÔNG DUYỆT** | −40, **lật kết quả** |
| minhrosivip | 75 DUYỆT | **30 KHÔNG DUYỆT** | −45, **lật kết quả** |

## Câu hỏi còn chờ chủ shop quyết

1. ✅ **ĐÃ CHỐT 30/11/2026** — mốc + trọng số + thứ tự cả 5 chỉ số (xem mục B).
   Ngưỡng giữ **>60**.
2. ⚠️ **`gucuaquatdca06` bị lật sang KHÔNG DUYỆT (55)** sau khi Live lên 20 điểm
   — chủ shop đã duyệt bạn này thật. Xác nhận có đúng ý không. Nếu muốn nới cho
   nhóm không live: bậc "không live" cho **8 điểm** thay vì 0 → bạn ấy được 63.
3. ⚠️ **`minhrosivip` bị lật sang KHÔNG DUYỆT (30)** (146 món, view TB 108,
   không live). Phép thử chính của bảng mới.
4. **Thể thao có tính là hạng mục liên quan không?** `luckyboy2xxx` có 92,21%
   GMV là Thể thao, thời trang chỉ 7,11%, nên chỉ được 5/10 ở nhóm 5 — dù live
   rất mạnh (GPM LIVE 2,3Tr, 32,49K view/buổi). Đồ mặc nhà khá gần đồ thể thao.
   (Sau khi thời trang hạ xuống 10 điểm thì việc này **ít quan trọng hơn trước**:
   chỉ ảnh hưởng 5 điểm.)
5. **Mốc GPM live 500K chỉ dựa trên 3 mẫu** — giờ Live ăn 20 điểm nên mốc này
   **quan trọng gấp đôi trước**. Nên để Claude đo thêm ~10 KOC có live rồi chốt lại.
6. **Chạy thử thêm ~15 KOC** trước khi thay công thức cột K — đặc biệt cần xem
   tỷ lệ KOC không live bị trượt có cao quá không.
