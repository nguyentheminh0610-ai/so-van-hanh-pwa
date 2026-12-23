# Quy chế lương NV đóng đơn + hệ thống nhân sự kho

## ★★ ĐANG DÙNG TỪ 1/2027: hai bản part-time / full-time 100đ/đơn (chủ shop chốt trưa 22/12/2026)

**Thay hẳn bản 300đ/đơn** (chốt 21–22/12, ngay dưới). Bảng tiền từng khoản nằm ở
[luong-kho-ban-du-phong-part-full.md](luong-kho-ban-du-phong-part-full.md), đọc file đó để
biết mức. **Giáp và Vinh đều part-time** từ tháng 1/2027. Tháng 12/2026 vẫn trả theo luật cũ.

Cách tính chủ shop chốt cùng lúc:
- **Trễ đơn đặt trước 16h đếm theo ĐIỂM TRỄ** (từ 1/1/2027; chủ shop chốt tối 22/12/2026, thay cho
  "mỗi ngày còn tồn tính thêm 1 đơn" chốt trưa cùng ngày, và "+10 điểm mỗi tối" của tháng 12/2026).
  Lời chủ shop: "các đơn bị trễ từ 1 ngày trở lên và các đơn gửi bù bị trễ trong ngày sẽ tính là 2 điểm trễ".
  - Đơn sàn, 20:00 ngày đến hạn hãng chưa lấy: **1 điểm**. Trễ từ 1 ngày trở lên: **2 điểm mỗi ngày** còn tồn
    (cộng dồn 1, 3, 5...).
  - **Đơn gửi bù** (việc "Gửi đơn bù" trên Sổ Kho) lên sổ trước 16h mà 20:00 kho chưa tích đi: **2 điểm ngay
    trong ngày**, mỗi ngày sau còn tồn thêm 2 điểm. Lên sổ sau 16h thì hạn là hôm sau. Đơn bù cũng cộng vào mẫu.
  - Miễn 3 ngày "Hết hàng", bỏ hoả tốc, Chủ nhật, ngày lễ giữ như cũ. Mức 1% / 3% và 5.000đ giữ nguyên, tính
    trên điểm trễ (5.000đ mỗi điểm vượt).
  - 2 điểm là **cho mỗi ngày** còn tồn, không phải 2 điểm 1 lần (chủ shop xác nhận 24/12/2026: "Đúng, mỗi ngày").
  - Đơn bù lấy mốc **kho tích đi** vì đơn bù tạo thẳng trên SPX, Sapo không có (Claude chọn, đã nói với chủ shop).
  - Tháng 12/2026: đơn sàn giữ +10 mỗi tối; riêng đơn gửi bù tính từ 23/12/2026 (xem "Bổ sung 23/12/2026" cuối file).
- **Tháng có 2 bạn: chia đều** cả thưởng lẫn phạt trễ, vì tỷ lệ trễ là số chung cả kho.
- Đơn đóng chung: mỗi bạn 0,5 đơn (50đ), lỗi thì mỗi bạn 0,5 lỗi.

**Code đã lên web 22/12/2026** (Sổ Kho + Sổ Vận Hành, hàm `pay27Compute`; job 20:00 tự đổi cách
đếm trễ từ 1/1/2027). `sokho-luong-moi/08-luong-2027.sql` **ĐÃ CHẠY 23/12/2026** trên Supabase (Claude chạy
qua Chrome TikTok/Sapo, Chrome này đang đăng nhập Supabase): có cột `loai_hd` (Giáp, Vinh = part) và bảng
`warehouse_payroll_notes`, đã thử ghi, chặn trùng, xoá.

### ★ Chủ shop TỰ SỬA CON SỐ trên Sổ Kho (chốt 23/12/2026)

**Từ 1/2027, số đang áp dụng nằm ở bảng `warehouse_payroll_config`, KHÔNG phải ở file này hay trong code.** Các mức ghi
trong 2 file quy chế chỉ là số gốc. Cần biết mức hiện tại thì đọc bảng đó (ai cũng đọc được), chưa có dòng nào = số gốc.
- Lý do: chủ shop muốn đổi tiền mỗi đơn, giờ chốt 16h, điểm trễ, mốc % lỗi, mức phạt mà "đỡ phải nói e mỗi lần thay đổi".
- Chỗ sửa: Sổ Kho > nút ✎ ở "Đang trực" > Nhân sự > **Cài đặt lương**, nhập PIN 4 số. PIN mã hoá trên Supabase (bảng
  `payroll_pin`, sai 5 lần khoá 15 phút). **Không bao giờ ghi PIN vào repo**; quên thì đặt lại bằng câu cuối file
  `sokho-luong-moi/10-cai-dat-luong.sql`.
