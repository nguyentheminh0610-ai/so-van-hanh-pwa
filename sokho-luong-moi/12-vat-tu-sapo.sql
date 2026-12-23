-- ================================================================================
-- VẬT TƯ TRỪ THEO ĐƠN SAPO ĐẾM THẬT (chủ shop chốt 23/12/2026).
-- Cho phép bảng vật tư nhận thêm dòng viec='sapo', loai d1/d2/d3/d4 (số đơn 1 / 2 / 3 / từ 4 SP
-- đã xuất kho trong 1 ngày, job PC tools/sync_vat_tu_don.py ghi 2 ngày/lần).
-- Chỉ nới 2 ràng buộc, không đụng dữ liệu. Chạy 1 lần trong Supabase > SQL Editor. Chạy lại không hại gì.
-- ================================================================================
alter table warehouse_supplies_log drop constraint if exists warehouse_supplies_log_loai_check;
alter table warehouse_supplies_log add constraint warehouse_supplies_log_loai_check
  check (loai in ('vang','xanh','tim','den','giay_in','tl1','tl2','tl3','tl4','d1','d2','d3','d4'));
alter table warehouse_supplies_log drop constraint if exists warehouse_supplies_log_viec_check;
alter table warehouse_supplies_log add constraint warehouse_supplies_log_viec_check
  check (viec in ('kiem','dat','nhan','tyle','sapo'));
