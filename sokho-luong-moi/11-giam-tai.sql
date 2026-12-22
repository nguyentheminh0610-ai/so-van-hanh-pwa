-- MUC 11 (23/12/2026): GIAM TAI SUPABASE (chu shop duyet 12 muc, 23/12/2026)
-- Ly do: goi mien phi vuot han muc (du lieu lay ra 5,12/5 GB, nhat ky 1,01/1 GB). Web So Kho truoc day
-- cu 6-60 giay tai lai ca danh sach du khong co gi moi. Tu nay web chi hoi 1 cau nhe "co gi moi khong"
-- (kho_nhip), bang nao doi moi tai bang do. The "Hang ve kho" de Supabase so san (kho_hang_ve), khong
-- tai ca 969 phieu + 939 ma ve may nua.
-- File nay CHI THEM 2 HAM DOC, khong sua/xoa du lieu. Chay lai nhieu lan khong sao.
-- Chua chay file nay thi web van chay: tu lui ve cach cu, tai lai 60 giay/lan.

-- 1) Dau van tay cua tung bang: so dong + id lon nhat (+ gio cap nhat). Doi = co nguoi vua ghi/xoa.
create or replace function public.kho_nhip() returns jsonb language sql stable as $$
  select jsonb_build_object(
    'hoan',  (select count(*) || ':' || coalesce(max(id), 0) from public.warehouse_return_checks),
    'di',    (select count(*) || ':' || coalesce(max(id), 0) from public.warehouse_outbound_checks),
    'chua',  (select count(*) || ':' || coalesce(max(id), 0) from public.warehouse_unpacked_log),
    'viec',  (select count(*) filter (where done is not true) || ':' || coalesce(max(id), 0) from public.warehouse_notices),
    'tre',   (select count(*) || ':' || count(*) filter (where da_tich) || ':' || coalesce(extract(epoch from max(quet_luc))::bigint, 0) from public.warehouse_late_orders),
    'xem',   (select count(*) || ':' || coalesce(max(id), 0) from public.warehouse_late_ack),
    'san',   (select quet_luc from public.warehouse_live_orders where id = 1),
    'feed',  (select count(*) || ':' || count(*) filter (where resolved_at is not null) || ':' || coalesce(extract(epoch from max(synced_at))::bigint, 0) from public.platform_returns_feed),
    'vattu', (select count(*) || ':' || coalesce(max(id), 0) from public.warehouse_supplies_log)
  );
$$;

-- 2) The "Hang ve kho": chi tra ve kien CAN HIEN.
--    quet = gio kho quet "Tich don hoan" (khop theo ma hoan hoac ma chieu di, viet hoa, bo khoang trang;
--    giong normalizeScanCode tren web). Kien da quet chi giu neu san bao ve trong 2 ngay gan day
--    (web tu loc tiep: chi hien kien ve HOM NAY). transit = so kien con tren duong ve, chua quet.
create or replace function public.kho_hang_ve() returns jsonb language sql stable as $$
  with quet as (
    select upper(regexp_replace(code, '\s', '', 'g')) as ma, max(scanned_at) as luc
    from public.warehouse_return_checks group by 1
  ), f as (
    select p.id, p.platform, p.return_type, p.shipment_status, p.return_tracking, p.outbound_tracking, p.order_name,
           p.returned_at, p.returned_on, p.created_on,
           (select q.luc
              from unnest(array_remove(array[p.return_tracking]::text[] || string_to_array(coalesce(p.outbound_tracking, ''), '+'), null))
                   with ordinality c(ma, i)
              join quet q on q.ma = upper(regexp_replace(c.ma, '\s', '', 'g'))
             where c.ma <> '' order by c.i limit 1) as quet
    from public.platform_returns_feed p
    where p.resolved_at is null and p.shipment_status in ('returned', 'returning')
  )
  select jsonb_build_object(
    'transit', (select count(*) from f where shipment_status <> 'returned' and quet is null),
    'rows', coalesce((select jsonb_agg(to_jsonb(f) order by f.id) from f
                       where shipment_status = 'returned'
                         and (quet is null or coalesce(returned_at, returned_on::timestamptz, created_on::timestamptz) >= now() - interval '2 days')), '[]'::jsonb)
  );
$$;

grant execute on function public.kho_nhip() to anon, authenticated;
grant execute on function public.kho_hang_ve() to anon, authenticated;
notify pgrst, 'reload schema';
