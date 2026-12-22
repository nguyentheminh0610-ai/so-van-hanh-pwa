-- ================================================================================
-- MUC 8: NHAP HANG THEO TUNG BAO - tab "8. Nhap hang" cua So Kho.
-- BAN CO NHAP TRUOC (chu shop chot 23/12/2026, thay cho ban rut gon toi 22/12 "kho tu ghi bao"):
-- chu shop can quan ly so tong tung bao nen lam lai buoc nhap truoc, nhung chi 3 thong tin:
--   1) Chu shop / Ngoc "Nhap bao ve": NGAY VE, BAO SO MAY, SO LUONG TONG cua bao. Bao nam o muc "Cho kiem".
--   2) Kho chon dung bao (theo ngay + so bao) roi dem tung ma/size. Tong dem phai khop so nhap;
--      lech thi man hinh bao do va hoi lai, lech that van luu duoc va bao do mang canh bao (chot 22/12).
--   3) Chu shop / Ngoc tu go len Sapo bang tay roi bam "Da nhap Sapo".
-- Bao kho kiem truoc khi co nguoi nhap: kho tu ghi so bao + so tren bao (p_id null); ai nhap sau cung ngay,
--   cung so bao thi gop vao bao do.
-- THEM 23/12/2026 (chu shop ke quy trinh that): moi lan nhap Sapo xong chu shop nhan Zalo cho nha cung cap
--   "hom nay kiem bao nhieu" + "tong chua thanh toan" (= tong cac don nhap DANG GIAO DICH tren Sapo), de hai ben
--   chot so va den ky thi tra tien theo dung so tong do. Vi vay:
--   - Bao co NHA CUNG CAP (nguoi nhap truoc chon; kho khong can biet). So bao tinh rieng theo ngay + nha cung cap.
--   - Bang warehouse_inbound_sapo giu tong "dang giao dich" tung nha cung cap. May PC doc Sapo roi ghi vao bang nay
--     bang ham nh_sapo_ghi (tools/sync_nhap_hang_sapo.py). Ham doi khoa rieng: so nay dung de tra tien nen khong de
--     ai co duong link So Kho cung sua duoc. Khoa nam o may PC (~/.config/sapo/sokho-sync.json), bang cfg chi giu ma bam.
--   - Man hinh soan san tin nhan (khong co ma SKU) tu cac so tren.
-- KHONG co: buoc duyet, nha cung cap, thanh toan, ma phieu REI, ma PIN.
-- Web KHONG doc/ghi thang vao bang, chi goi cac ham nh_*. Ham tra {"loi": "..."} de man hinh hien cau bao loi.
-- Chay 1 lan trong Supabase > SQL Editor. Chay lai khong hai gi.
-- ================================================================================
create table if not exists public.warehouse_inbound_bags (
  id bigint generated always as identity primary key,
  ngay_ve date not null,
  so_bao int not null check (so_bao between 1 and 999),      -- bao so may trong ngay ve
  sl_bao int check (sl_bao between 1 and 100000),            -- so luong tong nhap truoc (hoac so in tren bao neu kho tu ghi)
  ncc_id bigint, ncc_ten text,                               -- nha cung cap (id + ten tren Sapo); null = chua chon
  nguoi_nhap text, nhap_luc timestamptz,                     -- nguoi nhap truoc; null = bao kho tu ghi
  nguoi_kiem text, kiem_luc timestamptz,
  dong jsonb not null default '[]'::jsonb,                   -- [{sku, ten, size, sl}]
  sl_kiem int not null default 0,
  trang_thai text not null default 'da_kiem' check (trang_thai in ('cho_kiem','da_kiem','da_sapo','huy')),
  sapo_nguoi text, sapo_luc timestamptz,
  khoa text,                                                 -- ma rieng cua 1 lan bam luu: mat mang bam lai khong ra 2 bao
  sua_luc timestamptz not null default now()
);
drop index if exists public.uq_inbound_ngay_bao;
create unique index if not exists uq_inbound_ngay_ncc_bao on public.warehouse_inbound_bags(ngay_ve, coalesce(ncc_id, 0), so_bao) where trang_thai <> 'huy';
create unique index if not exists uq_inbound_khoa on public.warehouse_inbound_bags(khoa) where khoa is not null;

create table if not exists public.warehouse_inbound_log (
  id bigint generated always as identity primary key,
  bao_id bigint not null, luc timestamptz not null default now(), ai text, viec text not null, chi_tiet jsonb
);

