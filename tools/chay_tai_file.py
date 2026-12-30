#!/usr/bin/env python3
# -*- coding: utf-8 -*-
r"""
ORCHESTRATOR — nối cả chuỗi tải file cho Sổ Vận Hành, chạy 0 token trên PC trực.
Task Scheduler chỉ cần gọi script này. Chốt 31/10/2026 — xem
.claude/shared/reference_tai_file_tu_dong.md.

  --lich thang : tải bộ file THÁNG trước → xếp Drive (Tháng M-YYYY) → upload + tính
                 + tự Lưu lịch sử lên Sổ Vận Hành. CHẠY 2 LẦN/KỲ (chốt 18/11/2026):
                   lần 1 = từ ngày 1 (có số tháng trước ngay, chưa chốt),
                   lần 2 = từ ngày 15 (tải lại, cập nhật các đơn đã hoàn thành,
                   GHI ĐÈ cùng nhãn kỳ). Task chạy hằng ngày, marker chống trùng.
  --lich tuan  : tải bộ file TUẦN trước → xếp Drive (Theo tuần/Tuần Www-YYYY).
                 (Tuần KHÔNG đẩy lên Sổ Vận Hành — chỉ lưu trữ Drive.)

Kỳ tự tính từ hôm nay: thang = tháng TRƯỚC; tuan = tuần ISO TRƯỚC.
Ổ Drive đồng bộ: biến môi trường SVH_DRIVE_ROOT (mặc định "G:\My Drive").

Dùng (Task Scheduler gọi):
  py tools\chay_tai_file.py --lich thang
  py tools\chay_tai_file.py --lich tuan
"""
import argparse
import datetime
import glob
import importlib.util
import os
import shutil
import subprocess
import sys
import tempfile
import zipfile

# Task Scheduler không có console → Python mặc định cp1252 sẽ chết khi in tiếng Việt.
try:
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')
except Exception:
    pass
os.environ.setdefault('PYTHONUTF8', '1')   # các script con kế thừa

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PY = sys.executable
DRIVE_ROOT = os.environ.get('SVH_DRIVE_ROOT', r'G:\My Drive')


def ky_thang_truoc():
    today = datetime.date.today()
    dau_thang = today.replace(day=1)
    het_thang_truoc = dau_thang - datetime.timedelta(days=1)
    return '%d-%02d' % (het_thang_truoc.year, het_thang_truoc.month)


def ky_tuan_truoc():
    today = datetime.date.today()
    thu2 = today - datetime.timedelta(days=today.weekday())
    cn_truoc = thu2 - datetime.timedelta(days=1)
    iso = cn_truoc.isocalendar()
    return '%d-W%02d' % (iso[0], iso[1])


# Marker "đã hoàn tất" theo (kỳ, lần) — task chạy HẰNG NGÀY nhưng mỗi lần chỉ làm
# đúng 1 lượt; lỗi thì hôm sau tự thử lại. Để ngoài repo, không commit.
STATE_DIR = os.path.join(os.path.expanduser('~'), '.svh-tai-file-state')


def _marker(lich, ky, lan=None, viec=''):
    ten = '%s-%s%s%s.done' % (lich, ky, ('-l%d' % lan) if lan else '',
                              ('-' + viec) if viec else '')
    return os.path.join(STATE_DIR, ten)


def da_hoan_tat(lich, ky, lan=None, viec=''):
    return os.path.exists(_marker(lich, ky, lan, viec))


def danh_dau_hoan_tat(lich, ky, lan=None, viec=''):
    os.makedirs(STATE_DIR, exist_ok=True)
    with open(_marker(lich, ky, lan, viec), 'w') as f:
        f.write(datetime.datetime.now().isoformat())


def chon_lan_thang(ky):
    """Hôm nay thuộc lần nào của kỳ `ky` (tháng trước)? Trả 1, 2 hoặc None (không có
    việc). Từ ngày 15 trở đi chỉ còn lần 2 (nếu lần 1 lỡ thì bỏ, lần 2 đã tải đủ)."""
    today = datetime.date.today()
    if today.day >= 15:
        return None if da_hoan_tat('thang', ky, 2) else 2
    return None if da_hoan_tat('thang', ky, 1) else 1


