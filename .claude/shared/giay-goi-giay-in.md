# Giấy gói và giấy in của kho (chủ shop chốt 18/12/2026)

| Loại | Dùng cho | 1 kg (= 1 cuộn) |
|---|---|---|
| Vàng 32×45 cm | đơn 1 SP | 70 tờ |
| Xanh lá 38×54 cm | đơn 2 SP | 63 tờ |
| Tím 40×60 cm | đơn 3 SP | 57 tờ |
| Đen 50×65 cm | đơn từ 4 SP trở lên | 51 tờ |
| Giấy in nhiệt 10×15 cm | mọi đơn, 1 tờ/đơn | 1 xấp = 500 tờ |

- Combo 2 cái tính là 2 SP. Số tờ/kg: vàng 70, mỗi cỡ lớn hơn ít đi 10%.
- Quản lý ở Sổ Kho tab **7. Vật tư** (bảng `warehouse_supplies_log`, `viec`: kiem / dat / nhan).
- Tồn tự trừ theo số đơn trung bình 7 ngày gần nhất của từng màu, lấy từ `stock.packs` trong
  `sku-performance.json` (`tools/sku_stock.py`).
- Chỉ cảnh báo khi còn **5 ngày trở xuống** (mua mất 1–2 ngày), ghi số **kg** cần mua cho đủ 15 ngày,
  không ghi số chiếc.
