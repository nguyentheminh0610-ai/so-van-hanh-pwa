#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Chỉ số KHO VẬN theo THÁNG -> kho-van-thang.json (gốc repo). Tab "Kho vận" của Sổ Vận Hành đọc file này.

Chủ shop yêu cầu 29/12/2026: đưa các chỉ số ở thẻ Tổng quan của Sổ Kho (đơn đi, đơn hoàn, lỗi shop, lỗi kho vận
theo nhân viên, khiếu nại, lỗi chưa tra được người) lên Sổ Vận Hành và LƯU LẠI theo từng tháng để nhìn toàn cảnh
kho vận vận hành ra sao; thêm chỉ số % lỗi sản phẩm (= số lỗi sản phẩm ÷ số đơn đi, cùng mẫu số với % lỗi kho vận).
Thẻ "Cảnh báo vật tư" không lưu: đó là tồn vật tư tại thời điểm xem, không phải số của một tháng.

CÁCH TÍNH = Y HỆT thẻ Tổng quan của Sổ Kho (sokho-luong-moi/index.html: loadDashboard + renderStaffErrorCards +
fetchPackerByCodes + fetchPackerInfoByCodes). Sửa công thức bên đó thì sửa cả ở đây, không thì 2 nơi lệch số:
  - Đơn đi / đơn hoàn: đếm lượt quét theo scan_date trong tháng, chia theo sàn.
  - Lỗi thuộc tháng TÍCH đơn, không phải tháng ghi lỗi (chốt 04/12/2026): lấy mọi lỗi ghi từ đầu tháng trở đi,
    tra mã sang ngày tích (ưu tiên dòng đơn ĐI; mã đơn hàng thì bắc cầu qua phiếu trả hàng Sapo), không tra được
    ngày tích thì tính theo ngày ghi lỗi.
  - % lỗi kho vận = lỗi kho vận ÷ số đơn ĐI (chốt 29/10/2026).
  - Lỗi theo nhân viên: đơn đóng chung mỗi người 0,5 đơn và 0,5 lỗi (chốt 22/12/2026); "[Chia lỗi: A 0,5; B 0,5]"
    trong lý do thì chia tay theo đó. Mã không tra được người đóng = "lỗi chưa tra được người".
  - Khiếu nại: kiện hoàn có vấn đề (has_problem) quét trong tháng, chia theo trạng thái gửi / kết quả.

LƯU: mỗi lần chạy tính lại tháng này + 2 tháng liền trước (lỗi có thể ghi muộn tới 2 tháng). Tháng cũ hơn đã có
trong file thì GIỮ NGUYÊN (đã chốt) để số lịch sử không đổi dù sau này dữ liệu gốc có bị dọn; tháng chưa có thì tính bù.

Chạy:  python tools/sync_kho_van_thang.py                       (tính, in bảng, ghi file)
       python tools/sync_kho_van_thang.py --push                (thêm commit + push nếu số đổi -> Vercel tự deploy)
       python tools/sync_kho_van_thang.py --chi-in              (chỉ in, không ghi)
       python tools/sync_kho_van_thang.py --tinh-lai 2026-09    (ép tính lại tháng đã chốt; nhiều tháng cách nhau dấu phẩy; tat-ca = mọi tháng)