def kiem_phien(t):
    """Chrome riêng còn đăng nhập 3 trang (TikTok Seller, Shopee, TikTok Affiliate)?
    tai_file_san.py tự gửi Telegram. rc: 0 = tốt, 1 = mất đăng nhập thật,
    2 = KHÔNG MỞ ĐƯỢC Chrome (profile đang bị cửa sổ khác chiếm — chốt 12/12/2026,
    xem ChromeKhongMoDuoc trong tai_file_san.py). Phân biệt để khỏi bắt chủ shop đi
    đăng nhập lại trong khi bệnh thật là cửa sổ Chrome còn mở."""
    return chay([PY, os.path.join(t, 'tai_file_san.py'), '--kiem-phien'])


def chay(cmd, them_env=None):
    print('\n$ ' + ' '.join(cmd))
    env = None
    if them_env:
        env = dict(os.environ)
        env.update(them_env)
    return subprocess.run(cmd, env=env).returncode


# ── Dùng lại bộ nhận diện file theo NỘI DUNG của thang-moi ────────────────────
def nap_bo_nhan_dien():
    spec = importlib.util.spec_from_file_location(
        'check_month_files',
        os.path.join(REPO, '.claude', 'skills', 'thang-moi', 'scripts',
                     'check_month_files.py'))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def _xls(thu_muc):
    return [f for f in sorted(os.listdir(thu_muc))
            if f.lower().endswith(('.xlsx', '.xls')) and not f.startswith('~$')]


def ky_csv_shopee(path):
    """(từ, đến) dạng dd/mm/yyyy ghi trong CSV quảng cáo Shopee; không thấy → None."""
    import re
    with open(path, encoding='utf-8-sig', errors='replace') as f:
        m = re.search(r'Khoảng thời gian,"?(\d\d/\d\d/\d{4}) - (\d\d/\d\d/\d{4})', f.read(2000))
    return m.groups() if m else None


def qc_sai_ky(role, path, ky):
    """File QC TikTok không có ngày bên trong, chỉ TÊN file mang kỳ. Bỏ nhầm file tháng khác vào
    thư mục Drive là sổ cộng nhầm tiền mà không ai biết (thêm 17/12/2026) → True = sai kỳ."""
    import re
    if role == 'shopeeAds':        # CSV Shopee ghi kỳ ngay trong file
        k = ky_csv_shopee(path)
        if k is None or k[0][3:] != '%s/%s' % (ky[5:], ky[:4]) or k[0][3:] != k[1][3:]:
            print('  ⚠ Bỏ qua %s: file quảng cáo không phải của kỳ %s' % (os.path.basename(path), ky))
            return True
        return False
    if role not in ROLE_QC_TIKTOK:
        return False
    ngay = re.findall(r'(20\d\d)-(\d\d)-\d\d', os.path.basename(path))
    sai = any('%s-%s' % n != ky for n in ngay[:2])
    if sai:
        print('  ⚠ Bỏ qua %s: file quảng cáo không phải của kỳ %s' % (os.path.basename(path), ky))
    return sai


def role_cua(check, path):
    try:
        return check.classify(path)[0]
    except Exception:
        return None


def co_role(check, thu_muc, role):
    return any(role_cua(check, os.path.join(thu_muc, f)) == role
               for f in _xls(thu_muc))


def thu_muc_san_cua_ky(ky, san):
    """<Drive>/Dashboard Vận Hành - Data/Tháng M-YYYY/<TikTok Shop|Shopee>"""
    nam, thang = ky.split('-')
    return os.path.join(DRIVE_ROOT, 'Dashboard Vận Hành - Data',
                        'Tháng %d-%s' % (int(thang), nam), san)