- Mỗi lần lưu là 1 dòng mới, áp dụng **từ tháng chủ shop chọn**; tháng đã qua bị khoá. Bộ số của tháng M = dòng có `tu_thang`
  lớn nhất mà ≤ M, trùng thì lấy dòng lưu sau cùng.
- 4 nơi đọc chung: Sổ Kho và Sổ Vận Hành (`pay27Cfg` + `pay27Compute`, 2 bản phải giống hệt), job 20:00
  `tools/sync_cutoff_daily.py` và `tools/sync_late_orders.py` (qua `tools/cau_hinh_luong.py`).
- Đổi giờ chốt hoặc điểm trễ giữa tháng: chỉ các tối sau đó tính theo số mới, điểm đã ghi không tính lại.
- Muốn thêm khoản lương mới hoặc đổi kiểu tính thì vẫn phải sửa code. Đừng tự sửa số gốc trong code theo lời chủ shop:
  bảo chủ shop đổi ở Cài đặt lương.

Claude đề xuất, chủ shop không phản đối (hỏi lại nếu gặp ca thật):
- Mốc gắn bó cũ (1tr/6 tháng, Giáp tới 4/2027) bỏ, tính mới từ tháng 1/2027.
- Đơn vượt bị lẻ thì làm tròn xuống. Nghỉ Chủ nhật cũng tính là ngày nghỉ.
- Vào làm giữa tháng: tháng đầu chưa thưởng, chưa phạt. Nghỉ việc giữa tháng: thưởng chia 2,
  không có chuyên cần và gắn bó.
- Ngày lễ x2: cộng thêm đúng 1 ngày lương cứng (part 83k, full 167k) nếu hôm đó có quét đơn.

## BẢN 300đ/đơn (chốt 21/12, sửa rạng sáng 22/12/2026) — ĐÃ BỊ THAY, giữ để đối chiếu

**Áp dụng:** từ tháng 1/2027, cho cả Giáp và Vinh. Kho chỉ cần **1 bạn** đóng đơn.
(Ghi lúc đó, nay đã sửa) **CHƯA sửa code:** Sổ Kho (khối PAYNEW-CORE) và `init.js` (`tinhLuongKhoThangMoi`)
vẫn tính theo luật cũ (quỹ cứng theo số người, 2.000đ/kiện hoàn, thưởng 500k…) —
phải sửa trước kỳ lương tháng 1/2027 (trả 5/2/2027).

**Vì sao đổi (bối cảnh để phiên sau hiểu):** đơn lệch mùa rất mạnh — hè (T3–T8/2026)
283–467 đơn gửi/tháng, cao điểm 6.412 (T11/2026). Chủ shop sợ: hè ít việc lương
không đủ giữ người; nghỉ nhiều phải tự làm; không tích hoàn/kiểm hàng; cố tình
đóng chậm. Mục tiêu giá thành khoảng **30k/giờ lúc cao điểm, ≤60k/giờ mùa hè**
(giả định tốc độ chậm nhất chấp nhận 60 đơn/giờ, thực tế 60–100 đơn/giờ, việc phụ
1h–1h30/ngày). Trần **8tr/bạn/tháng**. Không quy định giờ làm để không ai được lợi
khi làm chậm: lương cứng trả cố định, xong việc thì về.

### BẢN QUY CHẾ (chủ shop duyệt 22/12/2026 — thay bản 21/12/2026)

#### 1. Thu nhập
| Khoản | Số tiền |
|---|---|
| Lương cứng | 2,5tr/tháng |
| Nghỉ từ ngày thứ 4 trong tháng | −83k/ngày |
| Tiền đơn | 300đ/đơn |
| Tích hoàn | 1.000đ/kiện |
| Gắn bó | 200k/tháng |

Ghi chú:
- Gắn bó: cộng dồn 200k mỗi tháng, trả 3 tháng 1 lần. Ví dụ làm đủ tháng 1, 2, 3 thì
  nhận 600k cùng lương tháng 3. **Nghỉ việc giữa quý thì không trả phần đã cộng dồn**
  (chủ shop chốt 22/12/2026).
- Đi làm ngày lễ theo quy định nhà nước: x2 lương cứng ngày đó.

