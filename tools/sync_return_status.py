#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tra TRẠNG THÁI THẬT của từng kiện kho đã quét "Tích đơn hoàn" rồi ghi vào Sổ Kho — chủ shop chốt 23/12/2026.

Vì sao có: lúc quét tích hoàn bạn kho chỉ chọn "Hoàn trả" / "Huỷ, bom hàng", không biết kiện đó trên sàn thật ra là gì,
và có lúc quét nhầm đơn đang chờ đi hoặc đơn không thuộc diện hoàn / huỷ / trả. Chủ shop chọn cách: ban ngày cứ quét như cũ
(không tra lúc quét để khỏi tốn dung lượng Supabase), 20:00 mỗi tối PC chạy 1 lượt tra hết mã quét trong ngày.

Cách tra, theo thứ tự (dừng ở nguồn đầu tiên có):
  1. platform_returns_feed (phiếu trả hàng Sapo, ~60 ngày), khớp mã hoàn hoặc mã chiều đi:
       delivery_failed -> "Giao không thành công"; return_and_refund -> "Khách trả hàng";
       refund / no_return_required -> "⚠ Hoàn tiền, khách không phải trả hàng".
  2. Hỏi thẳng Sapo /admin/orders.json?query=<mã> (mã vận đơn chiều đi, hoặc mã đơn hàng với đơn hoả tốc). Không giới hạn 10 ngày.
       đơn huỷ + kho đã tích đi -> "Huỷ trước khi giao" (đúng chữ LIVE_TT_HUY trên web, đừng đổi);
       đơn huỷ + kho chưa tích đi -> "⚠ Huỷ khi chưa rời kho";
       đơn huỷ sau khi hãng đã lấy -> "Huỷ khi đang giao";
       chưa huỷ, hãng chưa lấy -> "⚠ Đang chờ đi" (kho chưa tích đi) / "⚠ Đã tích đi, chờ hãng lấy";
       đang giao -> "⚠ Đang giao, sàn chưa báo hoàn"; đã giao -> "Khách trả hàng" nếu Sapo có yêu cầu trả, không thì "⚠ Đã giao thành công";
       Sapo báo đang hoàn / đã hoàn -> "Giao không thành công".
  3. Đơn gửi bù (warehouse_notices category=gui_don_bu) -> "Đơn gửi bù quay về".
  4. Không thấy ở đâu -> "⚠ Không tìm thấy đơn" (hoặc "⚠ Không thấy trên Sapo, kho có tích đi" nếu mã từng được tích đi).
Nhãn bắt đầu bằng "⚠" = bất thường, cần người xem lại. Web tô màu cảnh báo theo ký tự này.

Ghi vào cột order_status của warehouse_return_checks. KHÔNG đụng return_type (bạn kho chọn, dùng tính công).
Mỗi lượt tra: kiện quét HÔM NAY + kiện 7 ngày gần đây còn trống hoặc đang "⚠" (vì sàn báo hoàn chậm, hôm sau tra lại sẽ hết ⚠).
Không tìm thấy mà ô đang có nhãn rồi thì giữ nhãn cũ.

Chạy: python tools/sync_return_status.py            (xem thử, không ghi)
      python tools/sync_return_status.py --ghi-so   (ghi)        --ngay 2026-12-20 (tra lại 1 ngày cụ thể)