def lay_income_shopee(check, thu_muc_sp, downloads):
    """File Income Shopee do chủ shop tự tải (Shopee đòi mật khẩu ở mục Tài Chính)
    và bỏ vào thư mục Shopee của tháng trên Drive. Shopee xuất ra **.zip** (chốt
    30/11/2026 — trước đây tưởng là .xlsx nên glob không thấy, cả chuỗi đứng chờ),
    nên nhận cả .zip: giải nén lấy file excel bên trong.
    Trả True nếu bộ file trong `downloads` đã có file Income."""
    if co_role(check, downloads, 'income'):
        return True
    if not os.path.isdir(thu_muc_sp):
        return False
    # file excel trần — lấy bản mới nhất
    for p in sorted(glob.glob(os.path.join(thu_muc_sp, '*.xls*')),
                    key=os.path.getmtime, reverse=True):
        if role_cua(check, p) == 'income':
            shutil.copy2(p, downloads)
            print('Lấy Income Shopee từ Drive: %s' % os.path.basename(p))
            return True
    # bản .zip Shopee xuất ra
    for z in sorted(glob.glob(os.path.join(thu_muc_sp, '*.zip')),
                    key=os.path.getmtime, reverse=True):
        try:
            with zipfile.ZipFile(z) as zf:
                ten = [n for n in zf.namelist()
                       if n.lower().endswith(('.xlsx', '.xls'))
                       and not os.path.basename(n).startswith(('~$', '.'))]
                for n in ten:
                    dich = os.path.join(downloads, os.path.basename(n))
                    with zf.open(n) as src, open(dich, 'wb') as out:
                        shutil.copyfileobj(src, out)
                    if role_cua(check, dich) == 'income':
                        print('Giải nén Income Shopee từ Drive: %s → %s'
                              % (os.path.basename(z), os.path.basename(n)))
                        return True
                    os.remove(dich)
        except Exception as e:
            print('  (không đọc được %s: %s)' % (os.path.basename(z), e))
    return False


def nhan_ky(ky):
    """'2026-10' -> '01/10/2026 – 31/10/2026' (y hệt up_so_van_hanh.py)."""
    import calendar
    nam, thang = map(int, ky.split('-'))
    cuoi = calendar.monthrange(nam, thang)[1]
    return '01/%02d/%d – %02d/%02d/%d' % (thang, nam, cuoi, thang, nam)


def so_da_co_ky(ky):
    """Sổ đã có bản ghi cho kỳ này chưa? None = không hỏi được server.
    Dùng để việc CHẠY BÙ không bao giờ ghi đè số đã có (số cũ có thể do chủ shop
    tự chốt tay, không được tự đè)."""
    import json
    import re
    import urllib.parse
    import urllib.request
    try:
        src = open(os.path.join(REPO, 'init.js'), encoding='utf-8').read()
        url = re.search(r"SUPABASE_URL = '([^']+)'", src).group(1)
        key = re.search(r"SUPABASE_ANON_KEY = '([^']+)'", src).group(1)
        q = '%s/rest/v1/monthly_reports?select=label&label=eq.%s' % (
            url, urllib.parse.quote(nhan_ky(ky)))
        req = urllib.request.Request(q, headers={'apikey': key,
                                                 'Authorization': 'Bearer ' + key})
        return bool(json.load(urllib.request.urlopen(req, timeout=30)))
    except Exception as e:
        print('  (không hỏi được Supabase: %s)' % e)
        return None


def roles_bat_buoc(lich):
    import json
    with open(os.path.join(REPO, 'tools', 'registry_tai_file.json'),
              encoding='utf-8') as f:
        reg = json.load(f)
    return {e['role'] for e in reg['files']
            if e['lich'] == lich and e.get('bat_buoc') and e.get('role')}


def du_file_bat_buoc(check, downloads, lich='thang'):
    co = {role_cua(check, os.path.join(downloads, f)) for f in _xls(downloads)}
    thieu = roles_bat_buoc(lich) - co
    return (not thieu), sorted(thieu)