#### 2. Thưởng, phạt
| Khoản | Mức | Thưởng/phạt | Ví dụ |
|---|---|---|---|
| Lỗi kho vận (ví dụ 2.000 đơn) | < 0,1% | **+500k** | 1 lỗi |
| | ≥ 0,1% và < 0,3% | **+300k** | 4 lỗi |
| | ≥ 0,3% và ≤ 0,5% | 0đ | 8 lỗi |
| | > 0,5% | **−30k/đơn vượt** | 14 lỗi, vượt 4: −120k |
| Trễ đơn đặt trước 16h (ví dụ 1.800 đơn) | < 1% | **+300k** | Trễ 10 đơn |
| | ≥ 1% và ≤ 3% | 0đ | Trễ 40 đơn |
| | > 3% | **−5k/đơn vượt** | Trễ 70 đơn, vượt 16: −80k |
| Chuyên cần | Đi đủ tháng, ngày nào cũng gửi ảnh dọn kho | **+300k** | Đủ cả tháng |
| | Nghỉ hoặc thiếu ảnh ≥ 1 ngày | 0đ | Quên ảnh 1 ngày |

**Tổng phạt không giới hạn** (chủ shop chốt 22/12/2026, không lấy đề xuất trần 500k/tháng).

#### 3. Công việc và ngày nghỉ
- Giờ làm: không quy định giờ đến, giờ về.
- Báo nghỉ: trước 1 ngày.
- Nghỉ việc: báo trước 15 ngày và kèm người mới 3 ngày.

#### 4. Quy định khác
- Thử việc 3 ngày: 41.500đ/ngày (chủ shop chốt 22/12/2026: bằng một nửa, thay cho 83k/ngày).
- Gói sai màu giấy ([giay-goi-giay-in.md](giay-goi-giay-in.md)): đền theo **giá nhập**
  nếu khách báo thiếu hàng (22/12/2026, thay cho "đền theo giá sản phẩm").
- Trả lương: **ngày 5 hằng tháng** (22/12/2026, thay cho "ngày 1–5").

### Ghi chú nội bộ (không nằm trong bản quy chế)
- Có 2 bản part-time / full-time 100đ/đơn, **đã áp dụng thay bản này** từ trưa 22/12/2026:
  [luong-kho-ban-du-phong-part-full.md](luong-kho-ban-du-phong-part-full.md).
- **Part-time / full-time (chủ shop chốt 22/12/2026):** bản quy chế trên là chuẩn của 1 nhân
  viên **part-time**. **Full-time: lương cứng x2 = 5tr/tháng**, tiền đơn, tích hoàn, thưởng
  phạt, gắn bó giữ nguyên.
- Đổi ngày 22/12/2026 so với bản 21/12: lỗi cũ 400k/300k, phạt 20k/đơn vượt; trễ 16h
  cũ < 2% được 200k, > 5% trừ 200k. Không cộng dồn với luật 30/11/2026.
- Tính theo % cả tháng ít đơn. Tỷ lệ trễ lấy `warehouse_cutoff_daily` (điểm trễ); lỗi
  lấy `warehouse_error_log`, tính theo ngày tích đơn.
- Đơn đóng chung: mỗi người 0,5 đơn, lỗi thì mỗi người 0,5 lỗi (chốt lại 22/12/2026, xem mục 3 luật cũ).
- Các ý chốt 21/12, chủ shop bảo bỏ khỏi bản viết 22/12 cho gọn, không nói là đổi luật:
  đơn sau 16h không bắt buộc nhưng khuyến khích đóng luôn; trước khi về tích hoàn, kiểm
  hàng nhập, dọn kho; nên nghỉ Chủ nhật; nghỉ lễ tính vào 3 ngày được nghỉ; ngày bạn
  nghỉ, chủ shop đóng thì tiền đơn tính cho chủ shop. Ảnh dọn kho gửi nhóm Zalo.
- Báo nghỉ trước 1 ngày cho mọi ngày, kể cả ngày sale kép (chủ shop chốt 22/12/2026,
  thay cho "ngày thường 2 ngày, sale kép 7 ngày").
- Cũng bỏ khỏi bản viết 22/12 cho gọn: 3 ngày kèm người mới không lương; thử việc vẫn
  tính tiền đơn và tích hoàn, không thưởng, không phạt.
- Nghỉ 1 ngày bất kỳ (kể cả ngày phép, ngày lễ) là mất chuyên cần. Nghỉ ốm, việc nhà
  không châm chước.

