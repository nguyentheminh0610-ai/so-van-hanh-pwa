#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Đếm "đơn trước 16h" mỗi ngày từ Sapo rồi ghi vào Sổ Kho (Supabase) — chốt 17/11/2026.

Định nghĩa (dùng cho thưởng đơn trước 16h + thẻ "Đơn trước 16h" ở tab Tổng quan Sổ Kho):
- Đơn đến hạn của ngày D = đơn Shopee/TikTok KHÔNG huỷ, tạo từ 16:00 hôm trước đến 16:00 ngày D (+07:00).
  Số đơn này là MẪU.
- Đơn TRỄ = trong số đó, đơn vị vận chuyển CHƯA lấy lúc script chạy (Sapo: chưa có phiếu giao còn hiệu lực,
  hoặc có phiếu nhưng `issued_on` rỗng — xem .claude/shared/reference_sapo_api_don_chua_lay.md). Số đó là TỬ.
- ĐIỂM TRỄ (chủ shop chốt 04/12/2026, áp dụng từ tối 04/12/2026; ngưỡng thưởng hạ từ 10% xuống DƯỚI 5%):
    · đơn đến hạn hôm nay mà hãng chưa lấy = 1 điểm (như cũ);
    · đơn đến hạn từ các ngày TRƯỚC (lùi 10 ngày) mà tối nay vẫn chưa lấy = +10 điểm MỖI TỐI, cộng dồn
      (trễ 1 ngày = 1, 2 ngày = 11, 3 ngày = 21...). Điểm phạt cộng vào tu_so của NGÀY CHẠY, không sửa ngày cũ;
    · đơn HOẢ TỐC (la_hoa_toc): bỏ khỏi cả tử và mẫu;
    · NGÀY NGHỈ (chốt 04/12/2026): Chủ nhật mặc định + ngày anh Minh đánh dấu lễ/đặc biệt ở Sổ Kho. Tối ngày
      nghỉ job không ghi gì; đơn có hạn rơi vào ngày nghỉ được DỜI hạn sang ngày làm việc kế tiếp (vào mẫu
      ngày đó), nên không bị phạt +10 oan vì shipper nghỉ;
    · đơn bạn kho đã ghi "Hết hàng" (dòng mới nhất trong warehouse_unpacked_log): MIỄN 3 NGÀY kể từ lần ghi
      hết hàng đầu tiên (chốt 04/12/2026), sau đó tính như thường (tồn thì +10 mỗi tối). Vẫn nằm trong mẫu. Quản lý sửa/xoá dòng đó ở Sổ Kho (Danh sách → Đã in nhưng chưa đóng được) khi
      kho thật ra còn hàng -> từ tối đó đơn bị tính lại.
  tu_so vì vậy là ĐIỂM, có thể lớn hơn số đơn trễ. Chi tiết từng đơn + lý do ghi ở warehouse_cutoff_orders.tinh_trang.
- TỪ 1/1/2027 (chủ shop chốt tối 22/12/2026, thay mức "+1 mỗi tối" chốt trưa cùng ngày): bỏ +10;
    · đơn sàn trễ trong ngày = 1 điểm; trễ từ 1 ngày trở lên = 2 điểm MỖI TỐI còn tồn (1, 3, 5...);
    · ĐƠN GỬI BÙ (việc "Gửi đơn bù" trên Sổ Kho, warehouse_notices) lên sổ trước 16:00 mà 20:00 kho chưa
      Tích đơn đi = 2 điểm ngay trong ngày, mỗi tối sau còn tồn +2. Đơn bù không có trên Sapo nên lấy mốc
      "chưa tích đi", không phải "hãng chưa lấy". Đơn bù hạn hôm nay cũng cộng vào mẫu. Bấm "Đã xong" mà
      chưa tích đi vẫn tính trễ; phiếu gửi bù đã huỷ thì bỏ. Miễn hết hàng / ngày nghỉ giống đơn sàn.
      Mọi đơn gửi bù cộng vào dòng SHOPEE (gửi bằng SPX), không tách dòng riêng, không theo sàn đơn gốc.
      RIÊNG ĐƠN GỬI BÙ TÍNH TỪ 23/12/2026 (chủ shop chốt 23/12/2026: "Tính từ hôm nay", thay mốc 1/1/2027):
      từ tối 23/12 đơn bù nào 20:00 chưa tích đi là 2 điểm mỗi tối, kể cả đơn lên sổ trước đó còn treo (lùi 7 ngày);
      không cộng bù điểm cho các tối trước 23/12. Đơn sàn giữ +10 đến hết 31/12/2026.
