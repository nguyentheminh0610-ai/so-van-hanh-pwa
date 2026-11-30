# Bộ chỉ số chấm điểm KOC mới — ĐỀ XUẤT (chưa áp dụng)

Ngày ghi: 26/11/2026. Trạng thái: **đề xuất + đã chạy thử 5 KOC**, chưa thay
công thức cột K. Cách chấm đang chạy thật vẫn là bảng trong SKILL.md Step 3.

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
| 3 | % GMV thời trang | Khối **Doanh số** → biểu đồ "GMV theo hạng mục sản phẩm" | **Cộng dồn %** của mọi hạng mục thời trang | % |
| 4 | GMV mỗi khách | Khối **Doanh số** → ô "GMV từ mỗi khách hàng" | Lấy nguyên. Nếu hiện dải (vd 129–258K) thì lấy **trung bình** | đồng |
| 5 | Live | Khối **LIVE** → "GPM LIVE" + số buổi LIVE | 0 buổi hoặc `--` = không live | đồng |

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

**3. % GMV thời trang** (chủ shop hỏi rõ 30/11/2026 — giải thích đầy đủ ở đây).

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

**4. GMV mỗi khách.** Chấm **MỘT CHIỀU**: chỉ trừ điểm khi THẤP hơn tầm shop.
Khách quen chi cao hơn giá shop là lợi thế (họ thấy đồ shop rẻ, dễ chốt), không
phải điểm trừ. Tầm shop là **150–170K** (chủ shop cho biết 26/11/2026) nhưng chủ
shop chốt **≥100K đã là Đạt** (30/11/2026) — khách chi 100K+ là đã mua được đồ shop.
⚠️ Với mốc 100K thì **cả 5 KOC đo thử đều ăn đủ 15 điểm** → mục này thành **lưới
chặn thuần** (chỉ chặn KOC bán đồ vài chục nghìn), không còn tác dụng phân loại.

**5. Live.** Gộp 2 thứ chủ shop quan tâm (có live hay không + hiệu quả live).
Mục đích: biết có đưa KOC này vào **Flash Sale cho nhà sáng tạo (live)** được
không, hay chỉ làm video. Trọng số thấp (10) vì là kênh phụ: không live vẫn
đậu được nếu 4 nhóm trên tốt. Mốc "GPM thấp" = **dưới 500K** (xem lý do ở mục B).

## B. KHUNG ĐIỂM — 3 BẬC (tổng 100, ngưỡng DUYỆT > 60)

Chủ shop chốt 30/11/2026: **gộp còn tối đa 3 bậc cho dễ nhớ**, thay bảng 5 bậc
cũ (bảng cũ giữ ở mục B-phụ dưới để đối chiếu).

Quy tắc: **Đạt = full điểm · Tạm = khoảng nửa điểm · Yếu = 0 (hoặc sàn nhỏ)**

| Chỉ số | Đạt | Tạm | Yếu |
|---|---|---|---|
| **1. Số món bán ra** | ≥1.000 → **30** | 300–999 → **15** | <300 → **0** |
| **2. DT mỗi video** | ≥60K → **25** | 20–60K → **15** | <20K → **5** |
| **3. % GMV thời trang** | ≥50% → **20** | 1–49% → **10** | 0% → **LOẠI THẲNG** |
| **4. GMV mỗi khách** | ≥100K → **15** | 60–100K → **8** | <60K → **0** |
| **5. Live** | GPM LIVE ≥500K → **10** | có live, GPM <500K → **5** | không live → **0** |

**5 mốc cần nhớ: 1.000 món · 60K/video · 50% thời trang · 100K/khách · GPM live 500K.**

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

### B-phụ. Bảng 5 bậc cũ (đã thay, giữ để đối chiếu)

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

| KOC | Số món (30) | DT/video (25) | % thời trang (20) | GMV/khách (15) | Live (10) | Tổng |
|---|---|---|---|---|---|---|
| thanhquyenreview1 | 7.780 → 30 | 81,6K → 25 | 99,25% → 20 | 129,3K → 15 | 45,3K/10 buổi → 5 | **95** |
| luckyboy2xxx | 5.320 → 30 | 46,1K → 15 | 7,11% → 10 | 311,6K → 15 | 2,3Tr/70 buổi → 10 | **80** |
| gucuaquatdca06 | 312 → 15 | 51,7K → 15 | 92,28% → 20 | 216,6K → 15 | không live → 0 | **65** |
| ducph282 | 976 → 15 | 19,4K → 5 | 99,80% → 20 | ~194K → 15 | 1,4Tr/75 buổi → 10 | **65** |
| minhrosivip | 146 → **0** | 14,3K → 5 | 96,92% → 20 | 215,5K → 15 | không live → 0 | **40** |

