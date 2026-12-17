# -*- coding: utf-8 -*-
"""Xếp 3 file quảng cáo GMV Max TikTok vừa tải bằng Chrome (nằm trong Downloads) vào
Drive đúng tháng, rồi cho sổ tính lại nếu kỳ đó đã lên sổ trước khi có file.

Dùng bởi task theo lịch "tai-ads-tiktok-hang-thang" (chốt 17/12/2026).
    py tools\\nap_file_ads.py               # kỳ = tháng trước
    py tools\\nap_file_ads.py --can-tai       # hôm nay có việc không? in luôn link cần mở
    py tools\\nap_file_ads.py --tong 44211867 # so thêm với "Chi phí" trên màn hình
    py tools\\nap_file_ads.py --bao-loi "..." # không tải được: nhắc Telegram, tối đa 1 lần/ngày
    py tools\\nap_file_ads.py --ky 2026-11 --chi-kiem   # chỉ kiểm, không ghi gì
Thêm `--san shopee` vào mọi lệnh trên để làm file quảng cáo Shopee (1 file CSV), dùng bởi
task "tai-ads-shopee-hang-thang"; riêng Shopee bắt buộc có --tong khi nạp.
Task chạy đêm ngày 1-6 và 15-20: xong lượt nào là đánh dấu lượt đó, các đêm sau thoát ngay;
hỏng thì đêm sau tự thử lại (giống robot 05:30).
Mã thoát: 0 = xong / có việc, 10 = không có việc, 1 = thiếu/sai file, khác = bước lên sổ lỗi.
"""
import argparse
import calendar
import csv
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


def tong_csv_shopee(path):
    with open(path, encoding='utf-8-sig', newline='') as f:
        rows = list(csv.reader(f))
    dau = next((i for i, r in enumerate(rows) if 'Chi phí' in r and 'Doanh số' in r), None)
    if dau is None:
        raise ValueError('không thấy cột "Chi phí"')
    i, n, tong = rows[dau].index('Chi phí'), 0, 0.0
    for r in rows[dau + 1:]:
        if len(r) > i:
            n += 1
            v = r[i].replace(',', '').strip()
            tong += float(v) if v not in ('', '-') else 0
    return tong, n