### Ước tính (đủ thưởng 1,3tr gồm cả gắn bó, 60 đơn/giờ, việc phụ 1h30/ngày)
| Tháng | Bạn đó nhận | Giá/giờ |
|---|---|---|
| Hè (~370 đơn) | ~3,9tr | ~80k |
| 2.000 đơn | ~4,5tr | ~68k |
| 6.400 đơn | ~6,1tr | ~38k |

Mùa hè vượt mốc 60k/giờ, chủ shop biết và vẫn giữ (21/12/2026).

---

## Luật cũ (30/11/2026 – 12/2026), giữ để đối chiếu

Nơi tính: **web Sổ Kho Pyjama**, tab **6. Lương** (repo `so-kho-pyjama`, file
`index.html`, khối giữa 2 mốc `PAYNEW-CORE-START` / `PAYNEW-CORE-END`).
Lương NV **live** thì không ở đây — vẫn giữ Google Sheet "Live Somtime-Linh".
Sổ Vận Hành chỉ nhận 1 con số "Tổng lương tháng" cho P&L.

Cách mới chạy từ **1/12/2026** (`PN_START_MONTH`); tháng 11 trở về trước vẫn
hiện cách cũ để đối chiếu.

## 1. Lương cứng — quỹ cả kho, phụ thuộc SỐ NGƯỜI (chốt 30/11/2026)

| | 1 người | Từ 2 người |
|---|---|---|
| Cao điểm (tháng 9 → hết tháng 2) | 3.000.000đ | 4.000.000đ → 2tr/người |
| Thấp điểm (tháng 3 → 8) | 1.500.000đ | 2.000.000đ → 1tr/người |

**Từ người thứ 3 quỹ KHÔNG tăng thêm** (chốt 30/11/2026): 3 người mùa cao điểm =
1,33tr mỗi người.

- Mỗi ngày = quỹ(theo số người đang trong kỳ hôm đó) ÷ số ngày của tháng ÷ số
  người. Tháng 28 hay 31 ngày vẫn đủ quỹ.
- Trả **cố định**, không trừ theo ngày công; các bạn làm hộ nhau thì tự bù trừ
  ngoài sổ.
- **Thay cho luật 17/11/2026** vốn để quỹ cố định 4tr mọi trường hợp → 1 bạn làm
  một mình cũng ăn trọn 4tr.

