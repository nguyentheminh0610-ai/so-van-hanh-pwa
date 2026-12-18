# Giấy gói và giấy in của kho (chủ shop chốt 18/12/2026)

| Loại | Dùng cho | 1 kg (= 1 cuộn) |
|---|---|---|
| Vàng 32×45 cm | đơn 1 SP | 70 tờ |
| Xanh lá 38×54 cm | đơn 2 SP | 63 tờ |
| Tím 40×60 cm | đơn 3 SP | 57 tờ |
| Đen 50×65 cm | đơn từ 4 SP trở lên | 51 tờ |
| Giấy in nhiệt 10×15 cm | mọi đơn, 1 tờ/đơn | 1 xấp = 500 tờ |

- Combo 2 cái tính là 2 SP. Số tờ/kg: vàng 70, mỗi cỡ lớn hơn ít đi 10%.
- Quản lý ở Sổ Kho tab **7. Vật tư** (bảng `warehouse_supplies_log`). Chỉ 2 kiểu nhập (chốt 18/12/2026,
  thay cho cách cũ có "Vừa đặt mua" + cột "Đang về" — chủ shop đặt hàng xong là nhập luôn số lượng):
  - **Tồn hiện tại** (`kiem`): số đếm thật, thay cho số ước tính.
  - **Nhập thêm** (`nhan`): hàng mua về, cộng vào tồn. Dòng `dat` cũ nếu còn thì bị bỏ qua.
- **Cách trừ (chốt 18/12/2026, ý của chủ shop, thay cho cách trừ theo số đơn TB trên Sapo):**
  giấy dùng = số đơn **tích đi thật** trong Sổ Kho (bảng `warehouse_outbound_checks`, nằm trên Supabase
  nên PC tắt vẫn trừ đúng) × **tỷ lệ cố định**: 1 SP 81,7% · 2 SP 16% · 3 SP 0,9% · 4 SP trở lên 1,4%
  (số trên Sổ Vận Hành ngày 18/12/2026). Giấy in = 1 tờ mỗi đơn tích đi.
  "Còn dùng" = tồn ÷ (đơn tích đi 7 ngày qua ÷ 7 × tỷ lệ đang dùng).
- **Đổi tỷ lệ (chốt 18/12/2026):** chủ shop tự đổi ở ô "Tỷ lệ đơn theo số SP" cuối tab Vật tư (4 ô %, tổng phải
  bằng 100%). Lưu thành 4 dòng `viec='tyle'`, `loai` tl1/tl2/tl3/tl4, `so_luong` = %. Tỷ lệ mới chỉ áp cho đơn
  tích đi SAU lúc lưu; phần đã trừ trước đó giữ nguyên. Số mới lấy ở Sổ Vận Hành → Thống kê → "Giỏ hàng".
- Chỉ cảnh báo khi còn **5 ngày trở xuống** (mua mất 1–2 ngày), ghi số **kg** cần mua cho đủ 15 ngày,
  không ghi số chiếc.

## Khi nào số ước tính lệch (giải thích cho chủ shop 18/12/2026)
- Đơn đóng mà kho quên tích đi thì không bị trừ. Gói hỏng/gói lại, in lại tem cũng không bị trừ.
- Tỷ lệ không tự đổi: đợt bán combo nhiều mà chưa sửa tỷ lệ thì giấy xanh hết nhanh hơn số trên sổ.
- Đếm SP chỉ tính hàng có size: đơn 1 quần + 1 đôi tất/dép vẫn tính là đơn 1 SP (giấy vàng).
- Kho chọn màu khác quy tắc (vd 2 SP mỏng gói giấy vàng) thì màu đó lệch.
- Số tờ/kg (70, -10% mỗi cỡ) là ước lượng.
- Cách giữ đúng: kho đếm lại và nhập "Tồn hiện tại" mỗi tuần.
