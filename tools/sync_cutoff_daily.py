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
    · đơn bạn kho đã ghi "Hết hàng" (dòng mới nhất trong warehouse_unpacked_log): không tính điểm nào,
      vẫn nằm trong mẫu. Quản lý sửa/xoá dòng đó ở Sổ Kho (Danh sách → Đã in nhưng chưa đóng được) khi
      kho thật ra còn hàng -> từ tối đó đơn bị tính lại.
  tu_so vì vậy là ĐIỂM, có thể lớn hơn số đơn trễ. Chi tiết từng đơn + lý do ghi ở warehouse_cutoff_orders.tinh_trang.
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
from check_don_chua_lay import api, gio_vn, la_hoa_toc, CRED, SAN, VN, GIO_CHOT  # noqa: E402

SUPABASE_URL = "https://dyvublxyrldmmnsrfvpz.supabase.co"
# khoá anon công khai (cùng khoá app Sổ Kho và sync_returns_feed.py đang dùng)
SUPABASE_KEY = ("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR5dnVibHh5cmxkbW1uc3JmdnB6Iiwicm9s"
                "ZSI6ImFub24iLCJpYXQiOjE3ODg1MzU4MzMsImV4cCI6MjEwNDExMTgzM30.jM3hD0hNMZ5osaZHDDe5PSm9rQ1Jr6IdWFF0VjT1edI")
GIU_CHI_TIET_NGAY = 40
LUI_PHAT = 30   # đơn tồn tới 30 ngày vẫn bị phạt mỗi tối (cảnh báo đơn trễ chỉ lùi LUI_NGAY = 10 ngày)
DIEM_TON = 10   # mỗi tối đơn tồn từ ngày trước vẫn chưa đi: +10 điểm trễ (chốt 04/12/2026)
SAN_KEY = {'tiktokshop': 'tiktok', 'shopee': 'shopee'}


def sb(method, path, body=None, prefer=None):
    h = {'apikey': SUPABASE_KEY, 'Authorization': 'Bearer ' + SUPABASE_KEY, 'Content-Type': 'application/json'}
    if prefer:
        h['Prefer'] = prefer
    req = urllib.request.Request(SUPABASE_URL + '/rest/v1/' + path, method=method, headers=h,
                                 data=json.dumps(body).encode('utf-8') if body is not None else None)
    with urllib.request.urlopen(req, timeout=30) as r:
        raw = r.read().decode('utf-8')
        return json.loads(raw) if raw else None


KHOA_QL = '[Quản lý'   # ghi chú quản lý đặt khi sửa "Hết hàng" -> mã đó KHÔNG bao giờ được miễn nữa


def het_hang(codes):
    """Mã vận đơn nào bạn kho đã ghi "Hết hàng" ở mục "Đơn đã in nhưng chưa đóng được" (warehouse_unpacked_log).
    Lấy dòng MỚI NHẤT của từng mã: quản lý sửa lý do / xoá dòng (kho thật ra còn hàng) thì đơn bị tính lại.
    Mã đã có trong Tích đơn đi thì KHÔNG coi là hết hàng nữa (đã đóng mà hãng chưa lấy = lỗi kho).
    `codes` gồm cả mã vận đơn lẫn MÃ ĐƠN sàn (đơn chưa in phiếu không có mã vận đơn, bạn kho gõ mã đơn).
    Mã có dòng quản lý đã sửa (ghi chú bắt đầu "[Quản lý") thì bị khoá: quét lại "Hết hàng" cũng không miễn."""
    khoa = set()
    moi = {}
    codes = [c for c in codes if c]
    for i in range(0, len(codes), 80):
        lo = ','.join('"%s"' % c for c in codes[i:i + 80])
        for r in sb('GET', 'warehouse_unpacked_log?code=in.(%s)&select=code,reason,note,created_at&order=created_at.asc'
                    % urllib.parse.quote(lo)) or []:
            c = r['code'].strip().upper()
            moi[c] = r.get('reason')
            if (r.get('note') or '').startswith(KHOA_QL):
                khoa.add(c)
        # đã tích đơn đi = đã đóng được -> "hết hàng" không còn đúng, kiện nằm sót là lỗi kho (tính điểm)
        for r in sb('GET', 'warehouse_outbound_checks?code=in.(%s)&select=code' % urllib.parse.quote(lo)) or []:
            moi.pop(r['code'].strip().upper(), None)
    return {c for c, ly_do in moi.items() if ly_do == 'het_hang' and c not in khoa}