def ky_truoc_do(ky, lui):
    nam, thang = map(int, ky.split('-'))
    thang -= lui
    while thang <= 0:
        thang += 12
        nam -= 1
    return '%d-%02d' % (nam, thang)


def gom_bo_file_tu_drive(check, ky, downloads):
    """Lấy lại bộ file tháng ĐÃ xếp trên Drive thay vì mở sàn tải lại (chốt
    30/11/2026: chủ shop chỉ muốn tải ngày 1 và 15). Drive giữ cả file của các
    lượt tải trước nên mỗi vai trò chỉ lấy file MỚI NHẤT — check_month_files coi
    2 file cùng vai trò là lỗi TRÙNG. Trả số file đã gom."""
    moi_nhat = {}      # role -> (mtime, path)
    for san in ('TikTok Shop', 'Shopee'):
        d = thu_muc_san_cua_ky(ky, san)
        if not os.path.isdir(d):
            continue
        for f in _xls(d):
            p = os.path.join(d, f)
            role = role_cua(check, p)
            if not role or qc_sai_ky(role, p, ky):
                continue
            mt = os.path.getmtime(p)
            if role not in moi_nhat or mt > moi_nhat[role][0]:
                moi_nhat[role] = (mt, p)
    for role, (_, p) in sorted(moi_nhat.items()):
        shutil.copy2(p, downloads)
        print('  ✓ %-22s %s' % (role, os.path.basename(p)))
    return len(moi_nhat)


def bao_telegram(msg):
    token = os.environ.get('TELEGRAM_BOT_TOKEN', '')
    chat = os.environ.get('TELEGRAM_CHAT_ID', '')
    print('[TELEGRAM] ' + msg)
    if not (token and chat):
        return
    try:
        import urllib.parse
        import urllib.request
        data = urllib.parse.urlencode({'chat_id': chat, 'text': msg}).encode()
        urllib.request.urlopen('https://api.telegram.org/bot%s/sendMessage' % token,
                               data=data, timeout=20)
    except Exception as e:
        print('  (gửi Telegram lỗi: %s)' % e)


