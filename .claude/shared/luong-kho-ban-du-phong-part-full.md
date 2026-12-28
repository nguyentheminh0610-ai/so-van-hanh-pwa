# Lương kho từ 1/2027: 2 bản part-time và full-time

**ÁP DỤNG TỪ 1/2027** (chủ shop chốt trưa 22/12/2026, thay bản 300đ/đơn; trước đó 2 bản này
chỉ là dự phòng). Giáp và Vinh đều **part-time**. Cách đếm đơn trễ, chia khi có 2 bạn và các
quy ước khác nằm ở mục đầu của [reference_luong_nhan_vien_kho.md](reference_luong_nhan_vien_kho.md).

**Vì sao có 2 bản này:** chủ shop thử nhiều mức để giảm chi phí mùa cao điểm, rồi chọn
100đ/đơn cho cả hai; part-time thì mọi khoản thưởng còn một nửa, kể cả gắn bó.
**Sửa part-time cùng ngày 22/12/2026** (thay mức chia đôi 250k/150k, 150k, 150k, 100k):
thưởng lỗi kho +150k cả 2 mốc, các thưởng còn lại +50k, phạt lỗi kho giảm còn 20k/đơn vượt.
Chuyên cần part-time bỏ điều kiện gửi ảnh dọn kho, chỉ cần đi đủ tháng.
Thêm cho part-time: **ngày công 27/30 ngày, được nghỉ 3 ngày; tăng ca khi quá nhiều đơn
25.000đ/giờ**. Tên ghi trong ảnh gửi nhân viên: "Lỗi kho vận" = "Tỉ lệ đóng đơn sai", "Trễ
đơn đặt trước 16h" = "Tỉ lệ hoàn thành đơn trong ngày (đơn khách đặt trước 4h chiều)".
**Bản full-time làm lại sáng 22/12/2026** theo mẫu ảnh part-time: thêm ngày công 27/30 và tăng
ca 25.000đ/giờ như part-time. Ví dụ trong ảnh full-time dùng số đơn gấp đôi part-time (chủ
shop yêu cầu). Ảnh ở máy PC, thư mục `quy-che-luong-kho/` (chưa đưa lên git):
`ban-part-time-du-phong.png`, `ban-full-time-du-phong.png`.

**Sửa part-time 28/12/2026** (chủ shop chốt):
- Chuyên cần part-time **300k/tháng**, thay cho 200k chốt 22/12/2026.
- Thêm vào "Quy định khác": **gửi thừa sản phẩm cho khách thì đền theo giá nhập** của sản phẩm gửi thừa, cùng kiểu
  với gói sai màu giấy (gói sai màu giấy vẫn chỉ đền khi khách báo thiếu hàng). Trên Sổ Kho nhập tay ở mục "Trừ tiền".
- Ảnh và HTML part-time đã sửa; bản trước đó ở `quy-che-luong-kho/ban-cu-truoc-28-12/`. Ảnh full-time chưa thêm dòng
  gửi thừa (chủ shop chỉ gửi ảnh part-time).
- **Lương thật lấy ở Cài đặt lương trên Sổ Kho**: lúc 28/12/2026 bảng `warehouse_payroll_config` còn trống nên web vẫn
  tính chuyên cần part-time 200k, chờ chủ shop tự đổi thành 300k, áp dụng từ tháng 1/2027.

## Hai bản

