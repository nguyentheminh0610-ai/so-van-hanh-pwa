#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Số đơn CHƯA GIAO trên 2 sàn cho đầu trang Sổ Kho — chủ shop chốt 19/12/2026 ("tối ưu vận hành kho").

Chạy 5 phút/lần, 8h sáng - 2h đêm (đổi 22/12/2026, trước là 15 phút, 8h-20h) trên PC (scripts/run-don-tren-san.ps1), chỉ ĐỌC Sapo, không tốn token.
Ghi ĐÈ 1 dòng duy nhất (id=1) bảng warehouse_live_orders. Mỗi đơn:
  xu_ly=false -> "Chưa xử lý" (chưa chuẩn bị hàng)
  xu_ly=true  -> "Đã xử lý"   (có phiếu, hãng chưa lấy)

Cột huy = đơn HUỶ TRƯỚC KHI GIAO (huỷ mà hãng chưa lấy), chủ shop chốt 22/12/2026: mọi đơn huỷ từ hôm qua + đơn huỷ
ĐÃ IN PHIẾU trong 30 ngày. Đơn huỷ đã tích đi mà chưa quét "Tích đơn hoàn" -> Sổ Kho cảnh báo nhặt lại kiện.
Kiện huỷ đã quét hoàn thì ghi order_status = "Huỷ trước khi giao" (chỉ điền ô trống, không sửa cột khác).

KHÔNG trừ đơn đã tích ở đây: Sổ Kho tự so MÃ QUÉT (mã vận đơn; đơn hoả tốc là mã đơn hàng) với "Tích đơn đi" mỗi lần hiện. Trừ theo mã chứ không
trừ theo con số, nên kho tích / hãng lấy / job quét trùng giờ nhau cũng không bị trừ 2 lần.
Sapo lỗi thì KHÔNG ghi gì: Sổ Kho giữ số lần trước và tự báo số cũ.

  python tools/sync_live_orders.py            chỉ in ra
  python tools/sync_live_orders.py --ghi-so   ghi Supabase
