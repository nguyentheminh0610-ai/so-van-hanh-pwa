# -*- coding: utf-8 -*-
"""Số quảng cáo THEO TUẦN (thứ 2 → chủ nhật) cho tab Quảng cáo của Sổ Vận Hành.

Chủ shop chốt 29/12/2026. Lưu riêng ở kho file (monthly-files/ads-tuan/ads-tuan.json), KHÔNG đụng
monthly_reports nên không ảnh hưởng số lãi lỗ tháng. Số trong JSON là số CHƯA VAT, web tự cộng.
Dùng bởi task "tai-ads-hang-tuan". Không nhắn Telegram (chủ shop chốt).
    py tools\\nap_ads_tuan.py --san tiktok --can-tai        # tuần trước đã có chưa? in link cần mở
    py tools\\nap_ads_tuan.py --san tiktok --tong 12345678  # đọc 3 file trong Downloads, kiểm, lưu
    py tools\\nap_ads_tuan.py --san shopee --tong 2345678   # đọc 1 file CSV
Thêm `--tuan 2026-12-14` (thứ 2 của tuần) để làm tuần khác, `--chi-kiem` để chỉ kiểm.
Mã thoát: 0 = xong / có việc, 10 = không có việc, 1 = thiếu hoặc sai file.
"""
import argparse
import csv
import datetime
import json
import os
import re
import sys
import time
import unicodedata
import urllib.error
import urllib.request

import openpyxl

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUONG = 'monthly-files/ads-tuan/ads-tuan.json'
VN = datetime.timezone(datetime.timedelta(hours=7))


def nfc(s):
    return unicodedata.normalize('NFC', str('' if s is None else s)).strip()


def so(v):
    try:
        return float(str(v).replace(',', ''))
    except (TypeError, ValueError):
        return 0.0


# ---------- kho số tuần ----------
def goi(duong, data=None, them=None):
    src = open(os.path.join(REPO, 'init.js'), encoding='utf-8').read()
    url = re.search(r"SUPABASE_URL = '([^']+)'", src).group(1)
    anon = re.search(r"SUPABASE_ANON_KEY = '([^']+)'", src).group(1)
    h = {'apikey': anon, 'Authorization': 'Bearer ' + anon}
    h.update(them or {})
    rq = urllib.request.Request(url + '/storage/v1/object/' + duong, data=data, headers=h)
    return urllib.request.urlopen(rq, timeout=60).read()


def doc_kho():
    try:
        # đường có quyền, KHÔNG dùng 'public/': bản public qua CDN trễ vài giây, đọc bản cũ rồi
        # ghi đè là mất phần vừa lưu (gặp thật 29/12/2026)
        return json.loads(goi('%s?t=%d' % (DUONG, time.time_ns())).decode('utf-8'))
    except urllib.error.HTTPError as e:
        # chỉ coi là "chưa có" khi kho nói rõ không tìm thấy; lỗi khác mà ghi đè là mất hết tuần cũ
        noi_dung = e.read().decode('utf-8', 'replace').lower()
        if e.code in (400, 404) and 'not' in noi_dung and 'found' in noi_dung:
            return {'v': 1, 'tuan': {}}
        raise


def ghi_kho(tuan, san, phan):
    kho = doc_kho()
    phan['capNhat'] = datetime.datetime.now(VN).isoformat(timespec='seconds')
    kho['tuan'].setdefault(tuan, {})[san] = phan
    goi(DUONG, json.dumps(kho, ensure_ascii=False).encode('utf-8'),
        {'Content-Type': 'application/json', 'x-upsert': 'true', 'cache-control': 'max-age=0'})
    for _ in range(6):
        if doc_kho() == kho:
            return
        time.sleep(5)
    raise RuntimeError('ghi xong đọc lại không khớp')


# ---------- đọc file ----------
def dong_xlsx(path):
    rows = list(openpyxl.load_workbook(path, data_only=True).active.iter_rows(values_only=True))
    dau = [nfc(h) for h in rows[0]]
    return dau, [dict(zip(dau, r)) for r in rows[1:]]


def can_cot(dau, cot, ten):
    thieu = [c for c in cot if c not in dau]
    if thieu:
        raise ValueError('%s thiếu cột %s' % (ten, ', '.join(thieu)))


def doc_chien_dich(path, ten, co_hh):
    dau, ds = dong_xlsx(path)
    cot = {'qc': 'Chi phí ròng', 'dt': 'Doanh thu gộp', 'don': 'Số lượng đơn hàng SKU'}
    if co_hh:
        cot['hh'] = 'Chi phí (liên kết)'
    can_cot(dau, ['Chi phí'] + list(cot.values()), ten)
    kq = {k: sum(so(r[c]) for r in ds) for k, c in cot.items()}
    return kq, sum(so(r['Chi phí']) for r in ds)