def nap_shopee(a, ky, check, dl):
    """Kiểm CSV quảng cáo Shopee rồi chép lên Drive. Trả mã thoát."""
    nam, thang = map(int, ky.split('-'))
    cuoi = calendar.monthrange(nam, thang)[1]
    duoi = 'Shopee-01_%02d_%d-%02d_%02d_%d' % (thang, nam, cuoi, thang, nam)
    mau = re.compile(re.escape(duoi) + r'( \(\d+\))?\.csv$')
    ds = [os.path.join(dl, f) for f in os.listdir(dl) if mau.search(f)]
    ds = [p for p in ds if time.time() - os.path.getmtime(p) < a.gio * 3600]
    loi = []
    if not ds:
        loi.append('chưa có file CSV kỳ %s tải trong %g giờ qua' % (ky, a.gio))
    else:
        p = max(ds, key=os.path.getmtime)
        with open(p, encoding='utf-8-sig', errors='replace') as f:
            dong1 = f.readline()
        muon = ('01/%02d/%d' % (thang, nam), '%02d/%02d/%d' % (cuoi, thang, nam))
        if C.role_cua(check, p) != 'shopeeAds' or 'trả theo CPC' not in dong1:
            loi.append('không phải "Báo cáo Dịch vụ Hiển thị trả theo CPC" (%s)' % os.path.basename(p))
        elif C.ky_csv_shopee(p) != muon:
            loi.append('kỳ trong file là %s, cần %s' % (C.ky_csv_shopee(p), muon))
        else:
            try:
                tong, n = tong_csv_shopee(p)
                print('✓ Quảng cáo Shopee: %d chiến dịch, chi phí %s đ' % (n, format(int(tong), ',')))
                so = re.sub(r'\D', '', a.tong or '')
                if not so:
                    loi.append('thiếu --tong: "Chi phí" trên màn hình, ghi đủ số (vd 10056598)')
                elif abs(tong - float(so)) > max(50000, float(so) * 0.02):
                    loi.append('tổng file %d đ lệch màn hình %s đ — kiểm ô ngày rồi tải lại' % (tong, so))
            except ValueError as e:
                loi.append('không đọc được (%s)' % e)
    if loi:
        print('✗ ' + '; '.join(loi))
        print('CHƯA chép gì lên Drive. Tải lại rồi chạy lại lệnh này.')
        return 1
    if a.chi_kiem:
        print('Chỉ kiểm — file đúng.')
        return 0
    dich = C.thu_muc_san_cua_ky(ky, 'Shopee')
    os.makedirs(dich, exist_ok=True)
    shutil.copyfile(p, os.path.join(dich, re.sub(r' \(\d+\)\.csv$', '.csv', os.path.basename(p))))
    print('Đã chép vào %s' % dich)
    return 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ky', help='YYYY-MM, mặc định tháng trước')
    ap.add_argument('--gio', type=float, default=6, help='chỉ nhận file tải trong N giờ gần đây')
    ap.add_argument('--chi-kiem', action='store_true', help='chỉ kiểm file, không chép, không lên sổ')
    ap.add_argument('--can-tai', action='store_true', help='xem hôm nay có phải tải không')
    ap.add_argument('--tong', help='"Chi phí" trên trang quảng cáo của kỳ, để đối chiếu')
    ap.add_argument('--bao-loi', help='lý do không tải được → nhắc Telegram')
    ap.add_argument('--san', choices=('tiktok', 'shopee'), default='tiktok')
    a = ap.parse_args()
    sp_ads = a.san == 'shopee'
    viec, ten_san = ('ads-shopee', 'Shopee') if sp_ads else ('ads', 'TikTok')
    ky = a.ky or C.ky_thang_truoc()
    nam, thang = map(int, ky.split('-'))
    lan_ads = 2 if (a.ky or datetime.date.today().day >= 15) else 1

    if a.can_tai:
        if C.da_hoan_tat('thang', ky, lan_ads, viec):
            print('KHONG_CAN: kỳ %s lượt %d đã có đủ file quảng cáo %s.' % (ky, lan_ads, ten_san))
            return 10
        vn = datetime.timezone(datetime.timedelta(hours=7))
        ms = [int(datetime.datetime(nam, thang, d, tzinfo=vn).timestamp() * 1000)
              for d in (1, calendar.monthrange(nam, thang)[1])]
        print('CAN_TAI: kỳ %s lượt %d' % (ky, lan_ads))
        if sp_ads:
            tu = ms[0] // 1000
            den = ms[1] // 1000 + 86399
            print('https://banhang.shopee.vn/portal/marketing/pas/index?from=%d&to=%d'
                  '&type=new_cpc_homepage&group=custom&view_mode=classic' % (tu, den))
            return 0
        print('https://seller-vn.tiktok.com/ads-creation/dashboard?mpa=1&type=product'
              '&list_start_date=%d&list_end_date=%d' % tuple(ms))
        return 0
    if a.bao_loi:
        co = C._marker('thang', ky, lan_ads, viec + '-bao-' + datetime.date.today().isoformat())
        if os.path.exists(co):
            print('Hôm nay đã nhắc rồi.')
            return 0
        C.bao_telegram('📣 Chưa tải được file quảng cáo %s kỳ %s: %s. Đêm mai máy tự thử lại; '
                       'các số khác trên sổ không ảnh hưởng.' % (ten_san, ky, a.bao_loi[:200]))
        C.danh_dau_hoan_tat('thang', ky, lan_ads, viec + '-bao-' + datetime.date.today().isoformat())
        return 0
    khoang = '%s-01 - %s-%02d' % (ky, ky, calendar.monthrange(nam, thang)[1])
    dl = os.path.join(os.path.expanduser('~'), 'Downloads')
    check = C.nap_bo_nhan_dien()
    if sp_ads:
        rc = nap_shopee(a, ky, check, dl)
        return rc if (rc or a.chi_kiem) else cap_nhat_so(ky, lan_ads, viec)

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
    return cap_nhat_so(ky, lan_ads, viec)


def cap_nhat_so(ky, lan_ads, viec):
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
            C.danh_dau_hoan_tat('thang', ky, lan_ads, viec)
            return 0
    C.danh_dau_hoan_tat('thang', ky, lan_ads, viec)
    print('Kỳ %s chưa tới lượt lên sổ → robot 05:30 sẽ tự lấy file này.' % ky)
    return 0


if __name__ == '__main__':
    sys.exit(main())