def chay_bu_ky_cu(check, t, ky_moi, so_ky=3):
    """CHẠY BÙ (chủ shop chốt 30/11/2026). Sang tháng mới, `ky_thang_truoc()` nhảy
    sang kỳ mới nên kỳ cũ còn dở bị bỏ rơi — đã dính thật với T10/2026 (tắc vì
    thiếu Income, tới 1/12 là không ai quay lại làm nữa).

    An toàn: KHÔNG mở sàn (sàn chỉ xuất được 'tháng trước' theo hôm nay), chỉ dùng
    file ĐÃ có trên Drive; và chỉ làm kỳ nào sổ CÒN TRỐNG — kỳ đã có số (có thể do
    chủ shop tự chốt tay) thì không bao giờ tự ghi đè. Thiếu file thì bỏ qua im
    lặng, không nhắc Telegram mỗi ngày."""
    import tempfile
    for lui in range(1, so_ky + 1):
        ky = ky_truoc_do(ky_moi, lui)
        if da_hoan_tat('thang', ky, 2) or da_hoan_tat('thang', ky, 2, 'sotam'):
            continue
        if so_da_co_ky(ky) is not False:      # đã có số, hoặc không hỏi được → không đụng
            continue
        tmp = tempfile.mkdtemp(prefix='svh-bu-%s-' % ky)
        try:
            print('\n=== CHẠY BÙ kỳ %s (sổ còn trống) — chỉ dùng file có trên Drive ===' % ky)
            n = gom_bo_file_tu_drive(check, ky, tmp)
            lay_income_shopee(check, thu_muc_san_cua_ky(ky, 'Shopee'), tmp)
            du, thieu = du_file_bat_buoc(check, tmp)
            if n == 0 or (not du and thieu != ['income']):
                # Báo ĐÚNG 1 LẦN mỗi kỳ (không nhắc mỗi sáng). Trước đây bỏ qua im
                # lặng hoàn toàn → T10/2026 đứng im nhiều ngày mà không ai biết vì sao.
                print('Kỳ %s: Drive gom được %d file, còn thiếu %s → bỏ qua.'
                      % (ky, n, ', '.join(thieu) or 'không rõ'))
                if not da_hoan_tat('thang', ky, 2, 'bu-thieu'):
                    danh_dau_hoan_tat('thang', ky, 2, 'bu-thieu')
                    bao_telegram('⚠ Sổ Vận Hành kỳ %s chưa lên được: sổ còn trống nhưng '
                                 'trên Drive gom được %d file, thiếu %s. Máy KHÔNG tải lại '
                                 'được kỳ cũ từ sàn (sàn chỉ xuất "tháng trước"), nên anh '
                                 'tải tay bộ thiếu bỏ vào thư mục tháng đó trên Drive giúp em.'
                                 % (ky, n, ', '.join(thieu) or 'không rõ'))
                continue
            len_so(check, t, ky, 2, tmp)
        finally:
            shutil.rmtree(tmp, ignore_errors=True)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--lich', choices=['thang', 'tuan'], required=True)
    ap.add_argument('--lan', type=int, choices=[1, 2],
                    help='ép chạy lần 1/2 của kỳ (test); bỏ qua marker và ngày')
    args = ap.parse_args()

    lan = None
    t = os.path.join(REPO, 'tools')
    if args.lich == 'thang':
        ky = ky_thang_truoc()
        lan = args.lan or chon_lan_thang(ky)
        if lan is None:
            # LỖI ĐÃ DÍNH (phát hiện 4/12/2026): chạy bù nằm sau nhánh này nên hôm
            # nào kỳ mới đã xong việc là thoát luôn, kỳ cũ còn dở KHÔNG được bù —
            # đúng cái mà chạy bù sinh ra để chống. Bù không cần trình duyệt (chỉ
            # dùng file đã có trên Drive) nên phải chạy TRƯỚC khi thoát.
            if not args.lan:
                chay_bu_ky_cu(nap_bo_nhan_dien(), t, ky)
            print('Kỳ %s: đã xong phần việc của hôm nay. Chỉ kiểm phiên đăng nhập.' % ky)
            # KIỂM PHIÊN MỖI SÁNG (chốt 1/12/2026): task chạy hằng ngày nhưng trước đây
            # ngày thường thoát ngay, nên Chrome riêng hết phiên lúc nào không ai biết,
            # tới đúng mùng 1 mới lộ → tải file + KOC cùng hỏng. Giờ ngày nào cũng mở
            # Chrome ẩn ~30s xem 3 trang còn đăng nhập không; mất là Telegram ngay hôm đó.
            return kiem_phien(t)
        downloads = os.path.join(os.path.expanduser('~'), 'Downloads',
                                 'svh-%s-l%d' % (ky, lan))
        # Chạy sớm có chủ đích → bộ kiểm không coi "đơn chưa hoàn thành" là lỗi,
        # và up_so_van_hanh.py chỉ cảnh báo chứ không chặn Lưu (chốt 18/11/2026).
        os.environ['SVH_CHO_PHEP_CHUA_HOAN_THANH'] = '1'
    else:
        ky = ky_tuan_truoc()
        downloads = os.path.join(os.path.expanduser('~'), 'Downloads', 'svh-tuan-' + ky)
    # thư mục sạch: không để sót file lần trước lẫn vào bộ mới
    if os.path.isdir(downloads):
        import shutil
        shutil.rmtree(downloads, ignore_errors=True)
    os.makedirs(downloads, exist_ok=True)
    print('=== Tải file Sổ Vận Hành | lịch=%s | kỳ=%s | lần=%s ===' % (args.lich, ky, lan))
    print('Thư mục tải: %s' % downloads)
    print('Ổ Drive    : %s' % DRIVE_ROOT)

    check = nap_bo_nhan_dien() if args.lich == 'thang' else None

    if args.lich == 'thang' and not args.lan:
        chay_bu_ky_cu(check, t, ky)

    # Lịch tháng: TẢI ĐÚNG 1 LẦN mỗi lượt (ngày 1 và ngày 15 — chủ shop chốt
    # 30/11/2026). Trước đây thiếu file Income là cả chuỗi dừng mà không đánh dấu
    # đã tải, nên sáng nào cũng mở sàn tải lại → Drive đầy file trùng (tháng
    # 10/2026 có 7 bộ TikTok y hệt nhau). Nay tải xong là đánh dấu; các lượt sau
    # chỉ GOM LẠI bộ file từ Drive rồi thử đẩy lên sổ, không mở sàn nữa.
    da_tai = args.lich == 'thang' and da_hoan_tat('thang', ky, lan, 'tai')
    if da_tai:
        print('Lần %s của kỳ %s đã tải xong trước đó → KHÔNG tải lại từ sàn, '
              'gom bộ file từ Drive:' % (lan, ky))
        if gom_bo_file_tu_drive(check, ky, downloads) == 0:
            # Marker nói "đã tải" mà Drive rỗng = marker SAI (T11/2026 dính đúng cái
            # này, kẹt từ 1/12 tới 11/12). XOÁ marker để lượt sau tải lại thật, thay
            # vì báo lỗi rồi kẹt mãi.
            try:
                os.remove(_marker('thang', ky, lan, 'tai'))
                print('Đã xoá marker "đã tải" sai của kỳ %s lần %s.' % (ky, lan))
            except OSError:
                pass
            bao_telegram('⚠ Sổ Vận Hành %s: marker nói đã tải xong nhưng Drive không có '
                         'file nào (%s) → đã xoá marker, lượt chạy sau máy tải lại từ sàn.'
                         % (ky, DRIVE_ROOT))
            return 1
    else:
        # Kiểm phiên TRƯỚC khi tải: mất phiên thì 1 tin Telegram rõ ràng rồi dừng
        # (không đánh dấu → mai tự thử lại), thay vì để bước tải lỗi giữa chừng.
        rc_phien = kiem_phien(t)
        if rc_phien == 2:
            print('⚠ KHÔNG mở được Chrome riêng (profile đang bị chiếm) — đã báo '
                  'Telegram. Đóng hết cửa sổ Chrome của script rồi chạy lại.')
            return 1
        if rc_phien != 0:
            print('⚠ Chrome riêng mất phiên — đã báo Telegram. Dừng, mai tự thử lại.')
            return 1
        rc = chay([PY, os.path.join(t, 'tai_file_san.py'),
                   '--lich', args.lich, '--downloads', downloads])
        if rc != 0:
            print('⚠ Bước tải file có lỗi (xem Telegram). Dừng chuỗi, mai tự thử lại.')
            return rc

        rc = chay([PY, os.path.join(t, 'xep_file_vao_drive.py'),
                   '--lich', args.lich, '--ky', ky,
                   '--downloads', downloads, '--drive-root', DRIVE_ROOT])
        if args.lich != 'thang':
            if rc != 0:
                bao_telegram('⚠ Sổ Vận Hành %s: tải xong nhưng xếp file vào Drive lỗi (%s). '
                             'Mai tự thử lại.' % (ky, DRIVE_ROOT))
                return rc
            # (30/12/2026) đẩy file đơn hàng TikTok tuần lên Storage cho tab "Live" (0 token);
            # lỗi bước này không làm hỏng lượt tuần, chỉ báo để biết.
            rc2 = chay([PY, os.path.join(t, 'day_don_hang_live_tuan.py'), '--downloads', downloads, '--ky', ky])
            if rc2 != 0:
                bao_telegram('⚠ Sổ Vận Hành %s: tải tuần xong nhưng chưa đẩy được file đơn hàng TikTok '
                             'cho tab Live (xem log tai-file.log).' % ky)
            print('✅ Xong lịch tuần — đã lưu trữ Drive%s.' % ('' if rc2 else ' + đẩy tab Live'))
            return 0
        # Lịch tháng: xep báo rc=1 khi thiếu Income Shopee là bình thường (chủ shop
        # tự tải file đó), nên vẫn coi là đã tải xong — khỏi tải lại ngày mai.
        # NHƯNG chỉ đánh dấu khi THẬT SỰ xếp được file lên Drive. LỖI ĐÃ DÍNH
        # (11/12/2026): T11 bị đánh dấu "đã tải xong" trong khi sàn không trả file
        # nào (Chrome mất phiên), nên mỗi sáng chỉ gom Drive rỗng → kẹt vĩnh viễn,
        # không bao giờ tải lại. Nay 0 file = KHÔNG đánh dấu, mai tải lại.
        ktra = tempfile.mkdtemp(prefix='svh-ktra-')
        n_drive = gom_bo_file_tu_drive(check, ky, ktra)
        shutil.rmtree(ktra, ignore_errors=True)
        if n_drive == 0:
            bao_telegram('⚠ Sổ Vận Hành %s (lần %s): chạy xong bước tải nhưng trên Drive '
                         'vẫn chưa có file nào của kỳ này. KHÔNG đánh dấu đã tải — mai '
                         'máy tự tải lại.' % (ky, lan))
            return 1
        danh_dau_hoan_tat('thang', ky, lan, 'tai')

    return len_so(check, t, ky, lan, downloads)


