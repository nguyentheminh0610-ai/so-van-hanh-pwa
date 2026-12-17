# -*- coding: utf-8 -*-
"""Xếp 3 file quảng cáo GMV Max TikTok vừa tải bằng Chrome (nằm trong Downloads) vào
Drive đúng tháng, rồi cho sổ tính lại nếu kỳ đó đã lên sổ trước khi có file.

Dùng bởi task theo lịch "tai-ads-tiktok-hang-thang" (chốt 17/12/2026).
    py tools\\nap_file_ads.py               # kỳ = tháng trước
    py tools\\nap_file_ads.py --can-tai       # hôm nay có việc không? in luôn link cần mở
    py tools\\nap_file_ads.py --tong 44211867 # so thêm với "Chi phí" trên màn hình
    py tools\\nap_file_ads.py --bao-loi "..." # không tải được: nhắc Telegram, tối đa 1 lần/ngày
    py tools\\nap_file_ads.py --ky 2026-11 --chi-kiem   # chỉ kiểm, không ghi gì
Task chạy đêm ngày 1-6 và 15-20: xong lượt nào là đánh dấu lượt đó, các đêm sau thoát ngay;
hỏng thì đêm sau tự thử lại (giống robot 05:30).
Mã thoát: 0 = xong / có việc, 10 = không có việc, 1 = thiếu/sai file, khác = bước lên sổ lỗi.
"""
import argparse
import calendar
import datetime
import os
import re
import shutil
import subprocess
import sys
import time

import openpyxl

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import chay_tai_file as C  # noqa: E402

LOAI = {
    'tiktokAdsProduct': 'Product campaign data',
    'tiktokAdsLive': 'Live campaign data',
    'tiktokAdsCreative': 'Creative data',
}