Lịch tự chạy mỗi sáng: scripts/run-sku-perf.ps1 (task "Claude - Hieu suat SKU" 07:30). 0 token AI.
"""
import calendar
import datetime
import gzip
import json
import os
import re
import subprocess
import sys
import time
import unicodedata
import urllib.parse
import urllib.request

try:   # console Windows mặc định cp1252 -> in tiếng Việt là chết script
    sys.stdout.reconfigure(encoding='utf-8')
    sys.stderr.reconfigure(encoding='utf-8')
except Exception:
    pass

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(REPO, 'kho-van-thang.json')
VN = datetime.timezone(datetime.timedelta(hours=7))
THANG_DAU = '2026-09'     # Sổ Kho bắt đầu quét đơn từ 10/09/2026 (tháng 9 chỉ có 21 ngày số liệu)
TINH_LAI = 2              # số tháng liền trước được tính lại cùng tháng hiện tại
CHUNK = 60                # số mã mỗi lần gọi code=in.(...) - giống ERRSTAFF_CHUNK của Sổ Kho
T_DI, T_HOAN, T_LOI = 'warehouse_outbound_checks', 'warehouse_return_checks', 'warehouse_error_log'
T_PHIEU_TRA, T_CAI_DAT = 'platform_returns_feed', 'warehouse_payroll_config'
PAY27_TU = '2027-01'      # từ tháng này ngưỡng màu lấy ở Cài đặt lương (loiB / loiC), trước đó 0,5% / 1%


def _khoa():
    """URL + khoá anon công khai lấy từ init.js, để khi đổi khoá chỉ sửa một chỗ."""
    src = open(os.path.join(REPO, 'init.js'), encoding='utf-8').read()
    return (re.search(r"SUPABASE_URL = '([^']+)'", src).group(1),
            re.search(r"SUPABASE_ANON_KEY = '([^']+)'", src).group(1))


SB_URL, SB_KEY = _khoa()


def sb_get(path):
    h = {'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY, 'Accept-Encoding': 'gzip'}
    loi = None
    for lan in range(3):
        try:
            req = urllib.request.Request(SB_URL + '/rest/v1/' + path, headers=h)
            with urllib.request.urlopen(req, timeout=60) as r:
                raw = r.read()
                if r.headers.get('Content-Encoding') == 'gzip':
                    raw = gzip.decompress(raw)
                return json.loads(raw.decode('utf-8') or '[]') or []
        except Exception as e:   # mạng chập chờn: thử lại, hết 3 lần thì báo lỗi chứ không ghi số thiếu
            loi = e
            time.sleep(2 * (lan + 1))
    raise loi


def sb_all(path):
    out, off = [], 0
    while True:
        rows = sb_get(path + '&order=id.asc&limit=1000&offset=%d' % off)
        out += rows
        if len(rows) < 1000:
            return out
        off += 1000


# ---------- các hàm nhỏ chép từ Sổ Kho ----------
def giong_ma_van_don(s):   # looksLikeTrackingCode: tên bị máy quét bắn mã vận đơn vào
    v = str(s or '').strip()
    if re.match(r'(SPX|VTP|GHN|GHTK|JT|J&T|VNP)', re.sub(r'\s+', '', v), re.I):
        return True
    if re.fullmatch(r'[0-9]{8,}', v):
        return True
    return len(v) >= 12 and re.fullmatch(r'[A-Za-z0-9]+', v) is not None


# Một người từng được nhập bằng nhiều cách viết: tháng 9-10/2026 chủ shop quét với tên "minh" và "Minh Nguyễn Thế"
# (2 tên này cũng là danh sách quản lý PAY_MANAGERS của Sổ Kho). Gộp về một tên để bảng theo tháng không tách đôi.
BI_DANH = {'minh nguyễn thế': 'Minh'}


def ten_that(v):           # realName + gộp cách viết
    v = str(v or '').strip()
    if not v or giong_ma_van_don(v):
        return ''
    v = BI_DANH.get(unicodedata.normalize('NFC', v).lower(), v)
    return v[:1].upper() + v[1:] if v == v.lower() else v


def khoa_ma(code):         # errKey
    return str('' if code is None else code).strip().lower()


def chia_loi(reason):      # errShares: "[Chia lỗi: Giáp 0,5; Vinh 0,5]"
    m = re.search(r'\[Chia lỗi:([^\]]+)\]', unicodedata.normalize('NFC', str(reason or '')), re.I)
    if not m:
        return None
    out = []
    for t in m.group(1).split(';'):
        x = re.fullmatch(r'\s*(.+?)\s+(\d+(?:[.,]\d+)?)\s*', t)
        if x:
            out.append((x.group(1), float(x.group(2).replace(',', '.'))))
    return out or None


def _ma_duy_nhat(codes):
    uniq, seen = [], set()
    for c in codes:
        v = str('' if c is None else c).strip()
        if v and v.lower() not in seen:
            seen.add(v.lower())
            uniq.append(v)
    return uniq


def _in(cot, ds):
    return '?%s=in.(%s)' % (cot, ','.join(urllib.parse.quote(x, safe='') for x in ds))


def _cac_khuc(ds):
    return [ds[i:i + CHUNK] for i in range(0, len(ds), CHUNK)]


def _cau_qua_sapo(ma_thieu):
    """Mã ĐƠN HÀNG (sổ lỗi hay ghi kiểu này) -> các mã vận đơn của đơn đó, lấy ở phiếu trả hàng Sapo."""
    via = {}
    for khuc in _cac_khuc(ma_thieu):
        for r in sb_get(T_PHIEU_TRA + _in('order_name', khuc) + '&select=order_name,outbound_tracking,return_tracking'):
            ok = str(r.get('order_name') or '').strip().lower()
            if not ok:
                continue
            for t in str(r.get('outbound_tracking') or '').split('+') + [r.get('return_tracking')]:
                tk = str(t or '').strip().lower()
                if tk and tk not in via:
                    via[tk] = ok
    return via


def ngay_tich(codes):
    """fetchPackerByCodes(codes, dateOut): mã lỗi (chữ thường) -> ngày tích đơn đó."""
    uniq, ngay, co_nguoi = _ma_duy_nhat(codes), {}, set()

    def nap(rows, la_don_di, khoa_cua):
        for r in rows:
            k, d = khoa_cua(r), r.get('scan_date')
            s = str(r.get('staff') or '').strip()
            if k and s and not giong_ma_van_don(s):
                co_nguoi.add(k)
            if not k or not d:
                continue
            if la_don_di:
                if k not in ngay or ngay[k].get('ret') or d < ngay[k]['d']:
                    ngay[k] = {'d': d}
            elif k not in ngay:
                ngay[k] = {'d': d, 'ret': 1}

    def tra(ds, khoa_cua):
        for khuc in _cac_khuc(ds):
            f = _in('code', khuc) + '&select=code,staff,scan_date'
            nap(sb_get(T_DI + f), True, khoa_cua)
            nap(sb_get(T_HOAN + f), False, khoa_cua)

    tra(uniq, lambda r: str(r.get('code') or '').strip().lower())
    thieu = [c for c in uniq if c.lower() not in co_nguoi]
    if thieu:
        via = _cau_qua_sapo(thieu)
        if via:
            tra(list(via), lambda r: via.get(str(r.get('code') or '').strip().lower()))
    return ngay


def nguoi_dong(codes):
    """fetchPackerInfoByCodes: mã lỗi (chữ thường) -> (người đóng chính, người đóng cùng), chỉ tra dòng đơn ĐI."""
    uniq, kq = _ma_duy_nhat(codes), {}

    def tra(ds, khoa_cua):
        for khuc in _cac_khuc(ds):
            for r in sb_get(T_DI + _in('code', khuc) + '&select=code,staff,co_staff,scan_date'):
                k, s = khoa_cua(r), str(r.get('staff') or '').strip()
                if k and s and not giong_ma_van_don(s) and k not in kq:
                    kq[k] = (s, str(r['co_staff']).strip() if r.get('co_staff') else None)

    tra(uniq, lambda r: str(r.get('code') or '').strip().lower())
    thieu = [c for c in uniq if c.lower() not in kq]
    if thieu:
        via = _cau_qua_sapo(thieu)
        if via:
            tra(list(via), lambda r: via.get(str(r.get('code') or '').strip().lower()))
    return kq


def nguong_loi(ym, cai_dat):
    """[mốc tốt, mốc cảnh báo] tính bằng % cho màu tỷ lệ lỗi kho vận - giống errRateCls của Sổ Kho."""
    if ym < PAY27_TU:
        return [0.5, 1.0]
    best = None
    for r in cai_dat or []:
        if r['tu_thang'] <= ym and (best is None or (r['tu_thang'], r['id']) > (best['tu_thang'], best['id'])):
            best = r
    cfg = (best or {}).get('cfg') or {}

    def so(k, goc):
        v = cfg.get(k)
        return v if isinstance(v, (int, float)) and not isinstance(v, bool) else goc
    return [so('loiB', 0.3), so('loiC', 0.5)]


def tinh_thang(ym, hom_nay, cai_dat):
    y, m = int(ym[:4]), int(ym[5:7])
    dau = '%s-01' % ym
    cuoi = '%s-%02d' % (ym, calendar.monthrange(y, m)[1])
    don_di = sb_all('%s?select=platform,staff,co_staff,scan_date&scan_date=gte.%s&scan_date=lte.%s' % (T_DI, dau, cuoi))
    hoan = sb_all('%s?select=platform,scan_date,has_problem,complaint_status,complaint_result&scan_date=gte.%s&scan_date=lte.%s'
                  % (T_HOAN, dau, cuoi))
    loi_tho = sb_all('%s?select=code,error_type,detail_reason,reason,created_at&created_at=gte.%sT00:00:00' % (T_LOI, dau))

    # lỗi thuộc tháng tích đơn
    ngay = ngay_tich([e.get('code') for e in loi_tho])
    loi = []
    for e in loi_tho:
        sd = ngay.get(khoa_ma(e.get('code')))
        d = (sd or {}).get('d') or str(e.get('created_at') or '')[:10]
        if dau <= d <= cuoi:
            loi.append(e)

    def theo_san(rows):
        t = sum(1 for r in rows if r.get('platform') == 'tiktok')
        s = sum(1 for r in rows if r.get('platform') == 'shopee')
        return {'tong': len(rows), 'tiktok': t, 'shopee': s, 'khac': len(rows) - t - s}

    kho_van = [e for e in loi if e.get('error_type') == 'kho_van']
    n_sp = sum(1 for e in loi if e.get('error_type') == 'san_pham')
    n_kq = sum(1 for e in loi if e.get('error_type') == 'khach_quan')

    # đơn quy đổi từng người: đơn riêng 1, đơn đóng chung mỗi người 0,5
    quet, thu_tu = {}, []

    def dem(ten, cot):
        if not ten:
            return
        k = ten.lower()
        if k not in quet:
            quet[k] = {'ten': ten, 'rieng': 0, 'chung': 0}
        quet[k][cot] += 1
    for r in don_di:
        a, b = ten_that(r.get('staff')), ten_that(r.get('co_staff'))
        dem(a, 'chung' if b else 'rieng')
        dem(b, 'chung')

    nguoi, theo_nguoi, khong_tra_duoc = nguoi_dong([e.get('code') for e in kho_van]), {}, 0
    for e in kho_van:
        f, chia = nguoi.get(khoa_ma(e.get('code'))), chia_loi(e.get('reason'))
        if not f and not chia:
            khong_tra_duoc += 1
            continue
        if not chia:
            cung = ten_that(f[1])
            chia = [(f[0], 0.5), (cung, 0.5)] if cung else [(f[0], 1)]
        for ten, w in chia:
            ten = ten_that(ten)
            if not ten:
                continue
            k = ten.lower()
            if k not in theo_nguoi:
                theo_nguoi[k] = {'ten': ten, 'loi': 0, 'thieu': 0, 'nham': 0, 'khac': 0}
                thu_tu.append(k)
            s = theo_nguoi[k]
            s['loi'] += w
            s['thieu' if e.get('detail_reason') == 'giao_thieu' else 'nham' if e.get('detail_reason') == 'giao_nham' else 'khac'] += w
    for k in quet:   # người có quét đơn mà không lỗi nào vẫn hiện (0% là tin tốt)
        if k not in theo_nguoi:
            theo_nguoi[k] = {'ten': quet[k]['ten'], 'loi': 0, 'thieu': 0, 'nham': 0, 'khac': 0}
            thu_tu.append(k)
    thu_tu.sort(key=lambda k: -theo_nguoi[k]['loi'])   # sort ổn định, giống Array.sort của trình duyệt

    def gon(x):
        return int(x) if float(x).is_integer() else round(x, 4)
    nhan_vien = []
    for k in thu_tu:
        s, q = theo_nguoi[k], quet.get(k, {'rieng': 0, 'chung': 0})
        nhan_vien.append({'ten': s['ten'], 'rieng': q['rieng'], 'chung': q['chung'], 'don': gon(q['rieng'] + q['chung'] / 2),
                          'loi': gon(s['loi']), 'thieu': gon(s['thieu']), 'nham': gon(s['nham']), 'khac': gon(s['khac'])})

    kn = {'tong': 0, 'chuaGui': 0, 'thanhCong': 0, 'thatBai': 0, 'dangCho': 0}
    for r in hoan:
        if r.get('has_problem') is not True:
            continue
        kn['tong'] += 1
        if r.get('complaint_status') != 'submitted':
            kn['chuaGui'] += 1
        elif r.get('complaint_result') == 'thanh_cong':
            kn['thanhCong'] += 1
        elif r.get('complaint_result') == 'that_bai':
            kn['thatBai'] += 1
        else:
            kn['dangCho'] += 1

    ngay_quet = [r['scan_date'] for r in don_di + hoan if r.get('scan_date')]
    return {
        'thang': ym,
        'dangChay': ym == hom_nay[:7],
        'ngayDau': min(ngay_quet) if ngay_quet else None,     # ngày có lượt quét đầu / cuối trong tháng
        'ngayCuoi': max(ngay_quet) if ngay_quet else None,
        'donDi': theo_san(don_di),
        'donHoan': theo_san(hoan),
        'loi': {'khoVan': len(kho_van), 'sanPham': n_sp, 'khachQuan': n_kq, 'chuaTraDuocNguoi': khong_tra_duoc},
        'nguongLoi': nguong_loi(ym, cai_dat),
        'nhanVien': nhan_vien,
        'khieuNai': kn,
    }


def cac_thang(tu, den):
    y, m, out = int(tu[:4]), int(tu[5:7]), []
    while '%04d-%02d' % (y, m) <= den:
        out.append('%04d-%02d' % (y, m))
        y, m = (y + 1, 1) if m == 12 else (y, m + 1)
    return out


def pct(tu, mau):
    return '—' if not mau else ('%.2f%%' % (100.0 * tu / mau)).replace('.', ',')


def day_len_git(nhan):
    """Commit RIÊNG kho-van-thang.json rồi push. Có pathspec nên không cuốn theo file khác đang sửa dở trong thư mục.
    Chạy cả khi lượt này số không đổi: lượt trước ghi file rồi mà commit/push hỏng thì lượt này đẩy nốt."""
    g = ['git', '-C', REPO]
    ban = subprocess.run(g + ['status', '--porcelain', '--', 'kho-van-thang.json'], capture_output=True, text=True)
    if ban.returncode == 0 and not ban.stdout.strip():
        print('Git: file không đổi so với bản đã lưu - không cần push.')
        return 0
    subprocess.run(g + ['add', 'kho-van-thang.json'], check=True)
    subprocess.run(g + ['commit', '--quiet', '-m', 'Dong bo chi so kho van theo thang %s (tu dong)' % nhan,
                        '--', 'kho-van-thang.json'], check=True)
    if subprocess.run(g + ['push', '--quiet', 'origin', 'main']).returncode != 0:
        # GitHub có bản mới hơn (máy kia vừa đẩy kiến thức...). Không tự pull ở đây: task "Claude - Dong bo kien thuc"
        # 15 phút/lần đã lo pull --rebase + push, commit vừa tạo sẽ đi theo lượt đó.
        print('[CANH BAO] Đã commit nhưng push chưa được - task "Dong bo kien thuc" (15 phút/lần) sẽ tự đẩy lên.')
        return 0
    print('Đã push - Vercel sẽ tự deploy.')
    return 0


def main():
    args = sys.argv[1:]
    now = datetime.datetime.now(VN)
    hom_nay, thang_nay = now.strftime('%Y-%m-%d'), now.strftime('%Y-%m')
    ep = set()
    if '--tinh-lai' in args:
        v = args[args.index('--tinh-lai') + 1]
        ep = set(cac_thang(THANG_DAU, thang_nay)) if v == 'tat-ca' else set(x.strip() for x in v.split(','))

    try:
        cu = json.load(open(OUT, encoding='utf-8'))
    except Exception:
        cu = {}
    cu_theo_thang = {t['thang']: t for t in cu.get('months', [])}

    ds = cac_thang(THANG_DAU, thang_nay)
    moi_nhat = set(ds[-(TINH_LAI + 1):])
    cai_dat = sb_get(T_CAI_DAT + '?select=id,tu_thang,cfg&order=id.asc') if thang_nay >= PAY27_TU else []
    months = []
    for ym in ds:
        co = cu_theo_thang.get(ym)
        if co and ym not in moi_nhat and ym not in ep:
            months.append(co)      # tháng đã chốt: giữ nguyên
            continue
        t = tinh_thang(ym, hom_nay, cai_dat)
        if co and co['donDi']['tong'] > 0 and t['donDi']['tong'] == 0:
            print('[CANH BAO] %s: tính lại ra 0 đơn đi trong khi bản đã lưu có %d -> giữ bản đã lưu.' % (ym, co['donDi']['tong']))
            months.append(co)
            continue
        months.append(t)

    print('Tháng     Đơn đi  Đơn hoàn  Lỗi KV  %KV     Lỗi SP  %SP     Chưa tra  Khiếu nại')
    for t in months:
        d = t['donDi']['tong']
        print('%s  %7d  %8d  %6d  %-6s  %6d  %-6s  %8d  %9d%s' % (
            t['thang'], d, t['donHoan']['tong'], t['loi']['khoVan'], pct(t['loi']['khoVan'], d), t['loi']['sanPham'],
            pct(t['loi']['sanPham'], d), t['loi']['chuaTraDuocNguoi'], t['khieuNai']['tong'], '  (đang chạy)' if t['dangChay'] else ''))
        print('          ' + ' · '.join('%s %s (%s lỗi / %s đơn)' % (n['ten'], pct(n['loi'], n['don']), n['loi'], n['don']) for n in t['nhanVien']))

    if '--chi-in' in args:
        print('(chỉ in, không ghi file)')
        return 0
    if months == cu.get('months'):
        print('Số không đổi - giữ nguyên file.')
    else:
        out = {'generatedAt': now.strftime('%Y-%m-%d %H:%M'), 'nguon': 'Sổ Kho (Supabase) - tools/sync_kho_van_thang.py', 'months': months}
        with open(OUT, 'w', encoding='utf-8', newline='\n') as fh:
            json.dump(out, fh, ensure_ascii=False, indent=1)
            fh.write('\n')
        print('OK -> kho-van-thang.json (%d tháng)' % len(months))
    return day_len_git(now.strftime('%Y-%m-%d %H:%M')) if '--push' in args else 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception as e:   # 1 dòng log, không in khoá
        print('[LOI] %s: %s' % (type(e).__name__, e))
        sys.exit(1)