def dem(cred, now):
    """Trả (mau, tre, ton, bo, tong):
    mau = số đơn đến hạn HÔM NAY theo sàn (đã bỏ hoả tốc);
    tre = đơn đến hạn hôm nay mà hãng chưa lấy; ton = đơn đến hạn từ các ngày TRƯỚC vẫn chưa lấy (phạt +10);
    mỗi đơn có khoá 'het_hang' (True = bạn kho báo hết hàng -> không tính điểm); bo = số đơn hoả tốc bỏ ra."""
    chot = now.replace(hour=GIO_CHOT, minute=0, second=0, microsecond=0)
    tu = chot - datetime.timedelta(days=1)
    tu_xa = chot - datetime.timedelta(days=LUI_PHAT)
    fmt = lambda t: t.astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    don, page = [], 1
    while True:
        # Bỏ &fields=... (18/11/2026: Sapo trả 400 "Can't convert value to List" với tham số này)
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
        hom_nay = t >= tu
        if la_hoa_toc(o):
            bo += 1 if hom_nay else 0
            continue
        san = SAN_KEY[o['source_name']]
        if hom_nay:
            mau[san] += 1
        phieu = [f for f in (o.get('fulfillments') or []) if f.get('status') != 'cancelled']
        if not phieu:
            tt = 'Chưa xử lý'
        elif any(not f.get('issued_on') for f in phieu):
            tt = 'Đã xử lý, chờ lấy'
        else:
            continue
        mvd = next((f.get('tracking_number') for f in phieu if f.get('tracking_number')), None)
        han = t.date() if t.hour < GIO_CHOT else t.date() + datetime.timedelta(days=1)
        (tre if hom_nay else ton).append({
            'san': san, 'ma_don': o.get('source_identifier') or str(o['id']), 'tao_luc': t.isoformat(),
            'tinh_trang': tt, 'ma_van_don': mvd, 'ngay_tre': (now.date() - han).days})
    ma = lambda d: [x for x in ((d['ma_van_don'] or '').strip().upper(), (d['ma_don'] or '').strip().upper()) if x]
    hh = het_hang(sorted({c for d in tre + ton for c in ma(d)}))
    for d in tre + ton:
        d['het_hang'] = any(c in hh for c in ma(d))
    return mau, tre, ton, bo, len(don)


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
            print('Không ghi sổ trước 16:00.')
            sys.exit(0)
    cred = json.load(open(CRED))
    mau, tre, ton, bo, tong = dem(cred, now)
    S = ('tiktok', 'shopee')
    moi = {s: sum(1 for d in tre if d['san'] == s and not d['het_hang']) for s in S}
    phat = {s: sum(1 for d in ton if d['san'] == s and not d['het_hang']) for s in S}
    hh = {s: sum(1 for d in tre + ton if d['san'] == s and d['het_hang']) for s in S}
    tu = {s: moi[s] + DIEM_TON * phat[s] for s in S}
    for s in S:
        print('%s %s: mẫu %d, điểm trễ %d = %d đơn trễ hôm nay + %d đơn tồn x%d (%.1f%%); không tính %d đơn báo hết hàng'
              % (ngay, s, mau[s], tu[s], moi[s], phat[s], DIEM_TON, 100.0 * tu[s] / mau[s] if mau[s] else 0, hh[s]))
    for d in ton:
        print('  tồn: %s | %s | %s | trễ %d ngày%s' % (d['ma_van_don'] or '(chưa có MVĐ)', d['san'], d['ma_don'],
                                                    d['ngay_tre'], ' | HẾT HÀNG, không tính' if d['het_hang'] else ''))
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
        ghi_chu = 'job 20:00 từ Sapo · %d đơn trễ hôm nay + %d đơn tồn x%d · không tính %d đơn báo hết hàng' % (
            moi[s], phat[s], DIEM_TON, hh[s])
        sb('POST', 'warehouse_cutoff_daily?on_conflict=ngay,san',
           [{'ngay': ngay, 'san': s, 'mau_so': mau[s], 'tu_so': tu[s], 'ma_don_tre': [], 'trang_thai': 'ok',
             'ghi_chu': ghi_chu}], prefer='resolution=merge-duplicates,return=minimal')
        sb('DELETE', 'warehouse_cutoff_orders?ngay=eq.%s&san=eq.%s' % (ngay, s))

    def dong(d, la_ton):
        if d['het_hang']:
            tt = 'Báo hết hàng — không tính'
        elif la_ton:
            tt = 'Tồn, trễ %d ngày — phạt +%d điểm' % (d['ngay_tre'], DIEM_TON)
        else:
            tt = d['tinh_trang'] + ' — 1 điểm'
        return {'ngay': ngay, 'san': d['san'], 'ma_don': d['ma_don'], 'ma_van_don': d['ma_van_don'],
                'tao_luc': d['tao_luc'], 'tinh_trang': tt}
    moi_ghi = [dong(d, False) for d in tre if d['san'] not in khoa] + [dong(d, True) for d in ton if d['san'] not in khoa]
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