### Ngày vào làm giữa tháng
Lương cứng tính **từ NGÀY HÔM SAU ngày vào làm** (chốt 30/11/2026: "vào ngày 15
của tháng 30 ngày = 15 ngày lương" — chủ shop đếm như vậy).

Ví dụ chuẩn chủ shop đưa (tháng 30 ngày, cao điểm): A làm từ trước, B vào ngày 15
→ ngày 1–15 chỉ 1 người: A = 3tr/30×15 = 1.500.000đ; ngày 16–30 có 2 người: mỗi
người 2tr/30×15 = 1.000.000đ → **A = 2.500.000đ, B = 1.000.000đ**.

## 2. Tiền đơn (CỘNG THÊM lương cứng, không phải MAX — chốt trước 30/11/2026)
- 300đ mỗi đơn đi **riêng**, 150đ mỗi đơn **chung** (2 người đóng cùng).
- 2.000đ mỗi kiện hoàn đã quét, kể cả kiện huỷ chưa đi (`return_type='boom'`).
- Chỉ cần QUÉT là tính, không bắt điền đủ sku/số lượng.

## 3. Thưởng
- **Chất lượng (lỗi kho vận)**, tính riêng từng người: lỗi quy đổi ÷ đơn quy đổi
  — dưới 0,5% = 500k · 0,5–1% = 250k · trên 1% = 0. Đơn chung tính mỗi người 0,5
  đơn và 0,5 lỗi. **Không có ngưỡng đơn tối thiểu** (chủ shop chốt 30/11/2026:
  "lỗi cứ tính như thường" dù người mới quét ít đơn).
  - **Đơn chung bị lỗi: mỗi người 0,5 lỗi, đơn cũng đếm 0,5** (chủ shop chốt lại
    22/12/2026; sáng cùng ngày từng chạy "trọn 1 lỗi" vì Claude hiểu nhầm, đã bỏ). Tiền đơn chung giữ 150đ/người.
    Thẻ "Lỗi kho vận" từng bạn ở Tổng quan dùng cùng công thức này (trước đó thẻ chỉ
    tính cho người đứng tên chính, trọn 1 đơn, nên lệch với bảng lương).
  - **Lỗi không tra được người vì quên tích đơn**: chủ shop nói chia ai bao nhiêu thì thêm
    vào cuối cột `reason` của dòng lỗi: `[Chia lỗi: Giáp 0,5; Vinh 0,5]` (tên + phần lỗi, cách
    nhau dấu `;`). Sổ Kho và `init.js` đọc phần này bằng hàm `errShares`; không cộng đơn cho ai.
    Ca đầu tiên: SPXVN06634377833C (gửi 3/12, 2 bạn quên tích, chủ shop chốt mỗi bạn nửa lỗi).
  - **Lỗi thuộc tháng nào = ngày bạn kho TÍCH đơn đó, không phải ngày ghi lỗi**
    (chủ shop chốt 04/12/2026, thay cho cách cũ lọc theo ngày ghi lỗi `created_at`).
    Ví dụ chủ shop đưa: hôm nay Giáp tích đơn A, 2 tháng sau mới ghi lỗi cho mã A
    thì % lỗi vẫn tính vào tháng/ngày Giáp tích đơn A. Lý do: khách thường báo lỗi
    muộn, tính theo ngày ghi thì lỗi rơi sang tháng sau, sai người sai tháng. Mã
    không tra được ngày tích (kho chưa quét / gõ sai mã) thì đành tính theo ngày ghi.
    Hệ quả: ghi lỗi muộn làm % lỗi của tháng CŨ đổi theo — xem lại lương tháng cũ
    sẽ thấy số khác lúc chốt. Code: hàm `errInRange` trong Sổ Kho.
  - **Mỗi mã vận đơn chỉ được ghi 1 lỗi** trong `warehouse_error_log` (chủ shop chốt
    04/12/2026). Web Sổ Kho chặn lúc bấm "Ghi lại" và báo ngày đã ghi; skill/script
    nào tự insert cũng phải dò trùng theo mã trước (bảng CHƯA có ràng buộc unique
    — còn 1 cặp trùng cũ: 862761673401 ghi 2 lần ngày 11/11/2026).
- **Đơn trước 16h**: quỹ 500k cả kho, tỷ lệ trễ tính **chung cả kho cả tháng**
  (tổng đơn trễ ÷ tổng đơn đến hạn) — dưới 10% thì mọi người nhận phần mình, từ
  10% thì không ai nhận. Ngày đặc biệt (lễ/shipper nghỉ/sàn lỗi) bỏ khỏi tử và
  mẫu. Tính tiền từ tháng 12/2026.
- **Chốt 04/12/2026 (thay ngưỡng 10% ở trên, áp dụng cả tháng 12/2026; điểm phạt tính
  từ tối 04/12/2026)** — lý do: kho để đơn tồn nhiều ngày (đơn đặt 30/11 tới 04/12 chưa
  đi) mà cách cũ mỗi đơn chỉ tính 1 lần trễ, và có bạn lười tìm hàng nên tích "Hết hàng":
  - Tử số là **ĐIỂM TRỄ**: đơn đến hạn hôm nay mà 20:00 hãng chưa lấy = **1 điểm**; mỗi
    tối sau đó vẫn chưa đi **+10 điểm, cộng dồn** (trễ 1 ngày = 1, 2 ngày = 11, 3 ngày = 21).
    Điểm phạt cộng vào ngày chạy, không sửa số ngày cũ. Áp cả đơn "Đã đóng, hãng chưa lấy".
  - Ngưỡng: điểm trễ ÷ đơn đến hạn **dưới 5%** mới thưởng (trước là 10%).
  - **Đơn hoả tốc không tính** (cả tử lẫn mẫu): Sapo `shipment_category = "express"` /
    carrier `SPX_INSTANT`, mã vận đơn kiểu `VN268784686024O`.
  - **Đơn bạn kho ghi "Hết hàng"** ở "Đơn đã in nhưng chưa đóng được" **không tính điểm**
    (vẫn nằm trong mẫu). Quản lý xem lại ở Sổ Kho → Danh sách → "Đã in nhưng chưa đóng
    được", thấy kho còn hàng thì **Sửa** lý do hoặc **Xoá** → từ tối đó đơn bị tính lại.
    Đơn đã tích đơn đi thì "hết hàng" mất hiệu lực (đã đóng được thì hết hàng là sai).
    Quản lý **Sửa** bỏ "Hết hàng" → ghi chú có dấu `[Quản lý: kho còn hàng]` = **khoá**: bạn kho
    quét lại "Hết hàng" bị chặn, job cũng không miễn nữa. **Xoá** thì không khoá (chỉ dùng khi ghi nhầm).
    Đơn chưa in phiếu (chưa có mã vận đơn) thì bạn kho gõ **mã đơn sàn**; job khớp cả mã vận đơn lẫn mã đơn.
  - Điểm 1–3/12/2026 giữ nguyên số đã ghi (anh Minh chốt 04/12/2026), luật mới chạy từ tối 04/12.
  - **Chủ nhật mặc định là ngày nghỉ** (từ 04/12/2026), ngày lễ anh Minh đánh dấu "ngày đặc biệt" ở
    Sổ Kho: không tính tử/mẫu, tối đó job không ghi gì; đơn có hạn rơi vào ngày nghỉ được **dời hạn
    sang ngày làm việc kế tiếp** (đơn thứ 7 sau 16h / Chủ nhật → hạn thứ 2), không bị +10 oan.
  - **"Hết hàng" chỉ miễn 3 ngày** kể từ lần ghi hết hàng ĐẦU TIÊN (ghi 03/12 → miễn 03, 04, 05/12;
    tối 06/12 tính lại như thường, tồn thì +10). Ghi lại nhiều lần không gia hạn.
  - Giữ luật 16h của shop (hạn trong ngày), KHÔNG theo hạn giao của sàn dù Shopee cho tới hôm sau.
  - Đơn chưa in phiếu ("Chưa xử lý") là lỗi kho, tính như thường.
  - Không khoá Sửa/Xoá bằng PIN (anh Minh chốt 04/12/2026: không cần).
  - Đơn tồn bị phạt tối đa 30 ngày kể từ ngày đặt (job lùi 30 ngày Sapo). Tối nào job không chạy
    thì mất điểm phạt tối đó (không cộng bù), ngày đó bỏ khỏi tử và mẫu như luật 30/11.
  - Code: `tools/sync_cutoff_daily.py` (job 20:00), khối PAYNEW-CORE trong
    `sokho-luong-moi/index.html` (`pn16Pct`), `init.js` (`tinhLuongKhoThangMoi`).
- **Ngày thiếu dữ liệu 16h** (job 20:00 trên PC không chạy): **bỏ ngày đó khỏi tử và
  mẫu**, vẫn thưởng theo các ngày có dữ liệu (chủ shop chốt 30/11/2026, phương án b).
  Chỉ khi cả tháng không có ngày nào có dữ liệu thì mới chưa tính được. **Thay cho**
  cơ chế cũ: thiếu đúng 1 ngày là cả kho mất 500k dù tỷ lệ trễ thật có đạt — PC
  tắt/mất mạng 1 ngày là mất oan.
- **Người mới vào giữa tháng: tháng đầu KHÔNG có thưởng nào** (cả chất lượng và
  16h), từ tháng tiếp theo mới nhận; vào đúng ngày 1 thì nhận đủ (chốt
  30/11/2026, **thay cho** luật 17/11 "vào ngày 2–15 chia 2, từ ngày 16 là 0").
- Phần quỹ 16h của người chưa đủ điều kiện **dồn cho các bạn còn lại**, không bỏ
  trống (chốt 30/11/2026).
- **Nghỉ việc giữa tháng**: thưởng chia 2 (giữ chốt 17/11/2026).
- **Gắn bó** 1.000.000đ mỗi 6 tháng liên tục: **sổ TỰ TÍNH từ 30/11/2026** (trước đó
  chủ shop cộng tay) — lấy ngày vào làm ở mục Nhân sự, cộng vào đúng tháng tròn mốc
  6 / 12 / 18… tháng. Chưa khai ngày vào làm thì không tự cộng. Ví dụ Giáp vào
  10/10/2026 → mốc đầu tiên là tháng 4/2027.

## 4. Hệ thống nhân sự (thêm 30/11/2026)

Bảng Supabase **`warehouse_staff`**: `ten`, `chuc_vu`
(`dong_don` | `quan_ly` | `live` | `khac`), `ngay_vao_lam`, `ngay_nghi_viec`,
`ghi_chu`. DDL nằm cuối `schema.sql` của repo `so-kho-pyjama` — **phải chạy 1 lần
trong Supabase > SQL Editor**, nếu không mục Nhân sự sẽ báo "chưa có bảng" và
lương quay về cách đoán cũ.

Màn hình (sửa 30/11/2026 theo yêu cầu chủ shop): bảng **Nhân sự** nằm **ngay dưới
thanh "Đang trực"** đầu trang, mở/đóng bằng nút **"Nhân sự"** cạnh các nút tên. Tab
6. Lương chỉ còn 1 dòng chỉ đường.

Thanh "Đang trực" **đã bỏ nút `+` và `✕`** (chủ shop chốt 30/11/2026) — chỉ còn nút
chọn tên. Mọi việc thêm người / đổi chức vụ / cho nghỉ việc làm trong bảng Nhân sự.
Danh sách nút trực = đúng những người **còn làm** trong bảng (bỏ chức vụ `live`), nên
nhân sự có mấy người thì thanh trực hiện đúng bấy nhiêu nút, giống nhau ở mọi máy.
Màn "Hôm nay ai đang trực?" bật trước khi tải xong bảng nên tự vẽ lại sau khi có dữ
liệu; nút **"+ Người khác"** trong màn đó được GIỮ LẠI có chủ đích — người mới tới mà
chưa khai nhân sự thì không có nút này sẽ bị kẹt không vào được app; nút đó nay ghi
thẳng vào bảng Nhân sự (ngày vào làm = hôm nay, chức vụ NV đóng đơn).

Vì sao cần: trước đây sổ **đoán** kỳ làm từ ngày quét đơn đầu tiên trong tháng →
3 lỗi thật:
1. Bạn cũ nghỉ phép mấy ngày đầu tháng bị tưởng "mới vào giữa tháng" → cắt lương
   cứng oan.
2. Bạn nghỉ cả tháng (không quét đơn nào) biến mất khỏi bảng lương → quỹ nhảy về
   mức "1 người", người còn lại được trả sai.
3. `chuc_vu='quan_ly'` thay cho danh sách tên cứng `PAY_MANAGERS` trong code.

Thêm lợi: tên trong bảng này được đẩy vào nút chọn người trực ở **mọi máy** (trước
đây danh sách chỉ nằm trong `localStorage` từng máy, phải thêm tay lại).

Ai đang quét đơn mà **chưa khai** trong bảng nhân sự thì mục Nhân sự hiện cảnh
báo + nút thêm nhanh; lương bạn đó tạm thời vẫn đoán theo ngày quét đầu tiên.

## 5. Những chỗ hệ thống vẫn có thể sai (chưa xử lý, cần biết)
- **Quên khai ngày vào làm** → rơi về cách đoán cũ, sai y như trước. Cảnh báo đã
  có nhưng không chặn.
- **Khai sai/lệch tên** (vd khai "Hùng" nhưng nút chọn người trực ghi "Hung")
  → sổ coi là 2 người khác nhau: 1 người có lương cứng mà không có đơn, 1 người
  có đơn mà phải đoán ngày vào làm. Khớp người theo TÊN, không phân biệt
  hoa/thường, nhưng khác dấu/khác chữ là lệch.
- **Người nghỉ dài vẫn ăn đủ lương cứng** — đây là CỐ Ý, không phải lỗi (chủ shop
  chốt 30/11/2026, đã từ chối đề xuất thêm ô "nghỉ không lương"): lương cứng đã chia
  đôi khi có 2 bạn, nên bạn nghỉ dài phải xếp buổi làm bù cho bạn kia, hoặc 2 bạn tự
  deal tiền/ngày nghỉ với nhau; cuối tháng chủ shop **cứ trả đủ cả 2 bạn** đúng số đã
  thoả thuận. Sổ không trừ, không cần cơ chế gì thêm.
- **Nghỉ việc rồi vào lại** trong cùng tháng: bảng chỉ có 1 cặp ngày vào/ngày
  nghỉ, không mô tả được 2 kỳ.
- **Thưởng gắn bó** tự cộng đúng tháng tròn mốc, nhưng nếu khai lại ngày vào làm
  (vd người cũ vào lại) thì mốc 6 tháng tính lại từ đầu.

## 6. Tình trạng thực tế 30/11/2026 (kiểm bằng API Supabase)
- Tháng 11/2026: **6.179 đơn đi**, chỉ có 2 tên quét: **Giáp** (NV đóng đơn) và
  **Minh** (quản lý, không ăn lương đóng đơn). Không có đơn đóng chung nào.
- **Huy** có trong danh sách nút chọn người trực (`STAFF_DEFAULT_ROSTER`) nhưng
  **chưa từng quét đơn nào** — không cần khai nhân sự cho tới khi bạn này làm thật.
- Giáp: đơn đầu tiên 10/10/2026 (khớp ngày vào làm), gần nhất 29/11/2026.
- Bảng `warehouse_staff` **chưa được tạo** trong Supabase (API trả 404) — chủ shop
  phải chạy đoạn SQL cuối `schema.sql` một lần ở Supabase > SQL Editor. Chưa chạy
  thì mục Nhân sự hiện dòng nhắc, lương tự quay về cách đoán cũ, không gãy gì.

## 7. Nối sang Sổ Vận Hành (sửa 30/11/2026)
Nút **⟳** cạnh ô "Lương nhân viên kho" trong tab Lãi lỗ của Sổ Vận Hành tự tính lại
toàn bộ lương kho của tháng đang xem rồi điền vào ô — không cần mở Sổ Kho.
Code: `init.js` → `tinhLuongKhoThang()` chia 2 nhánh:
- tháng **≤ 11/2026** → `tinhLuongKhoThangCu()` (MAX sàn/500đ) để số lịch sử không đổi;
- tháng **≥ 12/2026** → `tinhLuongKhoThangMoi()`, cùng công thức với khối `PAYNEW-CORE`
  của Sổ Kho (quỹ cứng theo số người, 300đ/150đ mỗi đơn, 2.000đ/kiện hoàn, thưởng chất
  lượng + 16h + gắn bó).

**Khác Sổ Kho 1 điểm:** lỗi kho vận ghi bằng *mã đơn hàng* (không phải mã vận đơn) thì
bản trong Sổ Vận Hành không bắc cầu qua Sapo để tra người đóng → coi là "không tra được
người", mà quy chế đã nói lỗi không tra được người thì không trừ thưởng của ai. Chỉ lệch
nếu loại lỗi đó xuất hiện; Sổ Kho vẫn là bản chuẩn để đối chiếu.

### Đã kiểm thử 30/11/2026
Chạy thử công thức mới trên dữ liệu thật tháng 11/2026: Giáp = **6.040.300đ**
(cứng 3.000.000 + 5.881 đơn riêng × 300đ + 388 kiện hoàn × 2.000đ + thưởng CL 500.000).
Ví dụ chuẩn của chủ shop cũng ra đúng: A từ trước + B vào ngày 15 (tháng 30 ngày, cao
điểm) → A 2.500.000đ, B 1.000.000đ, quỹ thực trả 3.500.000đ.

## 8. Dữ liệu thưởng 16h đang thiếu — rủi ro mất thưởng cả kho
Job 20:00 trên PC mới ghi bảng `warehouse_cutoff_daily` **từ 18/11/2026**, nên tháng 11
thiếu 17 ngày đầu (tháng 11 chỉ là tháng xem thử nên không ảnh hưởng tiền).
Số thật 18–29/11: trễ **223/2.365 đơn = 9,43%** — sát ngưỡng 10%.

**ĐÃ SỬA 30/11/2026** (phương án b): ngày thiếu dữ liệu bị bỏ khỏi tử và mẫu, thưởng
vẫn trả theo các ngày có dữ liệu — xem mục 3. Thử lại trên dữ liệu thật tháng 11 (chỉ
12/30 ngày có số): trễ 9,43% → **ĐẠT** thưởng, Giáp sẽ là 6.568.300đ nếu tháng 11 trả
theo luật mới (trước khi sửa thì mất 500k vì thiếu 18 ngày).

Dù vậy vẫn nên để job 20:00 chạy đều: càng ít ngày có dữ liệu thì tỷ lệ càng dễ bị một
ngày xấu kéo lệch.

**Bổ sung tối 22/12/2026 (chủ shop chốt):** đơn gửi bù trễ cộng hết vào dòng **Shopee** của tỉ lệ 16h (gửi bằng
SPX), không theo sàn của đơn gốc và không tách dòng riêng.

**Bổ sung 23/12/2026 (chủ shop chốt "Tính từ hôm nay", thay mốc 1/1/2027 riêng cho đơn gửi bù):** điểm trễ đơn
gửi bù vào tỉ lệ 16h **ngay từ tối 23/12/2026**, không chờ quy chế 2027. Vẫn 2 điểm ngay trong ngày, mỗi tối còn
tồn thêm 2 điểm, cộng vào Shopee. Đơn bù lên sổ trước 23/12 mà còn treo (lùi 7 ngày) cũng bị tính 2 điểm mỗi tối
từ 23/12, nhưng không cộng bù điểm cho các tối trước đó. Đơn sàn không đổi: +10 mỗi tối đến hết 31/12/2026, từ 1/1/2027 mới về 2 điểm. Lý do: chủ shop muốn đơn
gửi bù treo trong "Việc cần làm" bị tính trễ luôn. Mốc nằm ở `BU_TU` trong `tools/sync_cutoff_daily.py`.