def doc_creative(path):
    """Cùng cách tính với chiTietQc trong parseTiktokAdsCreative() (calc.js) — sửa 1 nơi thì sửa cả 2."""
    dau, ds = dong_xlsx(path)
    can_cot(dau, ['Chi phí', 'Doanh thu gộp', 'Số lượng đơn hàng SKU', 'Chi phí (liên kết)', 'Loại ủy quyền',
                  'Loại nội dung sáng tạo', 'Tài khoản TikTok', 'ID bài đăng', 'Thời gian đăng',
                  'Mẫu quảng cáo'], 'Creative data')
    koc, video, tong = {}, [], 0.0
    for r in ds:
        qc, dt, don, hh = (so(r[c]) for c in ('Chi phí', 'Doanh thu gộp', 'Số lượng đơn hàng SKU', 'Chi phí (liên kết)'))
        tong += qc
        if re.search(r'thẻ\s*sản\s*phẩm', nfc(r['Loại nội dung sáng tạo']), re.I):
            continue
        uq, tk = nfc(r['Loại ủy quyền']), nfc(r['Tài khoản TikTok']) or '(không tên)'
        la_koc = bool(re.search(r'affiliate|liên\s*kết|nhà\s*sáng\s*tạo', uq, re.I))
        if la_koc:
            e = koc.setdefault(tk, {'ten': tk, 'soVideo': 0, 'qc': 0, 'dt': 0, 'don': 0, 'hh': 0})
            e['soVideo'] += qc > 0
            for k, v in (('qc', qc), ('dt', dt), ('don', don), ('hh', hh)):
                e[k] += v
        video.append({'id': nfc(r['ID bài đăng']), 'tk': tk, 'ten': nfc(r['Mẫu quảng cáo'])[:90],
                      'ngay': nfc(r['Thời gian đăng'])[:10], 'qc': qc, 'dt': dt, 'don': don, 'hh': hh,
                      'shop': not la_koc and bool(re.search(r'tài\s*khoản\s*chính\s*thức|cửa\s*hàng|shop', uq, re.I))})
    kd = [e for e in video if e['qc'] > 0 and not e['don']]
    ct = {
        'v': 1, 'soKoc': sum(e['qc'] > 0 for e in koc.values()),
        'tongKoc': {k: sum(e[k] for e in koc.values()) for k in ('qc', 'dt', 'don', 'hh')},
        'tongVideo': sum(e['qc'] for e in video),
        'khongDon': {'so': len(kd), 'qc': sum(e['qc'] for e in kd)},
        'koc': sorted((e for e in koc.values() if e['don'] >= 5 or e['qc'] >= 50000),
                      key=lambda e: -(e['qc'] + e['hh']))[:60],
        'video': sorted((e for e in video if e['qc'] > 0), key=lambda e: -e['qc'])[:20],
    }
    return ct, tong


def doc_shopee(path, tu, den):
    with open(path, encoding='utf-8-sig', newline='') as f:
        rows = [[nfc(c) for c in r] for r in csv.reader(f)]
    ky = next((r[1] for r in rows if len(r) > 1 and r[0] == 'Khoảng thời gian'), '')
    muon = '%s - %s' % (tu.strftime('%d/%m/%Y'), den.strftime('%d/%m/%Y'))
    if ky != muon:
        raise ValueError('kỳ trong file là "%s", cần "%s"' % (ky, muon))
    i = next((i for i, r in enumerate(rows) if 'Chi phí' in r and 'Doanh số' in r), None)
    if i is None:
        raise ValueError('không thấy cột "Chi phí"')
    can_cot(rows[i], ['Lượt chuyển đổi'], 'File Shopee')
    ds = [dict(zip(rows[i], r)) for r in rows[i + 1:] if len(r) == len(rows[i])]
    return {'qc': sum(so(r['Chi phí']) for r in ds), 'dt': sum(so(r['Doanh số']) for r in ds),
            'don': sum(so(r['Lượt chuyển đổi']) for r in ds)}