- Chạy 20:00 (sau lượt shipper cuối + độ trễ Sapo), chỉ chốt NGÀY HÔM NAY. Không chốt lại ngày cũ vì
  hôm sau hãng lấy bù sẽ làm số tử giảm giả tạo.

Ghi vào:
  warehouse_cutoff_daily   (ngay, san, mau_so, tu_so, trang_thai='ok')  — giữ mãi, thưởng đọc từ đây
  warehouse_cutoff_orders  (từng đơn trễ)                               — TỰ XOÁ sau 40 ngày
Ngày nào anh Minh đã đánh dấu "đặc biệt" (trang_thai='dac_biet') thì script KHÔNG ghi đè.

Cách chạy:
  python tools/sync_cutoff_daily.py            chỉ in số liệu ra màn hình (không ghi gì)
  python tools/sync_cutoff_daily.py --ghi-so   ghi vào Supabase + xoá chi tiết quá 40 ngày
Chỉ ĐỌC Sapo. Lỗi thì thoát mã 1 (task 20:00 sẽ báo Telegram nếu đã cấu hình).
"""
import datetime
import json
import os
import sys
import urllib.request
import urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_don_chua_lay import api, gio_vn, la_hoa_toc, CRED, SAN, VN  # noqa: E402
from cau_hinh_luong import cau_hinh, gio_chot  # noqa: E402

SUPABASE_URL = "https://dyvublxyrldmmnsrfvpz.supabase.co"
# khoá anon công khai (cùng khoá app Sổ Kho và sync_returns_feed.py đang dùng)
SUPABASE_KEY = ("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR5dnVibHh5cmxkbW1uc3JmdnB6Iiwicm9s"
                "ZSI6ImFub24iLCJpYXQiOjE3ODg1MzU4MzMsImV4cCI6MjEwNDExMTgzM30.jM3hD0hNMZ5osaZHDDe5PSm9rQ1Jr6IdWFF0VjT1edI")
GIU_CHI_TIET_NGAY = 40
LUI_PHAT = 30   # đơn tồn tới 30 ngày vẫn bị phạt mỗi tối (cảnh báo đơn trễ chỉ lùi LUI_NGAY = 10 ngày)
# Giờ chốt + điểm trễ: từ 1/1/2027 chủ shop tự sửa ở Sổ Kho > Nhân sự > Cài đặt lương (chốt 23/12/2026), xem
# cau_hinh_luong.py. Số gốc: 16h, 1 điểm ngày đầu, 2 điểm mỗi tối còn tồn, đơn bù 2 điểm. Hết 31/12/2026 tồn = +10.
_CH = cau_hinh(datetime.datetime.now(VN).date())
GIO_CHOT, DIEM_1, DIEM_TON = _CH['gioChot'], _CH['diem1'], _CH['diemTon']
BU_TU = datetime.date(2026, 12, 23)   # đơn gửi bù chỉ tính từ ngày này (chủ shop chốt 23/12/2026: tính luôn, không chờ 1/1/2027)
DIEM_BU = _CH['diemBu']   # đơn gửi bù trễ tính điểm ngay trong ngày (gốc 2 điểm)
SAN_KEY = {'tiktokshop': 'tiktok', 'shopee': 'shopee'}


def sb(method, path, body=None, prefer=None):
    h = {'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + SUPABASE_KEY, 'Content-Type': 'application/json',
         'Accept-Encoding': 'gzip'}   # giảm tải Supabase 23/12/2026: đọc dạng nén
    if prefer:
        h['Prefer'] = prefer
    req = urllib.request.Request(SUPABASE_URL + '/rest/v1/' + path, method=method, headers=h,
                                 data=json.dumps(body).encode('utf-8') if body is not None else None)
    with urllib.request.urlopen(req, timeout=30) as r:
        raw = r.read()
        if r.headers.get('Content-Encoding') == 'gzip':
            import gzip
            raw = gzip.decompress(raw)
        raw = raw.decode('utf-8')
        return json.loads(raw) if raw else None


KHOA_QL = '[Quản lý'   # ghi chú quản lý đặt khi sửa "Hết hàng" -> mã đó KHÔNG bao giờ được miễn nữa
MIEN_HET_HANG = 3      # "Hết hàng" chỉ miễn 3 ngày kể từ lần ghi ĐẦU TIÊN (chốt 04/12/2026), sau đó tính như thường
CN_TU = datetime.date(2026, 12, 4)   # Chủ nhật mặc định là ngày nghỉ, áp dụng từ 04/12/2026 (chốt 04/12/2026)


def ngay_nghi(tu, den):
    """Tập ngày KHÔNG tính thưởng 16h trong [tu, den]: Chủ nhật (từ CN_TU) + ngày anh Minh đánh dấu ở
    Sổ Kho (warehouse_special_days: lễ / shipper nghỉ / sàn lỗi) + ngày bảng 16h đã để 'dac_biet'."""
    nghi = set()
    d = tu
    while d <= den:
        if d >= CN_TU and d.weekday() == 6:
            nghi.add(d)
        d += datetime.timedelta(days=1)
    for path in ('warehouse_special_days?ngay=gte.%s&ngay=lte.%s&select=ngay',
                 'warehouse_cutoff_daily?ngay=gte.%s&ngay=lte.%s&trang_thai=eq.dac_biet&select=ngay'):
        for r in sb('GET', path % (tu.isoformat(), den.isoformat())) or []:
            nghi.add(datetime.date.fromisoformat(r['ngay']))
    return nghi


def han_thuc(tao, nghi):
    """Hạn phải đi: đặt trước 16:00 -> trong ngày, từ 16:00 -> hôm sau; rơi vào ngày nghỉ thì dời sang
    ngày làm việc kế tiếp (đơn đặt thứ 7 sau 16h / Chủ nhật -> hạn thứ 2)."""
    h = tao.date() if tao.hour < gio_chot(tao.date()) else tao.date() + datetime.timedelta(days=1)
    while h in nghi:
        h += datetime.timedelta(days=1)
    return h


def ngay_lam_tre(han, hom_nay, nghi):
    """Số ngày làm việc đã trễ (bỏ ngày nghỉ) — chỉ để hiển thị."""
    n, d = 0, han
    while d < hom_nay:
        d += datetime.timedelta(days=1)
        if d not in nghi:
            n += 1
    return n


def het_hang(codes):
    """{mã: ngày ghi "Hết hàng" ĐẦU TIÊN} của các mã bạn kho đã ghi "Hết hàng" ở mục "Đơn đã in nhưng chưa
    đóng được" (warehouse_unpacked_log). Chỉ tính khi dòng MỚI NHẤT của mã là het_hang: quản lý sửa lý do /
    xoá dòng (kho thật ra còn hàng) thì đơn bị tính lại.
    Mã đã có trong Tích đơn đi thì KHÔNG coi là hết hàng nữa (đã đóng mà hãng chưa lấy = lỗi kho).
    `codes` gồm cả mã vận đơn lẫn MÃ ĐƠN sàn (đơn chưa in phiếu không có mã vận đơn, bạn kho gõ mã đơn).
    Mã có dòng quản lý đã sửa (ghi chú bắt đầu "[Quản lý") thì bị khoá: quét lại "Hết hàng" cũng không miễn."""
    khoa, moi, dau = set(), {}, {}
    codes = [c for c in codes if c]
    for i in range(0, len(codes), 80):
        lo = ','.join('"%s"' % c for c in codes[i:i + 80])
        for r in sb('GET', 'warehouse_unpacked_log?code=in.(%s)&select=code,reason,note,created_at&order=created_at.asc'
                    % urllib.parse.quote(lo)) or []:
            c = r['code'].strip().upper()
            moi[c] = r.get('reason')
            if r.get('reason') == 'het_hang' and c not in dau:
                t = datetime.datetime.fromisoformat(r['created_at'].replace('Z', '+00:00'))
                dau[c] = t.astimezone(VN).date()
            if (r.get('note') or '').startswith(KHOA_QL):
                khoa.add(c)
        # đã tích đơn đi = đã đóng được -> "hết hàng" không còn đúng, kiện nằm sót là lỗi kho (tính điểm)
        for r in sb('GET', 'warehouse_outbound_checks?code=in.(%s)&select=code' % urllib.parse.quote(lo)) or []:
            moi.pop(r['code'].strip().upper(), None)
    return {c: dau[c] for c, ly_do in moi.items() if ly_do == 'het_hang' and c not in khoa and c in dau}


def dem(cred, now, nghi):
    """Trả (mau, tre, ton, bo, tong):
    mau = số đơn có hạn (đã dời qua ngày nghỉ) đúng HÔM NAY theo sàn (đã bỏ hoả tốc);
    tre = đơn hạn hôm nay mà hãng chưa lấy (1 điểm); ton = đơn hạn từ ngày trước vẫn chưa lấy (phạt +10);
    mỗi đơn có 'het_hang' = True khi đang trong 3 ngày miễn (không tính điểm), 'hh_tu' = ngày ghi hết hàng
    đầu tiên (kể cả đã quá hạn miễn); bo = số đơn hoả tốc hạn hôm nay bỏ ra."""
    chot = now.replace(hour=GIO_CHOT, minute=0, second=0, microsecond=0)
    tu_xa = chot - datetime.timedelta(days=LUI_PHAT)
    hom_nay = now.date()
    fmt = lambda t: t.astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    don, page = [], 1
    while True:
        # Bỏ &fields=... (18/11/2026: Sapo trả 400 "Can't convert value to List" với tham số này)
        # lấy tới "bây giờ": đơn đặt thứ 7 sau 16h vẫn lấy được khi chạy thứ 2 (hạn đã dời sang thứ 2)
        rows = api(cred, '/admin/orders.json?created_on_min=%s&created_on_max=%s&limit=250&page=%d'
                   % (fmt(tu_xa), fmt(chot), page)).get('orders', [])
        if not rows:
            break
        don += rows
        page += 1
    mau = {'tiktok': 0, 'shopee': 0}
    tre, ton, bo, da_thay = [], [], 0, set()
    for o in don:
        if o.get('cancelled_on') or o.get('source_name') not in SAN or o['id'] in da_thay:
            continue
        da_thay.add(o['id'])   # phân trang nhiều ngày: đơn mới chen vào có thể làm 1 đơn lặp ở 2 trang
        t = gio_vn(o['created_on'])
        if not (tu_xa <= t < chot):
            continue
        han = han_thuc(t, nghi)
        if han > hom_nay:
            continue
        if la_hoa_toc(o):
            bo += 1 if han == hom_nay else 0
            continue
        san = SAN_KEY[o['source_name']]
        if han == hom_nay:
            mau[san] += 1
        phieu = [f for f in (o.get('fulfillments') or []) if f.get('status') != 'cancelled']
        if not phieu:
            tt = 'Chưa xử lý'
        elif any(not f.get('issued_on') for f in phieu):
            tt = 'Đã xử lý, chờ lấy'
        else:
            continue
        mvd = next((f.get('tracking_number') for f in phieu if f.get('tracking_number')), None)
        (tre if han == hom_nay else ton).append({
            'san': san, 'ma_don': o.get('source_identifier') or str(o['id']), 'tao_luc': t.isoformat(),
            'tinh_trang': tt, 'ma_van_don': mvd, 'ngay_tre': ngay_lam_tre(han, hom_nay, nghi)})
    ma = lambda d: [x for x in ((d['ma_van_don'] or '').strip().upper(), (d['ma_don'] or '').strip().upper()) if x]
    hh = het_hang(sorted({c for d in tre + ton for c in ma(d)}))
    for d in tre + ton:
        tu_ngay = min([hh[c] for c in ma(d) if c in hh] or [None], key=lambda x: x or datetime.date.max)
        d['hh_tu'] = tu_ngay
        d['het_hang'] = bool(tu_ngay) and (hom_nay - tu_ngay).days < MIEN_HET_HANG
    return mau, tre, ton, bo, len(don)


def gui_bu(now, nghi):
    """Đơn gửi bù chưa tích đi -> (mau theo sàn, danh sách trễ). Xem định nghĩa ở đầu file."""
    hom_nay = now.date()
    tu_xa = max(datetime.datetime.combine(BU_TU, datetime.time(), VN) - datetime.timedelta(days=7),
                now - datetime.timedelta(days=LUI_PHAT))
    rows = sb('GET', 'warehouse_notices?category=eq.gui_don_bu&created_at=gte.%s&select=order_code,content,created_at'
              % urllib.parse.quote(tu_xa.isoformat())) or []
    mau, ds, thay = {'tiktok': 0, 'shopee': 0}, [], set()
    for r in rows:
        ma = (r.get('order_code') or '').strip().upper()
        t = datetime.datetime.fromisoformat(r['created_at'].replace('Z', '+00:00')).astimezone(VN)
        han = han_thuc(t, nghi)
        if not ma or ma in thay or han > hom_nay:
            continue
        thay.add(ma)
        goc = (r.get('content') or '').split(' - ')[0].strip()   # "<mã đơn gốc> - <SL> Quần ..."
        san = 'shopee'   # chủ shop chốt 22/12/2026: đơn gửi bù đi SPX nên cộng hết vào SHOPEE, kể cả khách gốc mua TikTok
        ds.append({'san': san, 'ma_don': 'Bù ' + goc if goc and goc.upper() != ma else ma, 'ma_van_don': ma,
                   'tao_luc': t.isoformat(), 'han': han, 'ngay_tre': ngay_lam_tre(han, hom_nay, nghi)})
    if not ds:
        return mau, []
    lo = urllib.parse.quote(','.join('"%s"' % d['ma_van_don'] for d in ds))
    huy = {r['spx_tracking'].strip().upper() for r in
           sb('GET', 'resend_cases?status=eq.cancelled&spx_tracking=in.(%s)&select=spx_tracking' % lo) or []}
    tich = {r['code'].strip().upper() for r in
            sb('GET', 'warehouse_outbound_checks?code=in.(%s)&select=code' % lo) or []}
    ds = [d for d in ds if d['ma_van_don'] not in huy]
    for d in ds:
        mau[d['san']] += 1 if d['han'] == hom_nay else 0
    tre = [d for d in ds if d['ma_van_don'] not in tich]
    hh = het_hang([d['ma_van_don'] for d in tre])
    for d in tre:
        d['hh_tu'] = hh.get(d['ma_van_don'])
        d['het_hang'] = bool(d['hh_tu']) and (hom_nay - d['hh_tu']).days < MIEN_HET_HANG
    return mau, tre


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    ghi = '--ghi-so' in sys.argv
    now = datetime.datetime.now(VN)
    ngay = now.strftime('%Y-%m-%d')
    if now.hour < GIO_CHOT:
        print('! Chưa tới %d:00 — số liệu hôm nay chưa đủ, chỉ để xem thử.' % GIO_CHOT)
        if ghi:
            print('Không ghi sổ trước %d:00.' % GIO_CHOT)
            sys.exit(0)
    cred = json.load(open(CRED))
    nghi = ngay_nghi(now.date() - datetime.timedelta(days=LUI_PHAT + 7), now.date())
    if now.date() in nghi:
        print('%s là ngày nghỉ (Chủ nhật / lễ / ngày đặc biệt) — không tính thưởng 16h, không ghi gì. '
              'Đơn hạn hôm nay được dời sang ngày làm việc kế tiếp.' % ngay)
        return
    mau, tre, ton, bo, tong = dem(cred, now, nghi)
    mau_bu, bu = gui_bu(now, nghi) if now.date() >= BU_TU else ({}, [])
    S = ('tiktok', 'shopee')
    mau = {s: mau[s] + mau_bu.get(s, 0) for s in S}
    phat_bu = {s: sum(1 for d in bu if d['san'] == s and not d['het_hang']) for s in S}
    moi = {s: sum(1 for d in tre if d['san'] == s and not d['het_hang']) for s in S}
    phat = {s: sum(1 for d in ton if d['san'] == s and not d['het_hang']) for s in S}
    hh = {s: sum(1 for d in tre + ton + bu if d['san'] == s and d['het_hang']) for s in S}
    qua = lambda d: d['hh_tu'] and not d['het_hang']   # đã ghi hết hàng nhưng quá 3 ngày miễn
    tu = {s: DIEM_1 * moi[s] + DIEM_TON * phat[s] + DIEM_BU * phat_bu[s] for s in S}
    for s in S:
        print('%s %s: mẫu %d, điểm trễ %d = %d đơn trễ hôm nay x%d + %d đơn tồn x%d + %d đơn gửi bù x%d (%.1f%%); không tính %d đơn báo hết hàng'
              % (ngay, s, mau[s], tu[s], moi[s], DIEM_1, phat[s], DIEM_TON, phat_bu[s], DIEM_BU, 100.0 * tu[s] / mau[s] if mau[s] else 0, hh[s]))
    for d in ton:
        print('  tồn: %s | %s | %s | trễ %d ngày%s' % (d['ma_van_don'] or '(chưa có MVĐ)', d['san'], d['ma_don'],
                                                    d['ngay_tre'], ' | HẾT HÀNG (ghi %s), còn miễn' % d['hh_tu'].strftime('%d/%m') if d['het_hang']
                                                    else ' | hết hàng QUÁ %d NGÀY, tính lại' % MIEN_HET_HANG if qua(d) else ''))
    for d in bu:
        print('  gửi bù chưa tích đi: %s | %s | %s | trễ %d ngày%s' % (d['ma_van_don'], d['san'], d['ma_don'], d['ngay_tre'],
                                                              ' | HẾT HÀNG, còn miễn' if d['het_hang'] else ''))
    print('[đã quét %d đơn Sapo; bỏ %d đơn hoả tốc hôm nay]' % (tong, bo))
    if not ghi:
        print('(chạy thử — thêm --ghi-so để ghi vào Sổ Kho)')
        return
    # không ghi đè ngày đã đánh dấu đặc biệt
    cu = sb('GET', 'warehouse_cutoff_daily?ngay=eq.%s&select=san,trang_thai' % ngay) or []
    khoa = {r['san'] for r in cu if r.get('trang_thai') == 'dac_biet'}
    for s in S:
        if s in khoa:
            print('  %s: ngày đặc biệt, bỏ qua.' % s)
            continue
        ghi_chu = 'job 20:00 từ Sapo · %d đơn trễ hôm nay%s + %d đơn tồn x%d%s · không tính %d đơn báo hết hàng' % (
            moi[s], ' x%d' % DIEM_1 if DIEM_1 != 1 else '', phat[s], DIEM_TON, ' + %d đơn gửi bù x%d' % (phat_bu[s], DIEM_BU) if phat_bu[s] else '', hh[s])
        sb('POST', 'warehouse_cutoff_daily?on_conflict=ngay,san',
           [{'ngay': ngay, 'san': s, 'mau_so': mau[s], 'tu_so': tu[s], 'ma_don_tre': [], 'trang_thai': 'ok',
             'ghi_chu': ghi_chu}], prefer='resolution=merge-duplicates,return=minimal')
        sb('DELETE', 'warehouse_cutoff_orders?ngay=eq.%s&san=eq.%s' % (ngay, s))

    def dong(d, la_ton, la_bu=False):
        if d['het_hang']:
            tt = 'Báo hết hàng %s — miễn %d ngày, không tính' % (d['hh_tu'].strftime('%d/%m'), MIEN_HET_HANG)
        elif la_bu:
            tt = 'Gửi bù, chưa tích đi%s — %d điểm' % (', trễ %d ngày' % d['ngay_tre'] if d['ngay_tre'] else '', DIEM_BU)
        elif la_ton and d['hh_tu']:
            tt = 'Hết hàng quá %d ngày, trễ %d ngày — phạt +%d điểm' % (MIEN_HET_HANG, d['ngay_tre'], DIEM_TON)
        elif d['hh_tu']:
            tt = 'Hết hàng quá %d ngày — %d điểm' % (MIEN_HET_HANG, DIEM_1)
        elif la_ton:
            tt = 'Tồn, trễ %d ngày — phạt +%d điểm' % (d['ngay_tre'], DIEM_TON)
        else:
            tt = d['tinh_trang'] + ' — %d điểm' % DIEM_1
        return {'ngay': ngay, 'san': d['san'], 'ma_don': d['ma_don'], 'ma_van_don': d['ma_van_don'],
                'tao_luc': d['tao_luc'], 'tinh_trang': tt}
    moi_ghi = [dong(d, False) for d in tre if d['san'] not in khoa] + [dong(d, True) for d in ton if d['san'] not in khoa] \
        + [dong(d, True, True) for d in bu if d['san'] not in khoa]
    for i in range(0, len(moi_ghi), 200):
        sb('POST', 'warehouse_cutoff_orders?on_conflict=ngay,san,ma_don', moi_ghi[i:i + 200],
           prefer='resolution=merge-duplicates,return=minimal')
    han = (now - datetime.timedelta(days=GIU_CHI_TIET_NGAY)).strftime('%Y-%m-%d')
    sb('DELETE', 'warehouse_cutoff_orders?ngay=lt.%s' % han)
    print('Đã ghi %d dòng tổng hợp + %d dòng chi tiết; xoá chi tiết trước %s.' % (2 - len(khoa), len(moi_ghi), han))


if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print('⚠ sync_cutoff_daily LỖI: %s' % e)
        sys.exit(1)
