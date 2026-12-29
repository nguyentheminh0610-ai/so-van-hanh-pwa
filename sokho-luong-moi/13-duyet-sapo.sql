-- ================================================================================
-- MUC 13 (30/12/2026): DUYET BAO -> TU TAO DON NHAP TREN SAPO. Chay SAU 08-nhap-hang.sql. Chay lai khong hai gi.
-- Luong (chu shop chot 30/12/2026): kho kiem xong bao -> Ngoc (quan ly) bam Duyet + ma PIN -> may chu tao don nhap Sapo
--   + nhap kho -> Ngoc bam Cap nhat de lay tong chua thanh toan cho tin nhan gui nha cung cap.
-- Goi Sapo nam o Edge Function supabase/functions/nhap-sapo. Khoa Sapo o Secrets cua Supabase, KHONG o day.
-- 3 lop chong nhap trung: (1) nh_day_nhan khoa bao truoc khi goi Sapo; (2) ma don Sapo ghi lai ngay khi tao xong,
--   lam lai thi lam tiep don do; (3) don tren Sapo mang ma tham chieu SOKHO-<id bao>, khong ro ket qua thi tim lai theo ma nay.
-- Ma PIN KHONG nam trong file nay (repo cong khai): xem cau lenh cuoi file.
-- ================================================================================
create extension if not exists pgcrypto with schema extensions;

alter table public.warehouse_inbound_bags
  add column if not exists sapo_buoc text,        -- null | dang_day | loi (chac chan chua tao don) | khong_ro (mat mang luc tao don)
  add column if not exists sapo_id bigint,        -- id don nhap tren Sapo
  add column if not exists sapo_ma text,          -- ma REI...
  add column if not exists sapo_loi text,
  add column if not exists day_luc timestamptz;
alter table public.warehouse_inbound_bags drop constraint if exists inbound_sapo_buoc_ck;
alter table public.warehouse_inbound_bags add constraint inbound_sapo_buoc_ck check (sapo_buoc in ('dang_day','loi','khong_ro'));
create unique index if not exists uq_inbound_sapo_id on public.warehouse_inbound_bags(sapo_id) where sapo_id is not null;

-- ---------- nguoi duoc duyet + ma PIN rieng (ma hoa) ----------
create table if not exists public.warehouse_inbound_duyet (
  ten text primary key, pin_hash text not null, sai int not null default 0, khoa_den timestamptz, sua_luc timestamptz not null default now()
);
alter table public.warehouse_inbound_duyet enable row level security;
revoke all on public.warehouse_inbound_duyet from anon, authenticated;