def moi_nhat(dl, mau, gio):
    ds = [os.path.join(dl, f) for f in os.listdir(dl) if re.search(mau + r'( \(\d+\))?\.(xlsx|csv)$', f)]
    ds = [p for p in ds if time.time() - os.path.getmtime(p) < gio * 3600]
    return max(ds, key=os.path.getmtime) if ds else None


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    ap = argparse.ArgumentParser()
    ap.add_argument('--san', choices=('tiktok', 'shopee'), required=True)
    ap.add_argument('--tuan', help='thứ 2 của tuần, YYYY-MM-DD; mặc định tuần vừa xong')
    ap.add_argument('--tong', help='"Chi phí" trên màn hình của đúng tuần đó, đủ từng chữ số')
    ap.add_argument('--gio', type=float, default=6)
    ap.add_argument('--can-tai', action='store_true')
    ap.add_argument('--chi-kiem', action='store_true')
    a = ap.parse_args()
    nay = datetime.datetime.now(VN).date()
    tu = datetime.date.fromisoformat(a.tuan) if a.tuan else nay - datetime.timedelta(days=nay.weekday() + 7)
    den = tu + datetime.timedelta(days=6)
    if tu.weekday() or den >= nay:
        print('✗ --tuan phải là thứ 2 của một tuần đã qua hết.')
        return 1
    tuan, san = tu.isoformat(), 'tt' if a.san == 'tiktok' else 'sp'

    if a.can_tai:
        if not a.tuan and doc_kho()['tuan'].get(tuan, {}).get(san):
            print('KHONG_CAN: tuần %s đã có số %s.' % (tuan, a.san))
            return 10
        t0, t1 = (int(datetime.datetime(d.year, d.month, d.day, tzinfo=VN).timestamp()) for d in (tu, den))
        print('CAN_TAI: tuần %s đến %s' % (tu.strftime('%d/%m/%Y'), den.strftime('%d/%m/%Y')))
        print('https://seller-vn.tiktok.com/ads-creation/dashboard?mpa=1&type=product&list_start_date=%d&list_end_date=%d'
              % (t0 * 1000, t1 * 1000) if san == 'tt' else
              'https://banhang.shopee.vn/portal/marketing/pas/index?from=%d&to=%d&type=new_cpc_homepage&group=custom'
              '&view_mode=classic' % (t0, t1 + 86399))
        return 0

    man_hinh = re.sub(r'\D', '', a.tong or '')
    if not man_hinh:
        print('✗ thiếu --tong: "Chi phí" trên màn hình, ghi đủ số.')
        return 1
    dl = os.path.join(os.path.expanduser('~'), 'Downloads')
    try:
        if san == 'tt':
            p = {}
            for k, ten in (('video', 'Product campaign data'), ('live', 'Live campaign data'), ('cr', 'Creative data')):
                p[k] = moi_nhat(dl, '^' + re.escape('%s %s - %s' % (ten, tu, den)), a.gio)
                if not p[k]:
                    raise ValueError('%s: chưa có file tuần này trong Downloads' % ten)
            video, gop_v = doc_chien_dich(p['video'], 'Product campaign data', True)
            live, gop_l = doc_chien_dich(p['live'], 'Live campaign data', False)
            ct, gop_c = doc_creative(p['cr'])
            tong = gop_v + gop_l
            if gop_v > 100000 and not gop_v * 0.5 <= gop_c <= gop_v * 1.05:
                raise ValueError('Creative data (%d đ) không khớp Product (%d đ) — xuất lại' % (gop_c, gop_v))
            phan = {'video': video, 'live': live, 'ct': ct}
            print('Video %d đ, %d đơn · LIVE %d đ, %d đơn · %d KOC' % (video['qc'], video['don'], live['qc'], live['don'], ct['soKoc']))
        else:
            f = moi_nhat(dl, re.escape('Shopee-%s-%s' % (tu.strftime('%d_%m_%Y'), den.strftime('%d_%m_%Y'))), a.gio)
            if not f:
                raise ValueError('chưa có file CSV tuần này trong Downloads')
            phan = doc_shopee(f, tu, den)
            tong = phan['qc']
            print('Shopee %d đ, %d đơn' % (phan['qc'], phan['don']))
        if abs(tong - float(man_hinh)) > max(20000, float(man_hinh) * 0.02):
            raise ValueError('tổng file %d đ lệch màn hình %s đ — kiểm ô ngày rồi tải lại' % (tong, man_hinh))
    except ValueError as e:
        print('✗ %s\nCHƯA lưu gì.' % e)
        return 1
    if a.chi_kiem:
        print('Chỉ kiểm — file đúng.')
        return 0
    ghi_kho(tuan, san, phan)
    print('Đã lưu số %s tuần %s lên sổ.' % (a.san, tuan))
    return 0


if __name__ == '__main__':
    sys.exit(main())