-- tong don nhap "Dang giao dich" (= chua thanh toan) tren Sapo theo nha cung cap; cung la danh sach nha cung cap de chon
create table if not exists public.warehouse_inbound_sapo (
  ncc_id bigint primary key, ten text not null, so_don int not null default 0, sl int not null default 0,
  cap_nhat_luc timestamptz not null default now()
);
create table if not exists public.warehouse_inbound_cfg (k text primary key, v text not null);

alter table public.warehouse_inbound_bags enable row level security;
alter table public.warehouse_inbound_log enable row level security;
alter table public.warehouse_inbound_sapo enable row level security;
alter table public.warehouse_inbound_cfg enable row level security;
revoke all on public.warehouse_inbound_bags, public.warehouse_inbound_log, public.warehouse_inbound_sapo, public.warehouse_inbound_cfg from anon, authenticated;

create or replace function public.nh__log(p_id bigint, p_ai text, p_viec text, p_ct jsonb) returns void
language sql security definer set search_path = public as
$$ insert into warehouse_inbound_log(bao_id, ai, viec, chi_tiet) values (p_id, p_ai, p_viec, p_ct) $$;

-- ---------- doc: bao cho kiem + bao chua nhap Sapo + bao da nhap trong 45 ngay ----------
create or replace function public.nh_doc() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('bao', coalesce((select jsonb_agg(to_jsonb(b) - 'khoa' order by b.ngay_ve, b.so_bao) from warehouse_inbound_bags b
    where b.trang_thai in ('cho_kiem','da_kiem') or (b.trang_thai = 'da_sapo' and b.ngay_ve >= current_date - 45)), '[]'::jsonb),
    'ncc', coalesce((select jsonb_agg(to_jsonb(s) order by s.sl desc, s.ten) from warehouse_inbound_sapo s), '[]'::jsonb))
$$;

-- ---------- may PC ghi tong "dang giao dich" doc tu Sapo. [{id, ten, so_don, sl}] ----------
create or replace function public.nh_sapo_ghi(p_khoa text, p_ds jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from warehouse_inbound_cfg where k = 'sapo_khoa' and v = encode(sha256(convert_to(coalesce(p_khoa,''), 'UTF8')), 'hex'))
    then return '{"loi":"Sai khoá."}'; end if;
  if p_ds is null or jsonb_typeof(p_ds) <> 'array' then return '{"loi":"Thiếu danh sách."}'; end if;
  update warehouse_inbound_sapo set so_don = 0, sl = 0, cap_nhat_luc = now() where true;   -- nha cung cap da tra het tien: ve 0, van giu ten de chon
  insert into warehouse_inbound_sapo(ncc_id, ten, so_don, sl)
    select (d->>'id')::bigint, d->>'ten', (d->>'so_don')::int, (d->>'sl')::int from jsonb_array_elements(p_ds) d
  on conflict (ncc_id) do update set ten = excluded.ten, so_don = excluded.so_don, sl = excluded.sl, cap_nhat_luc = now();
  update warehouse_inbound_bags b set ncc_ten = s.ten from warehouse_inbound_sapo s where b.ncc_id = s.ncc_id and b.ncc_ten is distinct from s.ten;   -- doi ten tren Sapo
  return jsonb_build_object('ok', true, 'so', jsonb_array_length(p_ds));
end $$;