"""
import datetime
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from check_don_chua_lay import tim_don, CRED, VN  # noqa: E402
from sync_cutoff_daily import sb, ngay_nghi, han_thuc  # noqa: E402

SAN_KEY = {'TikTok': 'tiktok', 'Shopee': 'shopee'}
TT_HUY = 'Huỷ trước khi giao'   # trùng LIVE_TT_HUY trong sokho-luong-moi/index.html
GIU_NGAY = 30   # đơn huỷ đã in phiếu giữ tối đa 30 ngày (Sapo chỉ quét lùi 10 ngày, phần cũ lấy từ lần ghi trước)


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    now = datetime.datetime.now(VN)
    ds_huy, ds_lay = [], []
    kq, tong, _ = tim_don(json.load(open(CRED)), now, chot=now, huy=ds_huy, lay=ds_lay)
    if not tong:   # 10 ngày mà không có đơn nào = Sapo trả thiếu, đừng ghi đè thành 0
        raise RuntimeError('Sapo trả về 0 đơn trong 10 ngày')
    nghi = ngay_nghi(now.date() - datetime.timedelta(days=20), now.date() + datetime.timedelta(days=7))
    don = {}
    for d in kq:
        don[d['san'], d['ma']] = {
            'ma': d['ma'], 'mvd': (d['mvd'] or '').strip().upper(), 'san': SAN_KEY[d['san']],
            'tao': d['tao'].isoformat(), 'han': han_thuc(d['tao'], nghi).isoformat(),
            'xu_ly': d['tt'] != 'Chưa xử lý', 'hoa_toc': bool(d['hoa_toc'])}
    don = sorted(don.values(), key=lambda d: d['tao'])
    hom_qua = now.date() - datetime.timedelta(days=1)
    huy = {}
    for d in ds_huy:
        mvd = (d['mvd'] or '').strip().upper()
        if mvd or d['huy_luc'].date() >= hom_qua:
            huy[SAN_KEY[d['san']], d['ma']] = {'ma': d['ma'], 'mvd': mvd, 'san': SAN_KEY[d['san']],
                                               'tao': d['tao'].isoformat(), 'huy_luc': d['huy_luc'].isoformat(), 'hoa_toc': bool(d.get('hoa_toc'))}
    dem = lambda x, s: sum(1 for d in don if d['xu_ly'] == x and d['san'] == s)
    print('%s: chưa xử lý Shopee %d, TikTok %d | đã xử lý Shopee %d, TikTok %d (quét %d đơn)' % (
        now.strftime('%d/%m %H:%M'), dem(False, 'shopee'), dem(False, 'tiktok'),
        dem(True, 'shopee'), dem(True, 'tiktok'), tong))
    # Chủ shop định nghĩa lại 22/12/2026: "huỷ trước giao" = có mã vận đơn + kho ĐÃ TÍCH ĐI + khách huỷ khi hãng chưa lấy.
    # Có mã vận đơn mà chưa tích = "đơn chưa đóng". Chưa có mã vận đơn = không tính.
    # MÃ QUÉT (chủ shop chốt 22/12/2026): phiếu hoả tốc quét ra MÃ ĐƠN HÀNG, đơn thường quét ra mã vận đơn.
    mq = lambda h: (h['ma'] or '').strip().upper() if h.get('hoa_toc') else h['mvd']
    co_ma = sorted({mq(h) for h in huy.values() if h['mvd']})
    tich = set()
    for i in range(0, len(co_ma), 80):
        tich |= {r['code'].upper() for r in sb('GET', 'warehouse_outbound_checks?select=code&code=in.(%s)' % ','.join('"%s"' % c for c in co_ma[i:i + 80]))}
    nay = [h for h in huy.values() if h['mvd'] and datetime.datetime.fromisoformat(h['huy_luc']).date() == now.date()]
    print('   huỷ trước giao hôm nay %d (đã tích đi) | huỷ khi chưa đóng %d' % (
        sum(1 for h in nay if mq(h) in tich), sum(1 for h in nay if mq(h) not in tich)))
    # ĐƠN HÃNG ĐÃ LẤY trong 10 ngày (tab "Đơn tồn", 23/12/2026): {sàn: {trạng thái Sapo: [mã quét]}}. Để tách "sàn báo đã đi" với "mã lạ".
    da_di = {}
    for d in ds_lay:
        d['mvd'] = (d['mvd'] or '').strip().upper()
        if mq(d):
            da_di.setdefault(SAN_KEY[d['san']], {}).setdefault(d['tt'], []).append(mq(d))
    print('   hãng đã lấy: %s' % {s: {t: len(v) for t, v in x.items()} for s, x in da_di.items()})
    if '--ghi-so' not in sys.argv:
        return
    han_giu = now - datetime.timedelta(days=GIU_NGAY)
    for h in ((sb('GET', 'warehouse_live_orders?id=eq.1&select=huy') or [{}])[0].get('huy') or []):
        if h['mvd'] and datetime.datetime.fromisoformat(h['huy_luc']) > han_giu:
            huy.setdefault((h['san'], h['ma']), h)
    huy = sorted(huy.values(), key=lambda h: h['huy_luc'], reverse=True)
    sb('POST', 'warehouse_live_orders?on_conflict=id', [{'id': 1, 'quet_luc': now.isoformat(), 'don': don, 'huy': huy}],
       prefer='resolution=merge-duplicates,return=minimal')
    # Ghi RIÊNG và nuốt lỗi: chưa chạy 09-don-ton.sql (chưa có cột) thì các số đầu trang vẫn phải chạy bình thường.
    try:
        sb('PATCH', 'warehouse_live_orders?id=eq.1', {'da_di': da_di}, prefer='return=minimal')
    except Exception as e:
        print('   chưa ghi được da_di (đã chạy 09-don-ton.sql chưa?): %s' % str(e)[:120])
    codes = [mq(h) for h in huy if h['mvd'] and mq(h) in tich]
    for i in range(0, len(codes), 80):
        sb('PATCH', 'warehouse_return_checks?order_status=is.null&code=in.(%s)' % ','.join('"%s"' % c for c in codes[i:i + 80]),
           {'order_status': TT_HUY}, prefer='return=minimal')


if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print('⚠ sync_live_orders LỖI: %s' % e)
        sys.exit(1)
