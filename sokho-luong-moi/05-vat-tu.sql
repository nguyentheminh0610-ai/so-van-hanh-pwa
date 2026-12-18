-- ================================================================================
-- VẬT TƯ ĐÓNG GÓI (anh Minh chốt 18/12/2026) — tab "7. Vật tư" của Sổ Kho.
-- Mỗi dòng là 1 lần: đếm tồn (kiem) / đặt mua (dat) / nhận hàng (nhan).
-- so_luong: giấy gói tính theo KG (1 kg = 1 cuộn), giấy in tính theo XẤP (500 tờ).
-- Chạy 1 lần trong Supabase > SQL Editor. Chạy lại không hại gì.
-- ================================================================================
create table if not exists warehouse_supplies_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  loai text not null check (loai in ('vang','xanh','tim','den','giay_in')),
  viec text not null check (viec in ('kiem','dat','nhan')),
  so_luong numeric not null check (so_luong >= 0),
  staff text
);
create index if not exists idx_wsupplies_at on warehouse_supplies_log(at);
alter table warehouse_supplies_log enable row level security;
drop policy if exists "anon full access" on warehouse_supplies_log;
create policy "anon full access" on warehouse_supplies_log for all to anon using (true) with check (true);
grant select, insert, update, delete on warehouse_supplies_log to anon;

-- Đơn vừa đặt 18/12/2026: 120 kg vàng, 20 kg xanh, 10 kg tím (đang về).
insert into warehouse_supplies_log (loai, viec, so_luong, staff)
select v.loai, 'dat', v.kg, 'Minh'
from (values ('vang',120),('xanh',20),('tim',10)) as v(loai, kg)
where not exists (select 1 from warehouse_supplies_log);

-- Tỷ lệ đơn theo số SP (anh Minh chốt 18/12/2026): viec='tyle', loai tl1/tl2/tl3/tl4, so_luong = %.
alter table warehouse_supplies_log drop constraint if exists warehouse_supplies_log_loai_check;
alter table warehouse_supplies_log drop constraint if exists warehouse_supplies_log_viec_check;
alter table warehouse_supplies_log add constraint warehouse_supplies_log_loai_check
  check (loai in ('vang','xanh','tim','den','giay_in','tl1','tl2','tl3','tl4'));
alter table warehouse_supplies_log add constraint warehouse_supplies_log_viec_check
  check (viec in ('kiem','dat','nhan','tyle'));