| Khoản | Mức | Part-time | Full-time |
|---|---|---|---|
| Lương cứng | | 2,5tr/tháng | 5tr/tháng |
| Tiền đơn | | 100đ/đơn | 100đ/đơn |
| Tích hoàn | | 1.000đ/kiện | 1.000đ/kiện |
| Tăng ca khi quá nhiều đơn | | 25.000đ/giờ | 25.000đ/giờ |
| Ngày công | | 27/30, nghỉ 3 ngày | 27/30, nghỉ 3 ngày |
| Nghỉ từ ngày thứ 4 | | −83k/ngày | −167k/ngày |
| Thử việc 3 ngày | | 41.500đ/ngày | 83.000đ/ngày |
| Gắn bó (trả 3 tháng 1 lần) | | 150k/tháng | 200k/tháng |
| Lỗi kho vận | < 0,1% | +400k | +500k |
| | ≥ 0,1% và < 0,3% | +300k | +300k |
| | ≥ 0,3% và ≤ 0,5% | 0đ | 0đ |
| | > 0,5% | −20k/đơn vượt | −30k/đơn vượt |
| Trễ đơn đặt trước 16h (điểm trễ ÷ đơn đến hạn) | < 1% | +200k | +300k |
| | ≥ 1% và ≤ 3% | 0đ | 0đ |
| | > 3% | −5k/điểm vượt | −5k/điểm vượt |
| Chuyên cần | Đi đủ tháng (full-time: kèm đủ ảnh dọn kho) | +300k | +300k |
| **Tổng thưởng tối đa, gồm gắn bó** | | **1,05tr** | **1,3tr** |

**Điểm trễ** (chốt tối 22/12/2026): trễ trong ngày 1 điểm/đơn; trễ từ 1 ngày trở lên 2 điểm/đơn mỗi ngày;
đơn gửi bù trễ trong ngày 2 điểm/đơn, mỗi ngày sau thêm 2. Ảnh 2 bản quy chế đã sửa theo.

Các quy định khác giữ như quy chế 1/2027: báo nghỉ, nghỉ việc, gói sai màu giấy, trả
lương ngày 5, đi làm ngày lễ x2 lương cứng ngày đó.

**Tăng ca tính cả hai** (chủ shop chốt 24/12/2026: "Có, tính cả hai"): 25.000đ/giờ, đơn đóng trong giờ tăng ca vẫn được
100đ/đơn. `pay27Compute` vốn đã cộng cả hai nên không sửa code. Ảnh quy chế chưa ghi rõ câu này.

## Claude suy ra, chủ shop CHƯA xác nhận riêng (đang chạy theo số này)
- Gắn bó part-time: "thưởng còn lại tăng 50k" đang hiểu là gồm cả gắn bó (100k lên 150k).
- Phạt lỗi 20k chỉ áp cho part-time, full-time đang để 30k. Phạt trễ 16h giữ 5k cả hai.
- Full-time: trừ 167k/ngày nghỉ (5tr ÷ 30), thử việc 83k/ngày (một nửa lương ngày), tăng ca
  25k/giờ, chuyên cần còn điều kiện gửi ảnh dọn kho đều do Claude điền theo part-time.
- Tăng ca: chưa chốt mốc bắt đầu tính.
- Chuyên cần: đang để không nghỉ ngày nào, chưa chốt lại sau khi có mức 27 công.
- Full-time có phải có mặt đủ 8 tiếng không, và có trần 8tr/tháng không.

## Ví dụ trong ảnh (không nghỉ ngày nào, chưa gồm gắn bó và tăng ca)
- Part-time: 5.000 đơn, 300 kiện hoàn, sai 10 đơn (0,2%), trễ 30 đơn (0,6%) → **4.100.000đ**.
- Full-time: 10.000 đơn, 600 kiện hoàn, sai 20 đơn (0,2%), trễ 60 đơn (0,6%), đủ ảnh dọn kho
  → **7.500.000đ**.

## Ước tính lương nhận
Hoàn bằng 6% số đơn, chưa trừ phạt. "Không thưởng" vẫn gồm gắn bó.

| Đơn/tháng | Part: không thưởng | Part: đủ thưởng | Full: không thưởng | Full: đủ thưởng |
|---|---|---|---|---|
| 300 | 2,70tr | 3,60tr | 5,25tr | 6,35tr |
| 1.000 | 2,81tr | 3,71tr | 5,36tr | 6,46tr |
| 2.000 | 2,97tr | 3,87tr | 5,52tr | 6,62tr |
| 3.000 | 3,13tr | 4,03tr | 5,68tr | 6,78tr |
| 4.000 | 3,29tr | 4,19tr | 5,84tr | 6,94tr |
| 5.000 | 3,45tr | 4,35tr | 6,00tr | 7,10tr |
| 6.500 | 3,69tr | 4,59tr | 6,24tr | 7,34tr |
| 8.000 | 3,93tr | 4,83tr | 6,48tr | 7,58tr |
