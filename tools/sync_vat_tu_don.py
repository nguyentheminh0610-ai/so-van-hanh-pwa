# -*- coding: utf-8 -*-
"""Dem don Sapo DA XUAT KHO theo so san pham moi don (1 / 2 / 3 / tu 4 SP), theo tung ngay, ghi vao So Kho
(bang warehouse_supplies_log, viec='sapo') de tab 7. Vat tu tru tui dong hang theo so dem that.

Chu shop chot 23/12/2026: thay cach cu (dem luot tich di x ty le tu nhap). 2 ngay chay 1 lan, 0 token AI.
  - Ngay cua 1 don = ngay (gio VN) phieu giao hang duoc xuat kho (fulfillment.issued_on).
  - So SP = tong so luong cac dong hang cua don. Don huy truoc khi xuat kho khong tinh.
  - Chi ghi nhung NGAY DA QUA HET (toi hom qua). Tu hom nay tro di web tu uoc theo trung binh 7 ngay.
  - Moi dong: at = 00:00 gio VN cua ngay do, loai = d1 | d2 | d3 | d4 (d4 = tu 4 SP), so_luong = so don.

Chay:  python tools/sync_vat_tu_don.py            (chi in)
       python tools/sync_vat_tu_don.py --ghi-so   (ghi 8 ngay gan nhat)
       python tools/sync_vat_tu_don.py --ghi-so --ngay 40   (ghi lui 40 ngay, dung lan dau)
"""
import datetime
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_don_chua_lay import CRED, SAN, api          # noqa: E402
from sync_cutoff_daily import sb                       # noqa: E402

VN = datetime.timezone(datetime.timedelta(hours=7))
BANG = 'warehouse_supplies_log'
GIU_NGAY = 70   # xoa dong dem cu hon tung nay ngay


def dem(cred, so_ngay):
    now = datetime.datetime.now(VN)
    hom_nay = now.replace(hour=0, minute=0, second=0, microsecond=0)
    dau = hom_nay - datetime.timedelta(days=so_ngay)
    fmt = lambda t: t.astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    # don tao truoc ngay dau 7 ngay van co the xuat kho trong khoang can dem
    tu, kq, page = dau - datetime.timedelta(days=7), {}, 1
    for i in range(so_ngay):
        kq[dau + datetime.timedelta(days=i)] = [0, 0, 0, 0]
    while True:
        rows = api(cred, '/admin/orders.json?created_on_min=%s&created_on_max=%s&limit=250&page=%d'
                   % (fmt(tu), fmt(now), page)).get('orders', [])
        if not rows:
            break
        page += 1
        for o in rows:
            if o.get('source_name') not in SAN:
                continue
            xuat = [f['issued_on'] for f in (o.get('fulfillments') or []) if f.get('issued_on')]
            if not xuat:
                continue
            t = datetime.datetime.strptime(min(xuat), '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=datetime.timezone.utc).astimezone(VN)
            ngay = t.replace(hour=0, minute=0, second=0, microsecond=0)
            if ngay not in kq:
                continue
            sp = sum(int(l.get('quantity') or 0) for l in (o.get('line_items') or []))
            kq[ngay][min(max(sp, 1), 4) - 1] += 1
    return dau, hom_nay, kq


def main():
    so_ngay = int(sys.argv[sys.argv.index('--ngay') + 1]) if '--ngay' in sys.argv else 8
    cred = json.load(open(CRED))
    dau, hom_nay, kq = dem(cred, so_ngay)
    for ngay in sorted(kq):
        d = kq[ngay]
        print('%s  1SP %4d  2SP %4d  3SP %3d  4+SP %3d  tong %4d' % (ngay.strftime('%d/%m'), d[0], d[1], d[2], d[3], sum(d)))
    if '--ghi-so' not in sys.argv:
        print('(chi in, khong ghi. Them --ghi-so de ghi vao So Kho)')
        return 0
    if sum(sum(d) for d in kq.values()) == 0:
        print('[LOI] Sapo tra 0 don da xuat kho, khong ghi de khoi xoa so cu.')
        return 1
    iso = lambda t: t.astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    moi = [{'at': iso(ngay), 'loai': 'd%d' % (i + 1), 'viec': 'sapo', 'so_luong': d[i], 'staff': 'PC'}
           for ngay, d in sorted(kq.items()) for i in range(4)]
    # ghi de dung khoang ngay vua dem, don luon dong qua cu
    sb('DELETE', BANG + '?viec=eq.sapo&at=gte.%s&at=lt.%s' % (iso(dau), iso(hom_nay)))
    sb('DELETE', BANG + '?viec=eq.sapo&at=lt.%s' % iso(hom_nay - datetime.timedelta(days=GIU_NGAY)))
    sb('POST', BANG, moi, 'return=minimal')
    print('Da ghi %d ngay (%d dong) vao So Kho.' % (len(kq), len(moi)))
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception as e:   # 1 dong log, khong in khoa
        print('[LOI] %s: %s' % (type(e).__name__, e))
        sys.exit(1)