ROLE_QC_TIKTOK = ('tiktokAdsProduct', 'tiktokAdsLive', 'tiktokAdsCreative')


def bo_sung_file_tuy_chon(check, ky, downloads):
    """Bù file TUỲ CHỌN còn thiếu (quảng cáo GMV Max, Shop Stats, QC Shopee…) trước khi lên sổ.
    Thêm 17/12/2026: lên sổ là GHI ĐÈ cả kỳ, mà `downloads` chỉ có file vừa tải → thiếu file
    nào là sổ MẤT luôn phần đó dù trước đấy đã có (T11/2026 suýt mất phần tách tiền QC
    KOC/shop). Thứ tự: file mới nhất trên Drive → file gốc sổ đang giữ của chính kỳ này.
    Trả tập role đã có trong `downloads`."""
    import json
    import re
    import urllib.parse
    import urllib.request

    def ds(d):
        return [os.path.join(d, f) for f in sorted(os.listdir(d))
                if f.lower().endswith(('.xlsx', '.xls', '.csv')) and not f.startswith('~$')]
    with open(os.path.join(REPO, 'tools', 'registry_tai_file.json'), encoding='utf-8') as f:
        tuy_chon = {e['role'] for e in json.load(f)['files']
                    if e['lich'] == 'thang' and not e.get('bat_buoc') and e.get('role')}
    co = {role_cua(check, p) for p in ds(downloads)}
    moi = {}
    for san in ('TikTok Shop', 'Shopee'):
        d = thu_muc_san_cua_ky(ky, san)
        for p in (ds(d) if os.path.isdir(d) else []):
            r = role_cua(check, p)
            if r in tuy_chon - co and not qc_sai_ky(r, p, ky) and (r not in moi or os.path.getmtime(p) > os.path.getmtime(moi[r])):
                moi[r] = p
    for r, p in sorted(moi.items()):
        shutil.copy2(p, downloads)
        co.add(r)
        print('  + %-22s %s (từ Drive)' % (r, os.path.basename(p)))
    if tuy_chon - co:
        try:
            src = open(os.path.join(REPO, 'init.js'), encoding='utf-8').read()
            url = re.search(r"SUPABASE_URL = '([^']+)'", src).group(1)
            anon = re.search(r"SUPABASE_ANON_KEY = '([^']+)'", src).group(1)
            req = urllib.request.Request(
                '%s/rest/v1/monthly_reports?select=files&label=eq.%s' % (url, urllib.parse.quote(nhan_ky(ky))),
                headers={'apikey': anon, 'Authorization': 'Bearer ' + anon})
            rows = json.load(urllib.request.urlopen(req, timeout=30))
            for f in ((rows[0].get('files') or []) if rows else []):
                if f.get('key') not in tuy_chon - co:
                    continue
                dich = os.path.join(downloads, os.path.basename(f['name']))
                with urllib.request.urlopen('%s/storage/v1/object/public/monthly-files/%s' % (
                        url, urllib.parse.quote(f['path'])), timeout=120) as r, open(dich, 'wb') as o:
                    shutil.copyfileobj(r, o)
                co.add(f['key'])
                print('  + %-22s %s (từ kho của sổ)' % (f['key'], os.path.basename(dich)))
        except Exception as e:
            print('  (không lấy được file cũ từ kho của sổ: %s)' % str(e)[:150])
    return co


