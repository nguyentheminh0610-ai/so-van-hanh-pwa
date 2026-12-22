-- MUC 7 (19/12/2026): SO DON CHUA GIAO TREN 2 SAN, hien dau So Kho. Chi them 1 bang moi, khong doi bang/cot cu.
-- Job tren PC (tools/sync_live_orders.py, 15 phut/lan, 8h-20h) ghi DE 1 dong duy nhat (id = 1) trong 1 lenh,
-- nen So Kho khong bao gio doc phai danh sach dang ghi do. Tru don da tich: So Kho tu so ma van don luc hien.
-- Chay 1 lan trong Supabase > SQL Editor. Chay lai khong hai gi. Muon bo: drop table warehouse_live_orders.

create table if not exists public.warehouse_live_orders (
  id int primary key default 1 check (id = 1),
  quet_luc timestamptz not null,            -- gio bat dau doc Sapo
  don jsonb not null default '[]'::jsonb    -- [{ma, mvd, san, tao, han, xu_ly, hoa_toc}]
);
alter table public.warehouse_live_orders disable row level security;
grant select, insert, update, delete on public.warehouse_live_orders to anon, authenticated;

-- 22/12/2026: don HUY TRUOC KHI GIAO [{ma, mvd, san, tao, huy_luc}] (chay them 1 lan).
alter table public.warehouse_live_orders add column if not exists huy jsonb not null default '[]'::jsonb;
notify pgrst, 'reload schema';