-- ---------- chon / doi nha cung cap cho 1 bao (bao kho tu ghi thi chua co) ----------
create or replace function public.nh_dat_ncc(p_id bigint, p_ten text, p_ncc_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b warehouse_inbound_bags; v_ncc text;
begin
  if coalesce(trim(p_ten),'') = '' then return '{"loi":"Chưa chọn người trực."}'; end if;
  select ten into v_ncc from warehouse_inbound_sapo where ncc_id = p_ncc_id;
  if not found then return '{"loi":"Không thấy nhà cung cấp này."}'; end if;
  select * into b from warehouse_inbound_bags where id = p_id for update;
  if not found or b.trang_thai = 'huy' then return '{"loi":"Không thấy bao này."}'; end if;
  update warehouse_inbound_bags set ncc_id = p_ncc_id, ncc_ten = v_ncc, sua_luc = now() where id = p_id;
  perform nh__log(p_id, p_ten, 'ncc', jsonb_build_object('cu', b.ncc_ten, 'moi', v_ncc));
  return '{"ok":true}';
exception when unique_violation then return jsonb_build_object('loi', 'Nhà cung cấp này đã có Bao ' || b.so_bao || ' ngày đó rồi.');
end $$;

-- ---------- nhap truoc: 1 ngay ve + nhieu bao [{so, sl}]. Loi 1 bao thi khong luu bao nao ----------
drop function if exists public.nh_nhap(text,date,jsonb);
create or replace function public.nh_nhap(p_staff text, p_ngay date, p_bao jsonb, p_ncc_id bigint default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b warehouse_inbound_bags; r record; v_id bigint; n int := 0; v_ncc text;
  v_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; v_ngay date := coalesce(p_ngay, v_nay);
begin
  if coalesce(trim(p_staff),'') = '' then return '{"loi":"Chưa chọn người trực."}'; end if;
  if v_ngay > v_nay or v_ngay < v_nay - 60 then return '{"loi":"Ngày về không đúng."}'; end if;
  if p_ncc_id is not null then
    select ten into v_ncc from warehouse_inbound_sapo where ncc_id = p_ncc_id;
    if not found then return '{"loi":"Không thấy nhà cung cấp này."}'; end if;
  end if;
  begin
    if coalesce(jsonb_array_length(p_bao), 0) = 0 then return '{"loi":"Chưa điền bao nào."}'; end if;
    if exists (select 1 from jsonb_array_elements(p_bao) d where coalesce((d->>'so')::int, 0) not between 1 and 999 or coalesce((d->>'sl')::int, 0) not between 1 and 100000)
      then return '{"loi":"Số bao hoặc số lượng không đúng."}'; end if;
    if (select count(*) <> count(distinct (d->>'so')::int) from jsonb_array_elements(p_bao) d)
      then return '{"loi":"Có số bao bị ghi 2 lần."}'; end if;
  exception when invalid_text_representation or numeric_value_out_of_range or invalid_parameter_value then
    return '{"loi":"Số bao và số lượng phải là số nguyên."}';
  end;
  for r in select (d->>'so')::int so, (d->>'sl')::int sl from jsonb_array_elements(p_bao) d order by 1 loop
    -- cung ngay + cung nha cung cap + cung so bao; hoac bao kho tu ghi (chua co nha cung cap) cung so
    select * into b from warehouse_inbound_bags where ngay_ve = v_ngay and so_bao = r.so and trang_thai <> 'huy'
      and (ncc_id is not distinct from p_ncc_id or (ncc_id is null and nguoi_nhap is null)) order by ncc_id nulls last limit 1 for update;
    if not found then
      insert into warehouse_inbound_bags(ngay_ve, so_bao, sl_bao, ncc_id, ncc_ten, nguoi_nhap, nhap_luc, trang_thai)
      values (v_ngay, r.so, r.sl, p_ncc_id, v_ncc, p_staff, now(), 'cho_kiem') returning id into v_id;
      perform nh__log(v_id, p_staff, 'nhap', jsonb_build_object('sl_bao', r.sl));
    elsif b.trang_thai = 'cho_kiem' and b.sl_bao = r.sl then null;            -- bam lai sau khi mat mang
    elsif b.trang_thai = 'da_kiem' and b.nguoi_nhap is null then              -- kho da kiem truoc: gop so nhap vao bao do
      update warehouse_inbound_bags set sl_bao = r.sl, ncc_id = p_ncc_id, ncc_ten = v_ncc, nguoi_nhap = p_staff, nhap_luc = now(), sua_luc = now() where id = b.id;
      perform nh__log(b.id, p_staff, 'nhap_sau', jsonb_build_object('sl_bao', r.sl, 'sl_bao_cu', b.sl_bao));
    else
      raise exception 'Ngày % đã có Bao % rồi. Đổi số bao hoặc sửa bao đó.', to_char(v_ngay, 'DD/MM'), r.so;
    end if;
    n := n + 1;
  end loop;
  return jsonb_build_object('ok', true, 'so', n);
exception when raise_exception then return jsonb_build_object('loi', sqlerrm);
  when unique_violation then return '{"loi":"Đang có người lưu cùng lúc, bấm lưu lại."}';
end $$;

-- ---------- sua so luong nhap cua 1 bao nhap truoc (chua nhap Sapo) ----------
create or replace function public.nh_sua_nhap(p_id bigint, p_ten text, p_sl int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b warehouse_inbound_bags;
begin
  if coalesce(trim(p_ten),'') = '' then return '{"loi":"Chưa chọn người trực."}'; end if;
  if coalesce(p_sl, 0) not between 1 and 100000 then return '{"loi":"Số lượng không đúng."}'; end if;
  select * into b from warehouse_inbound_bags where id = p_id for update;
  if not found or b.trang_thai not in ('cho_kiem','da_kiem') or b.nguoi_nhap is null then return '{"loi":"Bao này đã nhập Sapo hoặc đã xoá, không sửa được."}'; end if;
  update warehouse_inbound_bags set sl_bao = p_sl, sua_luc = now() where id = p_id;
  perform nh__log(p_id, p_ten, 'sua_nhap', jsonb_build_object('cu', b.sl_bao, 'moi', p_sl));
  return '{"ok":true}';
end $$;

-- ---------- luu so dem cua 1 bao ----------
-- p_id = bao nhap truoc: ghi so dem (ngay, so bao, so nhap giu nguyen). p_id = bao da kiem: sua so dem.
-- p_id null = bao chua ai nhap truoc, kho tu ghi so bao (bo trong thi lay so ke tiep) + so tren bao.
drop function if exists public.nh_luu(bigint,text,date,int,jsonb,text);
create or replace function public.nh_luu(p_id bigint, p_staff text, p_ngay date, p_so_bao int, p_sl_bao int, p_dong jsonb, p_khoa text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b warehouse_inbound_bags; t int; v_id bigint; v_so int;
  v_nay date := (now() at time zone 'Asia/Ho_Chi_Minh')::date; v_ngay date := coalesce(p_ngay, v_nay);
begin
  if coalesce(trim(p_staff),'') = '' then return '{"loi":"Chưa chọn người trực."}'; end if;
  if v_ngay > v_nay or v_ngay < v_nay - 60 then return '{"loi":"Ngày về không đúng."}'; end if;
  if p_so_bao is not null and p_so_bao not between 1 and 999 then return '{"loi":"Số bao không đúng."}'; end if;
  if p_sl_bao is not null and p_sl_bao not between 1 and 100000 then return '{"loi":"Số ghi trên bao không đúng."}'; end if;
  begin
    if coalesce(jsonb_array_length(p_dong), 0) = 0 then return '{"loi":"Chưa điền số lượng nào."}'; end if;
    if exists (select 1 from jsonb_array_elements(p_dong) d where coalesce(d->>'sku','') = '' or coalesce((d->>'sl')::int, 0) not between 1 and 100000)
      then return '{"loi":"Có dòng thiếu mã hoặc số lượng không đúng."}'; end if;
    if (select count(*) <> count(distinct d->>'sku') from jsonb_array_elements(p_dong) d)
      then return '{"loi":"Có mã bị ghi 2 lần."}'; end if;
    select sum((d->>'sl')::int) into t from jsonb_array_elements(p_dong) d;
  exception when invalid_text_representation or numeric_value_out_of_range or invalid_parameter_value then
    return '{"loi":"Số lượng phải là số nguyên."}';
  end;

  if p_id is not null then
    select * into b from warehouse_inbound_bags where id = p_id for update;
    if not found or b.trang_thai not in ('cho_kiem','da_kiem') then return '{"loi":"Bao này đã nhập Sapo hoặc đã xoá, không sửa được."}'; end if;
    if b.nguoi_nhap is not null then
      update warehouse_inbound_bags set dong = p_dong, sl_kiem = t, trang_thai = 'da_kiem', sua_luc = now(),
        nguoi_kiem = case when b.trang_thai = 'cho_kiem' then p_staff else nguoi_kiem end,
        kiem_luc = case when b.trang_thai = 'cho_kiem' then now() else kiem_luc end where id = p_id;
      perform nh__log(p_id, p_staff, case when b.trang_thai = 'cho_kiem' then 'kiem' else 'sua' end,
        jsonb_build_object('sl_bao', b.sl_bao, 'sl_kiem', t, 'cu', case when b.trang_thai = 'da_kiem' then jsonb_build_object('sl_kiem', b.sl_kiem, 'dong', b.dong) end));
      return jsonb_build_object('ok', true, 'id', p_id, 'so_bao', b.so_bao, 'tong', t);
    end if;
    v_so := coalesce(p_so_bao, b.so_bao);
    if v_ngay <> b.ngay_ve and p_so_bao is null then
      select coalesce(max(so_bao), 0) + 1 into v_so from warehouse_inbound_bags where ngay_ve = v_ngay and trang_thai <> 'huy';
    end if;
    update warehouse_inbound_bags set ngay_ve = v_ngay, so_bao = v_so, sl_bao = p_sl_bao, dong = p_dong, sl_kiem = t, sua_luc = now() where id = p_id;
    perform nh__log(p_id, p_staff, 'sua', jsonb_build_object('cu', jsonb_build_object('ngay', b.ngay_ve, 'so_bao', b.so_bao, 'sl_bao', b.sl_bao, 'sl_kiem', b.sl_kiem, 'dong', b.dong), 'sl_kiem', t));
    return jsonb_build_object('ok', true, 'id', p_id, 'so_bao', v_so, 'tong', t);
  end if;

  for i in 1..5 loop
    select id, so_bao into v_id, v_so from warehouse_inbound_bags where khoa = p_khoa;   -- bam lai sau khi mat mang
    if found then return jsonb_build_object('ok', true, 'id', v_id, 'so_bao', v_so, 'tong', t); end if;
    if p_so_bao is not null and exists (select 1 from warehouse_inbound_bags where ngay_ve = v_ngay and so_bao = p_so_bao and trang_thai <> 'huy')
      then return jsonb_build_object('loi', 'Ngày này đã có Bao ' || p_so_bao || '. Chọn bao đó trong danh sách, hoặc đổi số bao.'); end if;
    begin
      v_so := p_so_bao;
      if v_so is null then select coalesce(max(so_bao), 0) + 1 into v_so from warehouse_inbound_bags where ngay_ve = v_ngay and trang_thai <> 'huy'; end if;
      insert into warehouse_inbound_bags(ngay_ve, so_bao, sl_bao, nguoi_kiem, kiem_luc, dong, sl_kiem, khoa)
      values (v_ngay, v_so, p_sl_bao, p_staff, now(), p_dong, t, nullif(trim(coalesce(p_khoa,'')),'')) returning id into v_id;
      perform nh__log(v_id, p_staff, 'kiem', jsonb_build_object('sl_bao', p_sl_bao, 'sl_kiem', t));
      return jsonb_build_object('ok', true, 'id', v_id, 'so_bao', v_so, 'tong', t);
    exception when unique_violation then null;   -- 2 nguoi luu cung luc: thu lai
    end;
  end loop;
  return '{"loi":"Đang có người lưu cùng lúc, bấm lưu lại."}';
exception when unique_violation then return '{"loi":"Ngày này đã có bao cùng số, đổi số bao rồi lưu lại."}';
end $$;

-- ---------- sapo (da go len Sapo) | bo_sapo (danh dau nham) | xoa (chi bao chua nhap Sapo) ----------
create or replace function public.nh_viec(p_id bigint, p_ten text, p_viec text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b warehouse_inbound_bags;
begin
  if coalesce(trim(p_ten),'') = '' then return '{"loi":"Chưa chọn người trực."}'; end if;
  select * into b from warehouse_inbound_bags where id = p_id for update;
  if not found then return '{"loi":"Không thấy bao này."}'; end if;
  if p_viec = 'sapo' and b.trang_thai = 'da_kiem' then
    update warehouse_inbound_bags set trang_thai = 'da_sapo', sapo_nguoi = p_ten, sapo_luc = now(), sua_luc = now() where id = p_id;
  elsif p_viec = 'bo_sapo' and b.trang_thai = 'da_sapo' then
    update warehouse_inbound_bags set trang_thai = 'da_kiem', sapo_nguoi = null, sapo_luc = null, sua_luc = now() where id = p_id;
  elsif p_viec = 'xoa' and b.trang_thai in ('cho_kiem','da_kiem') then
    update warehouse_inbound_bags set trang_thai = 'huy', sua_luc = now() where id = p_id;
  else return '{"loi":"Bao vừa được người khác đổi, tải lại trang."}'; end if;
  perform nh__log(p_id, p_ten, p_viec, jsonb_build_object('tu', b.trang_thai));
  return '{"ok":true}';
end $$;

revoke all on function public.nh__log(bigint,text,text,jsonb) from public, anon, authenticated;
grant execute on function public.nh_doc(), public.nh_nhap(text,date,jsonb,bigint), public.nh_sua_nhap(bigint,text,int),
  public.nh_sapo_ghi(text,jsonb), public.nh_dat_ncc(bigint,text,bigint),
  public.nh_luu(bigint,text,date,int,int,jsonb,text), public.nh_viec(bigint,text,text) to anon, authenticated;
notify pgrst, 'reload schema';
