-- MUC 9 (23/12/2026): TAB "DON TON". Chi THEM 1 cot + 1 bang moi, khong sua / xoa gi dang co.
-- Chay 1 lan trong Supabase > SQL Editor. Chay lai khong hai gi.

-- Don hang da lay trong 10 ngay {san: {trang thai: [ma quet]}}, job 5 phut/lan ghi (tools/sync_live_orders.py)
alter table public.warehouse_live_orders add column if not exists da_di jsonb not null default '{}'::jsonb;

-- Moi luot quet don ton = 1 dong
create table if not exists public.warehouse_ton_luot (
  id text primary key,
  staff text,
  bat_dau timestamptz not null,
  chot_luc timestamptz,
  tom_tat jsonb not null default '{}'::jsonb,   -- so don tung nhom viec, de hien danh sach luot
  data jsonb not null default '{}'::jsonb,      -- danh sach don luc bat dau + ma da quet + viec da xu ly
  updated_at timestamptz not null default now()
);
create index if not exists warehouse_ton_luot_bat_dau on public.warehouse_ton_luot (bat_dau desc);
-- Bat RLS, chi mo dung quyen web So Kho can: xem / them / sua, KHONG cho xoa.
alter table public.warehouse_ton_luot enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'warehouse_ton_luot') then
    create policy ton_luot_xem on public.warehouse_ton_luot for select to anon, authenticated using (true);
    create policy ton_luot_them on public.warehouse_ton_luot for insert to anon, authenticated with check (true);
    create policy ton_luot_sua on public.warehouse_ton_luot for update to anon, authenticated using (true) with check (true);
  end if;
end $$;
revoke delete, truncate on public.warehouse_ton_luot from anon, authenticated;
grant select, insert, update on public.warehouse_ton_luot to anon, authenticated;
notify pgrst, 'reload schema';