def tong_chi_phi(path):
    ws = openpyxl.load_workbook(path, data_only=True).active
    rows = list(ws.iter_rows(values_only=True))
    if not rows or 'Chi phí' not in rows[0]:
        raise ValueError('không thấy cột "Chi phí"')
    i, tong = rows[0].index('Chi phí'), 0.0
    for r in rows[1:]:
        try:
            tong += float(str(r[i]).replace(',', ''))
        except (TypeError, ValueError):
            pass
    return tong, len(rows) - 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ky', help='YYYY-MM, mặc định tháng trước')
    ap.add_argument('--gio', type=float, default=6, help='chỉ nhận file tải trong N giờ gần đây')
    ap.add_argument('--chi-kiem', action='store_true', help='chỉ kiểm file, không chép, không lên sổ')
    ap.add_argument('--can-tai', action='store_true', help='xem hôm nay có phải tải không')
    ap.add_argument('--tong', help='"Chi phí" trên trang quảng cáo của kỳ, để đối chiếu')
    ap.add_argument('--bao-loi', help='lý do không tải được → nhắc Telegram')
    a = ap.parse_args()
    ky = a.ky or C.ky_thang_truoc()
    nam, thang = map(int, ky.split('-'))
    lan_ads = 2 if (a.ky or datetime.date.today().day >= 15) else 1

    if a.can_tai:
        if C.da_hoan_tat('thang', ky, lan_ads, 'ads'):
            print('KHONG_CAN: kỳ %s lượt %d đã có đủ file quảng cáo.' % (ky, lan_ads))
            return 10
        vn = datetime.timezone(datetime.timedelta(hours=7))
        ms = [int(datetime.datetime(nam, thang, d, tzinfo=vn).timestamp() * 1000)
              for d in (1, calendar.monthrange(nam, thang)[1])]
        print('CAN_TAI: kỳ %s lượt %d' % (ky, lan_ads))
        print('https://seller-vn.tiktok.com/ads-creation/dashboard?mpa=1&type=product'
              '&list_start_date=%d&list_end_date=%d' % tuple(ms))
        return 0
    if a.bao_loi:
        co = C._marker('thang', ky, lan_ads, 'ads-bao-' + datetime.date.today().isoformat())
        if os.path.exists(co):
            print('Hôm nay đã nhắc rồi.')
            return 0
        C.bao_telegram('📣 Chưa tải được file quảng cáo TikTok kỳ %s: %s. Đêm mai máy tự thử lại; '
                       'các số khác trên sổ không ảnh hưởng.' % (ky, a.bao_loi[:200]))
        C.danh_dau_hoan_tat('thang', ky, lan_ads, 'ads-bao-' + datetime.date.today().isoformat())
        return 0
    khoang = '%s-01 - %s-%02d' % (ky, ky, calendar.monthrange(nam, thang)[1])
    dl = os.path.join(os.path.expanduser('~'), 'Downloads')
    check = C.nap_bo_nhan_dien()

    chon, loi, tien = {}, [], {}
    for role, ten in LOAI.items():
        mau = re.compile(re.escape('%s %s' % (ten, khoang)) + r'( \(\d+\))?\.xlsx$')
        ds = [os.path.join(dl, f) for f in os.listdir(dl) if mau.match(f)]
        ds = [p for p in ds if time.time() - os.path.getmtime(p) < a.gio * 3600]
        if not ds:
            loi.append('%s: chưa có file kỳ %s tải trong %g giờ qua' % (ten, ky, a.gio))
            continue
        p = max(ds, key=os.path.getmtime)
        if C.role_cua(check, p) != role:
            loi.append('%s: nội dung file không đúng loại (%s)' % (ten, os.path.basename(p)))
            continue
        try:
            tong, dong = tong_chi_phi(p)
        except Exception as e:
            loi.append('%s: không đọc được (%s)' % (ten, e))
            continue
        print('✓ %-22s %5d dòng, chi phí %s đ' % (ten, dong, format(int(tong), ',')))
        chon[role], tien[role] = p, tong
    if not loi:
        sp, live, cr = (tien[r] for r in ('tiktokAdsProduct', 'tiktokAdsLive', 'tiktokAdsCreative'))
        # Creative thiếu tới ~20% là bình thường (T1, T10/2026); hụt quá nửa là file xuất dở
        if sp > 100000 and (cr < sp * 0.5 or cr > sp * 1.05):
            loi.append('Creative data (%d đ) không khớp Product campaign data (%d đ) — xuất lại' % (cr, sp))
        if a.tong:
            man_hinh = float(re.sub(r'\D', '', a.tong) or 0)
            if abs(sp + live - man_hinh) > max(50000, man_hinh * 0.02):
                loi.append('Tổng file %d đ lệch màn hình %d đ — sai kỳ, kiểm ô ngày rồi xuất lại'
                           % (sp + live, man_hinh))
    if loi:
        print('\n'.join('✗ ' + x for x in loi))
        print('CHƯA chép gì lên Drive. Tải lại file thiếu rồi chạy lại lệnh này.')
        return 1
    if a.chi_kiem:
        print('Chỉ kiểm — đủ 3 file.')
        return 0

    dich = C.thu_muc_san_cua_ky(ky, 'TikTok Shop')
    os.makedirs(dich, exist_ok=True)
    for role, p in chon.items():
        ten = '%s %s' % (LOAI[role], khoang)
        shutil.copyfile(p, os.path.join(dich, ten.replace(' ', '-') + '.xlsx'))
    print('Đã chép 3 file vào %s' % dich)

    # Kỳ đã lên sổ trước khi có file ads (PC tắt, chạy bù trễ) → tính lại từ bộ trên Drive,
    # không mở sàn. Chưa lên sổ thì thôi: robot 05:30 tự lấy 3 file này.
    for lan in (2, 1):
        if C.da_hoan_tat('thang', ky, lan, 'tai') and (
                C.da_hoan_tat('thang', ky, lan) or C.da_hoan_tat('thang', ky, lan, 'sotam')):
            if C.chon_lan_thang(ky) not in (None, lan):
                break      # lượt mới hơn còn chờ chạy, để robot làm
            print('Kỳ %s lần %s đã lên sổ → tính lại kèm file ads.' % (ky, lan))
            m = C._marker('thang', ky, lan, 'sotam')
            if not C.da_hoan_tat('thang', ky, lan) and os.path.exists(m):
                os.remove(m)
            rc = subprocess.run([sys.executable, os.path.join(C.REPO, 'tools', 'chay_tai_file.py'),
                                 '--lich', 'thang', '--lan', str(lan)]).returncode
            if rc not in (0, 3):
                return rc      # KHÔNG đánh dấu → đêm sau làm lại, kẻo sổ thiếu ads mà không ai hay
            C.danh_dau_hoan_tat('thang', ky, lan_ads, 'ads')
            return 0
    C.danh_dau_hoan_tat('thang', ky, lan_ads, 'ads')
    print('Kỳ %s chưa tới lượt lên sổ → robot 05:30 sẽ tự lấy 3 file này.' % ky)
    return 0


if __name__ == '__main__':
    sys.exit(main())