def len_so(check, t, ky, lan, downloads):
    """Đẩy bộ file trong `downloads` lên Sổ Vận Hành. Thiếu Income Shopee thì vẫn
    lên SỐ TẠM (chủ shop chốt 30/11/2026) nhưng KHÔNG đánh dấu hoàn tất, để lượt
    sau có Income là tự tính lại ghi đè."""
    thu_muc_sp = thu_muc_san_cua_ky(ky, 'Shopee')
    co_income = lay_income_shopee(check, thu_muc_sp, downloads)
    if not co_income:
        if da_hoan_tat('thang', ky, lan, 'sotam'):
            print('Kỳ %s lần %s: đã lên số tạm, vẫn chưa có Income Shopee → chờ, '
                  'không làm lại (khỏi nhắc Telegram mỗi ngày).' % (ky, lan))
            return 3
        print('⚠ Thiếu Income Shopee → vẫn lên SỐ TẠM để chủ shop xem trước.')
    co = bo_sung_file_tuy_chon(check, ky, downloads)

    rc = chay([PY, os.path.join(t, 'up_so_van_hanh.py'),
               '--ky', ky, '--lan', str(lan), '--downloads', downloads],
              them_env=None if co_income else {'SVH_CHO_PHEP_THIEU_INCOME': '1'})
    if rc != 0:
        return rc
    # Claude tải 3 file này lúc ~3h20, lỗi thì đêm sau tự thử lại (nap_file_ads.py). Nhắc 1 lần/lượt.
    if not all(r in co for r in ROLE_QC_TIKTOK):
        bao_telegram('📣 Sổ Vận Hành %s: chưa có đủ 3 file quảng cáo TikTok nên chưa tách được '
                     'tiền ads KOC / shop. Các số khác vẫn lên bình thường. Đêm nay máy tự tải '
                     'lại rồi cập nhật sổ. Anh kiểm giúp em Chrome Minh còn đăng nhập TikTok.' % ky)
    if 'shopeeAds' not in co:
        bao_telegram('📣 Sổ Vận Hành %s: chưa có file quảng cáo Shopee nên lãi đang CAO hơn thật '
                     '(chưa trừ tiền ads Shopee). Đêm nay máy tự tải lại rồi cập nhật sổ. '
                     'Anh kiểm giúp em Chrome Shopee còn đăng nhập.' % ky)
    if all(r in co for r in ROLE_QC_TIKTOK) and not da_hoan_tat('thang', ky, lan, 'ads'):
        print('  (file quảng cáo TikTok đang dùng là bản tải trước lượt %s)' % lan)
    if not co_income:
        danh_dau_hoan_tat('thang', ky, lan, 'sotam')
        bao_telegram('📥 Sổ Vận Hành %s: anh bỏ file Income Shopee vào %s giúp em — '
                     'máy sẽ tự tính lại và ghi đè (không tải lại gì từ sàn).'
                     % (ky, thu_muc_sp))
        return 3
    danh_dau_hoan_tat('thang', ky, lan)
    if lan == 2:
        danh_dau_hoan_tat('thang', ky, 1)            # lần 2 đã bao lần 1
        danh_dau_hoan_tat('thang', ky, 1, 'tai')
    return 0


if __name__ == '__main__':
    sys.exit(main())