-- sai 5 lan lien tiep thi khoa 15 phut. Khong raise vi raise se mat so lan dem sai.
create or replace function public.nh_pin_kiem(p_ten text, p_pin text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r public.warehouse_inbound_duyet%rowtype;
begin
  select * into r from public.warehouse_inbound_duyet where lower(ten) = lower(trim(coalesce(p_ten,''))) for update;
  if not found then return jsonb_build_object('loi', coalesce(nullif(trim(p_ten),''), 'Bạn') || ' không có quyền duyệt.'); end if;
  if r.khoa_den > now() then return jsonb_build_object('loi', 'Sai mã PIN quá 5 lần, thử lại sau ' || ceil(extract(epoch from r.khoa_den - now()) / 60) || ' phút.', 'sai_pin', true); end if;
  if r.khoa_den is not null then r.sai := 0; end if;
  if p_pin is not null and r.pin_hash = extensions.crypt(p_pin, r.pin_hash) then
    update public.warehouse_inbound_duyet set sai = 0, khoa_den = null where ten = r.ten;
    return jsonb_build_object('ok', true, 'ten', r.ten);
  end if;
  update public.warehouse_inbound_duyet set sai = r.sai + 1, khoa_den = case when r.sai + 1 >= 5 then now() + interval '15 minutes' end where ten = r.ten;
  return jsonb_build_object('loi', case when r.sai + 1 >= 5 then 'Sai mã PIN quá 5 lần, khoá 15 phút.' else 'Sai mã PIN, còn ' || 4 - r.sai || ' lần.' end, 'sai_pin', true);
end $$;

-- ---------- bao dang day / da co don Sapo thi KHONG ai sua, xoa, doi trang thai duoc (chan o 1 cho cho moi ham nh_*) ----------
create or replace function public.nh__chan_sua() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce(current_setting('nh.day', true), '') <> '1' and (old.sapo_id is not null or old.sapo_buoc in ('dang_day','khong_ro'))
     and (new.dong, new.sl_kiem, new.sl_bao, new.ncc_id, new.ngay_ve, new.so_bao, new.trang_thai)
         is distinct from (old.dong, old.sl_kiem, old.sl_bao, old.ncc_id, old.ngay_ve, old.so_bao, old.trang_thai) then
    raise exception 'Bao này % trên Sapo nên không sửa ở đây được.', case when old.sapo_ma is not null then 'đã có đơn ' || old.sapo_ma else 'đang tạo đơn' end;
  end if;
  return new;
end $$;
drop trigger if exists nh_chan_sua on public.warehouse_inbound_bags;
create trigger nh_chan_sua before update on public.warehouse_inbound_bags for each row execute function public.nh__chan_sua();

-- ---------- 4 ham duoi CHI Edge Function goi duoc (service_role) ----------
create or replace function public.nh_day_xem(p_id bigint) returns jsonb
language sql stable security definer set search_path = '' as
$$ select to_jsonb(b) - 'khoa' from public.warehouse_inbound_bags b where b.id = p_id $$;

-- giu cho bao truoc khi goi Sapo. p_sua_luc = luc sua cua ban nguoi duyet dang nhin: kho vua sua so thi bat xem lai
create or replace function public.nh_day_nhan(p_id bigint, p_ten text, p_sua_luc timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare b public.warehouse_inbound_bags;
begin
  if not exists (select 1 from public.warehouse_inbound_cfg where k = 'tu_dong' and v = '1') then return '{"loi":"Chức năng tự đẩy Sapo đang tắt."}'; end if;   -- tat la chan o may chu, khong chi an nut
  select * into b from public.warehouse_inbound_bags where id = p_id for update;
  if not found or b.trang_thai = 'huy' then return '{"loi":"Không thấy bao này."}'; end if;
  if b.trang_thai = 'da_sapo' then return jsonb_build_object('loi', 'Bao này đã nhập Sapo rồi' || coalesce(' (' || b.sapo_ma || ')', '') || '.', 'xong', true); end if;
  if b.trang_thai <> 'da_kiem' then return '{"loi":"Bao này kho chưa kiểm xong."}'; end if;
  if b.ncc_id is null then return '{"loi":"Bao này chưa chọn nhà cung cấp."}'; end if;
  if b.sapo_buoc in ('dang_day','khong_ro') and b.day_luc > now() - interval '90 seconds' then
    return '{"loi":"Bao này đang được đẩy lên Sapo, chờ khoảng 2 phút rồi xem lại."}'; end if;
  if b.sua_luc is distinct from p_sua_luc then return '{"loi":"Số của bao vừa được sửa. Xem lại rồi duyệt.","sua":true}'; end if;
  perform set_config('nh.day', '1', true);
  update public.warehouse_inbound_bags set sapo_buoc = 'dang_day', day_luc = now(), sapo_loi = null where id = p_id;
  perform public.nh__log(p_id, p_ten, 'duyet', jsonb_build_object('sl_kiem', b.sl_kiem, 'lam_tiep', b.sapo_ma, 'buoc_cu', b.sapo_buoc));
  return jsonb_build_object('ok', true, 'bao', to_jsonb(b) - 'khoa');
end $$;

-- p_viec: tao (Sapo vua tra id don) | xong (da nhap kho, da doi so) | loi | khong_ro | bo (don tren Sapo da bi huy)
create or replace function public.nh_day_ghi(p_id bigint, p_ten text, p_viec text, p_sapo_id bigint default null, p_sapo_ma text default null, p_loi text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('nh.day', '1', true);
  if p_viec = 'tao' then
    update public.warehouse_inbound_bags set sapo_id = p_sapo_id, sapo_ma = p_sapo_ma where id = p_id;
  elsif p_viec = 'xong' then
    update public.warehouse_inbound_bags set trang_thai = 'da_sapo', sapo_nguoi = p_ten, sapo_luc = now(), sapo_buoc = null, sapo_loi = null, sua_luc = now() where id = p_id;
  elsif p_viec in ('loi','khong_ro') then
    update public.warehouse_inbound_bags set sapo_buoc = p_viec, sapo_loi = left(p_loi, 300),
      sapo_id = coalesce(p_sapo_id, sapo_id), sapo_ma = coalesce(p_sapo_ma, sapo_ma) where id = p_id;
  elsif p_viec = 'bo' then
    update public.warehouse_inbound_bags set sapo_id = null, sapo_ma = null where id = p_id;
  else return '{"loi":"Việc không đúng."}'; end if;
  perform public.nh__log(p_id, p_ten, 'sapo_' || p_viec, jsonb_build_object('don', p_sapo_ma, 'loi', p_loi));
  return '{"ok":true}';
end $$;

-- tong chua thanh toan: tach phan ghi ra dung chung cho job PC cu (nh_sapo_ghi, co khoa) va Edge Function
create or replace function public.nh_tong_ghi(p_ds jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if p_ds is null or jsonb_typeof(p_ds) <> 'array' or jsonb_array_length(p_ds) = 0 then return '{"loi":"Thiếu danh sách."}'; end if;
  update warehouse_inbound_sapo set so_don = 0, sl = 0, cap_nhat_luc = now() where true;
  insert into warehouse_inbound_sapo(ncc_id, ten, so_don, sl)
    select (d->>'id')::bigint, d->>'ten', (d->>'so_don')::int, (d->>'sl')::int from jsonb_array_elements(p_ds) d
  on conflict (ncc_id) do update set ten = excluded.ten, so_don = excluded.so_don, sl = excluded.sl, cap_nhat_luc = now();
  update warehouse_inbound_bags b set ncc_ten = s.ten from warehouse_inbound_sapo s where b.ncc_id = s.ncc_id and b.ncc_ten is distinct from s.ten;
  return jsonb_build_object('ok', true, 'so', jsonb_array_length(p_ds));
end $$;

-- ---------- doc: them co tu_dong + ten nguoi duyet. Bat / tat ca tinh nang bang 1 dong o bang cfg, khong can sua web ----------
create or replace function public.nh_doc() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('bao', coalesce((select jsonb_agg(to_jsonb(b) - 'khoa' order by b.ngay_ve, b.so_bao) from warehouse_inbound_bags b
    where b.trang_thai in ('cho_kiem','da_kiem') or (b.trang_thai = 'da_sapo' and b.ngay_ve >= current_date - 45)), '[]'::jsonb),
    'ncc', coalesce((select jsonb_agg(to_jsonb(s) order by s.sl desc, s.ten) from warehouse_inbound_sapo s), '[]'::jsonb),
    'tu_dong', exists (select 1 from warehouse_inbound_cfg where k = 'tu_dong' and v = '1'),
    'nguoi_duyet', coalesce((select jsonb_agg(ten order by ten) from warehouse_inbound_duyet), '[]'::jsonb))   -- chi ten, khong co PIN
$$;

revoke all on function public.nh_pin_kiem(text,text), public.nh_day_xem(bigint), public.nh_day_nhan(bigint,text,timestamptz),
  public.nh_day_ghi(bigint,text,text,bigint,text,text), public.nh_tong_ghi(jsonb), public.nh__chan_sua() from public, anon, authenticated;
grant execute on function public.nh_pin_kiem(text,text), public.nh_day_xem(bigint), public.nh_day_nhan(bigint,text,timestamptz),
  public.nh_day_ghi(bigint,text,text,bigint,text,text), public.nh_tong_ghi(jsonb) to service_role;
notify pgrst, 'reload schema';

-- DAT / DOI PIN NGUOI DUYET (chu shop tu chay trong SQL Editor, thay <TEN> va <PIN>; KHONG luu PIN that vao file):
-- insert into public.warehouse_inbound_duyet(ten, pin_hash) values ('<TEN>', extensions.crypt('<PIN>', extensions.gen_salt('bf', 10)))
--   on conflict (ten) do update set pin_hash = excluded.pin_hash, sai = 0, khoa_den = null, sua_luc = now();
-- BAT:  insert into public.warehouse_inbound_cfg(k, v) values ('tu_dong', '1') on conflict (k) do update set v = '1';
-- TAT:  update public.warehouse_inbound_cfg set v = '0' where k = 'tu_dong';