Lịch: 20:00 hằng ngày, chạy ngay sau tools/sync_cutoff_daily.py (cùng task Windows).
"""
import collections
import datetime
import json
import sys
import time
import urllib.parse

sys.path.insert(0, __file__.rsplit('tools', 1)[0] + 'tools')
import check_don_chua_lay as C          # noqa: E402  (api Sapo + CRED)
from sync_cutoff_daily import sb, VN    # noqa: E402

TT_HUY = 'Huỷ trước khi giao'   # trùng LIVE_TT_HUY (index.html) và TT_HUY (sync_live_orders.py)
CB = '⚠ '
LUI = 7


def tat_ca(path):
    out, off = [], 0
    while True:
        p = sb('GET', path + '&limit=1000&offset=%d' % off) or []
        out += p
        off += 1000
        if len(p) < 1000:
            return out


def tu_feed(fs):
    f = sorted(fs, key=lambda x: x.get('created_on') or '')[-1]
    t, s = f.get('return_type'), f.get('shipment_status')
    if s == 'no_return_required' or t == 'refund':
        return CB + 'Hoàn tiền, khách không phải trả hàng'
    return 'Giao không thành công' if t == 'delivery_failed' else 'Khách trả hàng'


def tu_sapo(o, code, da_tich):
    fs = o.get('fulfillments') or []
    f = ([x for x in fs if (x.get('tracking_number') or '').strip().upper() == code] or fs or [{}])[-1]
    lay, ship = bool(f.get('issued_on')), f.get('shipment_status')
    if o.get('cancelled_on'):
        if lay:
            return 'Huỷ khi đang giao'
        return TT_HUY if da_tich else CB + 'Huỷ khi chưa rời kho'
    if ship in ('returning', 'returned'):
        return 'Giao không thành công'
    if ship == 'delivered':
        return 'Khách trả hàng' if o.get('return_status') else CB + 'Đã giao thành công'
    if lay or ship == 'delivering':
        return CB + 'Đang giao, sàn chưa báo hoàn'
    return CB + ('Đã tích đi, chờ hãng lấy' if da_tich else 'Đang chờ đi')


def main():
    try:
        sys.stdout.reconfigure(encoding='utf-8')
    except Exception:
        pass
    ghi = '--ghi-so' in sys.argv
    now = datetime.datetime.now(VN)
    ngay = sys.argv[sys.argv.index('--ngay') + 1] if '--ngay' in sys.argv else now.strftime('%Y-%m-%d')
    tu = (datetime.date.fromisoformat(ngay) - datetime.timedelta(days=LUI)).isoformat()
    rows = tat_ca('warehouse_return_checks?scan_date=gte.%s&scan_date=lte.%s&select=id,code,scan_date,order_status&order=id.asc' % (tu, ngay))
    rows = [r for r in rows if r['scan_date'] == ngay or not r.get('order_status') or r['order_status'].startswith(CB.strip())]
    if not rows:
        print('%s: không có kiện tích hoàn nào cần tra.' % ngay)
        return
    codes = sorted({r['code'].strip().upper() for r in rows})
    idx = collections.defaultdict(list)
    for f in tat_ca('platform_returns_feed?select=return_type,shipment_status,return_tracking,outbound_tracking,created_on&order=id.asc'):
        for k in ('return_tracking', 'outbound_tracking'):
            v = (f.get(k) or '').strip().upper()
            if v:
                idx[v].append(f)
    can = [c for c in codes if c not in idx]
    tich, bu = set(), set()
    for i in range(0, len(can), 80):
        lo = urllib.parse.quote(','.join('"%s"' % c for c in can[i:i + 80]))
        tich |= {r['code'].strip().upper() for r in sb('GET', 'warehouse_outbound_checks?code=in.(%s)&select=code' % lo) or []}
        bu |= {r['order_code'].strip().upper() for r in
               sb('GET', 'warehouse_notices?category=eq.gui_don_bu&order_code=in.(%s)&select=order_code' % lo) or []}
    cred = json.load(open(C.CRED))
    kq = {}
    for c in codes:
        if c in idx:
            kq[c] = tu_feed(idx[c])
            continue
        ds = C.api(cred, '/admin/orders.json?query=%s&limit=5' % urllib.parse.quote(c)).get('orders', [])
        time.sleep(0.3)
        ds = [o for o in ds if str(o.get('name') or '').upper() == c or
              any((f.get('tracking_number') or '').strip().upper() == c for f in o.get('fulfillments') or [])]
        if ds:
            kq[c] = tu_sapo(ds[0], c, c in tich)
        elif c in bu:
            kq[c] = 'Đơn gửi bù quay về'
        else:
            kq[c] = CB + ('Không thấy trên Sapo, kho có tích đi' if c in tich else 'Không tìm thấy đơn')
    dem, doi = collections.Counter(), collections.defaultdict(list)
    for r in rows:
        moi = kq[r['code'].strip().upper()]
        if (moi.endswith('Không tìm thấy đơn') or moi.endswith('kho có tích đi')) and r.get('order_status') and not r['order_status'].startswith(CB.strip()):
            moi = r['order_status']
        if r['scan_date'] == ngay:
            dem[moi] += 1
        if moi != r.get('order_status'):
            doi[moi].append(r['id'])
    print('%s %s: %d kiện tích hoàn hôm nay (tra %d mã, hỏi Sapo %d mã)' % (ngay, now.strftime('%H:%M'), sum(dem.values()), len(codes), len(can)))
    for k, v in sorted(dem.items(), key=lambda x: (x[0].startswith(CB.strip()), -x[1])):
        print('   %-42s %d' % (k, v))
    for r in rows:
        moi = kq[r['code'].strip().upper()]
        if moi.startswith(CB.strip()):
            print('   cần xem: %s | quét %s | %s' % (r['code'], r['scan_date'], moi))
    n = sum(len(v) for v in doi.values())
    if not ghi:
        print('(chạy thử, sẽ đổi %d dòng — thêm --ghi-so để ghi vào Sổ Kho)' % n)
        return
    for moi, ids in doi.items():
        for i in range(0, len(ids), 100):
            sb('PATCH', 'warehouse_return_checks?id=in.(%s)' % ','.join(str(x) for x in ids[i:i + 100]),
               {'order_status': moi}, prefer='return=minimal')
    print('   đã ghi %d dòng.' % n)


if __name__ == '__main__':
    main()
