#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Số đơn CHƯA GIAO trên 2 sàn cho đầu trang Sổ Kho — chủ shop chốt 19/12/2026 ("tối ưu vận hành kho").

Chạy 15 phút/lần, 8h-20h trên PC (scripts/run-don-tren-san.ps1), chỉ ĐỌC Sapo, không tốn token.
Ghi ĐÈ 1 dòng duy nhất (id=1) bảng warehouse_live_orders. Mỗi đơn:
  xu_ly=false -> "Chưa xử lý" (chưa chuẩn bị hàng)
  xu_ly=true  -> "Đã xử lý"   (có phiếu, hãng chưa lấy)

KHÔNG trừ đơn đã tích ở đây: Sổ Kho tự so MÃ VẬN ĐƠN với "Tích đơn đi" mỗi lần hiện. Trừ theo mã chứ không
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


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    now = datetime.datetime.now(VN)
    kq, tong, _ = tim_don(json.load(open(CRED)), now, chot=now)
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
    dem = lambda x, s: sum(1 for d in don if d['xu_ly'] == x and d['san'] == s)
    print('%s: chưa xử lý Shopee %d, TikTok %d | đã xử lý Shopee %d, TikTok %d (quét %d đơn)' % (
        now.strftime('%d/%m %H:%M'), dem(False, 'shopee'), dem(False, 'tiktok'),
        dem(True, 'shopee'), dem(True, 'tiktok'), tong))
    if '--ghi-so' in sys.argv:
        sb('POST', 'warehouse_live_orders?on_conflict=id', [{'id': 1, 'quet_luc': now.isoformat(), 'don': don}],
           prefer='resolution=merge-duplicates,return=minimal')


if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print('⚠ sync_live_orders LỖI: %s' % e)
        sys.exit(1)