✅ **Không lật kết quả nào**: 4 DUYỆT + `minhrosivip` trượt, đúng như chủ shop
đã duyệt thật (trừ minhrosivip — phép thử, xem mục cuối).

✅ **Mốc chủ shop chốt 30/11 làm khoảng trống rộng ra**: nhóm đậu thấp nhất 65,
nhóm trượt 40 → ngưỡng **60 nằm giữa khoảng trống 40–65, an toàn**. Câu hỏi
"hạ ngưỡng xuống 55" trước đó **không cần nữa**. (Bản mốc cũ của Claude cho
55/65/65 nên ngưỡng 60 bị kẹp sát, giờ hết kẹp.)

Vẫn còn: `gucuaquatdca06` + `ducph282` cùng **65**, hơn ngưỡng 5 điểm. Nên chạy
thử thêm ~15 KOC xem vùng 60–70 có đông không.

Nhận xét rút ra từ bảng thành phần:

- **Số món** + **DT/video** tạo ra gần hết khoảng cách 95→40. Đây là phần phân
  loại thật. Mốc Số món siết lại (<300 = 0) càng làm 2 cột này quyết định.
- **GMV/khách: cả 5 KOC cùng 15 điểm** → với mốc ≥100K, mục này **không còn
  phân loại gì**, chỉ là lưới chặn KOC bán đồ vài chục nghìn. Chủ shop đã chốt
  mốc này, nên để nguyên 15 điểm; chỉ cần biết 15 điểm đó gần như ai cũng có.
- **Live quyết định 1 trường hợp**: bỏ mục live thì `ducph282` còn 55 → trượt,
  dù đó là KOC bán khoẻ nhất qua live (98,59% GMV từ LIVE).
- `minhrosivip` trượt vì **yếu đều cả 2 cột đầu** (146 món + view TB 108),
  không phải do một chỉ số lẻ.

So sánh với điểm theo công thức ĐANG CHẠY THẬT (cột K hiện nay):

| KOC | Công thức đang chạy | Bảng mới 3 bậc | Chênh |
|---|---|---|---|
| thanhquyenreview1 | 95 DUYỆT | 95 DUYỆT | 0 |
| luckyboy2xxx | 95 DUYỆT | 80 DUYỆT | −15 (thời trang chỉ 7%) |
| gucuaquatdca06 | 95 DUYỆT | 65 DUYỆT | −30 |
| ducph282 | 95 DUYỆT | 65 DUYỆT | −30 |
| minhrosivip | 75 DUYỆT | **40 KHÔNG DUYỆT** | −35, **lật kết quả** |

## Câu hỏi còn chờ chủ shop quyết

1. ✅ **ĐÃ CHỐT 30/11/2026** — mốc cả 5 chỉ số (xem mục B). Ngưỡng giữ **>60**,
   không cần hạ xuống 55 nữa vì khoảng trống 40–65 đã rộng.
2. **Thể thao có tính là hạng mục liên quan không?** `luckyboy2xxx` có 92,21%
   GMV là Thể thao, thời trang chỉ 7,11%, nên chỉ được 10/20 ở nhóm 3 — dù live
   rất mạnh (GPM LIVE 2,3Tr, 32,49K view/buổi). Đồ mặc nhà khá gần đồ thể thao.
3. **minhrosivip bị lật sang KHÔNG DUYỆT** (146 món, view TB 108, không live).
   Chủ shop xem có đúng ý mình không — đây là phép thử chính của bảng mới.
4. **Mốc GPM live 500K chỉ dựa trên 3 mẫu** — chủ shop muốn chắc thì Claude đo
   thêm ~10 KOC có live rồi chốt lại.
5. **Chạy thử thêm ~15 KOC** để xem vùng sát ngưỡng 60–70 có đông không, trước
   khi thay công thức cột K.
