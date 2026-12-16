#!/usr/bin/env python3
# -*- coding: utf-8 -*-
r"""
TẢI file báo cáo từ Shopee Seller + TikTok Shop Seller bằng Playwright — CHẠY
TRÊN PC TRỰC, 0 token. Chốt 31/10/2026. Xem
.claude/shared/reference_tai_file_tu_dong.md và
.claude/shared/reference_auto_data_pull_pattern.md.

Vì sao PHẢI trình duyệt thật: nút "Xuất/Export" của sàn chạy JS ký chữ ký
(X-Bogus...) trong phiên đăng nhập rồi mới sinh link tải — Python thuần có
cookie cũng KHÔNG tái tạo được. Playwright mở Chrome thật nên trang tự ký.

================================  CÀI 1 LẦN TRÊN PC  ===========================
  py -m pip install playwright openpyxl
  py -m playwright install chromium
  # Đăng nhập 1 lần vào profile của script (mở cửa sổ 3 tab, tự login) — hoặc bấm đúp
  # scripts\dang-nhap-tai-file.bat (nó còn tự kiểm lại + chạy bù 2 task sau khi xong):
  py tools\tai_file_san.py --login ca-hai
  # Kiểm Chrome riêng còn đăng nhập không (chay_tai_file.py gọi MỖI SÁNG, chốt 1/12/2026):
  py tools\tai_file_san.py --kiem-phien
===============================================================================

Chạy thật (Task Scheduler gọi):
  py tools\tai_file_san.py --lich thang --downloads "%USERPROFILE%\Downloads\svh-2026-10"
  py tools\tai_file_san.py --lich tuan  --downloads "%USERPROFILE%\Downloads\svh-tuan-2026-W44"

Mỗi file tải xong rơi vào --downloads (giữ tên gốc do sàn đặt). Sau đó gọi
xep_file_vao_drive.py để xếp lên Drive.

Mất đăng nhập / sàn đổi giao diện / 1 file lỗi → gửi Telegram báo + thoát mã 1,
KHÔNG fail âm thầm.

⚠ PHẦN CẦN CHỐT TRÊN PC (site-specific, không test được từ Mac):
  - chon_ky_*(): chọn khoảng ngày trên bộ lịch của từng sàn. Giao diện lịch hay
    đổi; phải mở trang thật trên PC, xem DOM rồi chốt thao tác. Mặc định hiện
    tại là best-effort + chụp màn hình để người dựng kiểm.
  - Nút Xuất: script thử bấm theo CHỮ trong registry.nut_text (bền hơn CSS).
"""
import argparse
import datetime
import json
import os
import sys
import time
import urllib.parse
import urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REGISTRY = os.path.join(REPO, 'tools', 'registry_tai_file.json')

# Profile Chrome riêng của script, 1 cái cho mỗi sàn (giữ phiên đăng nhập).
# CHỐT 18/11/2026: dùng CHUNG Chrome riêng của PC (profile koc-chrome-profile, chạy bằng
# Google Chrome cài sẵn -- Chromium của Playwright không khởi động được trên PC này).
# Cả TikTok lẫn Shopee đăng nhập vào cùng 1 profile; KHÔNG chạy cùng lúc với
# task "Claude - Dong bo KOC" (Chrome khoá profile).
PROFILE_DIR = os.environ.get(
    'KOC_PROFILE_DIR', os.path.join(os.path.expanduser('~'), 'koc-chrome-profile'))

TG_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN', '')
TG_CHAT = os.environ.get('TELEGRAM_CHAT_ID', '')

# Dấu hiệu "chưa đăng nhập" trong URL khi mở trang seller.
LOGIN_HINTS = {
    'tiktok': ('/account/login', 'login', 'passport'),
    'shopee': ('/login', '/signin', 'subaccount/login'),
    # TikTok Affiliate (script KOC dùng) — cùng profile Chrome riêng này
    'affiliate': ('affiliate.tiktok.com/connection', '/login', 'passport', 'accounts.tiktok'),
}

# Trang dùng để KIỂM PHIÊN mỗi sáng (chốt 1/12/2026 — sau sự cố 1/12: profile hết
# phiên cả 2 sàn mà không ai biết cho tới đúng sáng mùng 1, tải file + KOC cùng hỏng).
AFFILIATE_URL = ('https://affiliate.tiktok.com/insights/transaction-analysis'
                 '?shop_region=VN&shop_id=7494594978743617682')
TRANG_KIEM_PHIEN = (
    ('tiktok', 'https://seller-vn.tiktok.com/order?tab=all'),
    ('shopee', 'https://banhang.shopee.vn/portal/sale/order'),
    ('affiliate', AFFILIATE_URL),
)
# Tên miền PHẢI còn đứng ở đó sau khi tải trang. Đo thật 1/12/2026 (profile trống):
# Affiliate chưa đăng nhập KHÔNG hiện form login mà chuyển hẳn sang trang quảng cáo
# seller.tiktok.com (US) → chỉ dò URL login / ô mật khẩu thì tưởng "còn đăng nhập".
HOST_MONG_DOI = {'tiktok': 'seller-vn.tiktok.com', 'shopee': 'banhang.shopee.vn',
                 'affiliate': 'affiliate.tiktok.com'}
TEN_SAN = {'tiktok': 'TikTok Seller', 'shopee': 'Shopee', 'affiliate': 'TikTok Affiliate (KOC)'}

# Tin Telegram DUY NHẤT cho mọi trường hợp mất đăng nhập (tải file lẫn KOC dùng chung
# profile). Chốt 1/12/2026: tin cũ bảo "chạy lệnh py ... --login" làm chủ shop tưởng
# Chrome thường bị đăng xuất, mất cả buổi sáng.
def tin_mat_dang_nhap(sans):
    ten = ', '.join(TEN_SAN.get(x, x) for x in sans)
    return ('⚠ Chrome RIÊNG của script trên PC đã bị đăng xuất: %s.\n'
            '(Chrome thường anh đang dùng KHÔNG liên quan — vẫn đăng nhập là bình thường.)\n'
            'Cách sửa (2 phút): trên PC bấm đúp\n'
            'C:\\sokho\\so-van-hanh-pwa\\scripts\\dang-nhap-tai-file.bat\n'
            '→ đăng nhập trong cửa sổ Chrome hiện ra (3 tab: TikTok Seller, Shopee, '
            'TikTok Affiliate) → đóng cửa sổ. Máy tự kiểm lại và tự chạy bù tải file '
            'tháng + đồng bộ KOC ngay sau đó.' % ten)


def bao_telegram(msg):
    print('[TELEGRAM] ' + msg)
    if not (TG_TOKEN and TG_CHAT):
        print('  (bỏ qua gửi — chưa đặt TELEGRAM_BOT_TOKEN/CHAT_ID)')
        return
    try:
        data = urllib.parse.urlencode({'chat_id': TG_CHAT, 'text': msg}).encode()
        urllib.request.urlopen(
            'https://api.telegram.org/bot%s/sendMessage' % TG_TOKEN, data=data, timeout=20)
    except Exception as e:
        print('  (gửi Telegram lỗi: %s)' % e)


def doc_registry():
    with open(REGISTRY, encoding='utf-8') as f:
        return json.load(f)


def profile_dir(san=None):
    os.makedirs(PROFILE_DIR, exist_ok=True)
    return PROFILE_DIR


def la_trang_dang_nhap(url, san):
    u = (url or '').lower()
    return any(h in u for h in LOGIN_HINTS.get(san, ()))


def trang_chua_dang_nhap(page, san):
    """Chưa đăng nhập? Kiểm cả URL lẫn NỘI DUNG trang: TikTok Affiliate có lúc hiện
    form đăng nhập ngay tại URL cũ, không chuyển hướng (sự cố 1/12/2026 — script KOC
    chỉ nhìn URL nên báo nhầm 'TikTok đổi API')."""
    if la_trang_dang_nhap(page.url, san):
        return True
    host = HOST_MONG_DOI.get(san)
    if host and host not in (page.url or '').lower():
        return True   # bị đẩy sang tên miền khác (vd Affiliate → seller.tiktok.com)
    try:
        if page.locator("input[type='password']").count() > 0:
            return True
    except Exception:
        pass
    return False


class ChromeKhongMoDuoc(Exception):
    """Không MỞ nổi Chrome riêng — KHÁC hẳn 'mất đăng nhập'.

    LỖI ĐÃ DÍNH (tìm ra 12/12/2026 nhờ log trên Drive): sau khi chủ shop đăng nhập,
    cửa sổ Chrome riêng còn mở (hoặc chrome.exe còn sót) giữ khoá thư mục profile
    `koc-chrome-profile`. Lượt chạy sau mở headless cùng profile → Chrome thoát ngay
    với exitCode=21 (PROFILE_IN_USE) → Playwright báo TargetClosedError. Code cũ coi
    MỌI lỗi là "mất phiên" nên Telegram bảo chủ shop đi đăng nhập lại — sai hướng,
    đăng nhập xong vẫn hỏng y hệt (T11/2026 kẹt mấy ngày vì vậy)."""


def _mo_chrome_rieng(p, headless):
    """Mở profile Chrome riêng, thử lại 1 lần sau 15s (Chrome đang tắt dở thì nhả
    khoá sau vài giây). Vẫn hỏng → ChromeKhongMoDuoc, KHÔNG đổ cho mất đăng nhập."""
    import time
    loi_cuoi = None
    for lan in (1, 2):
        try:
            return p.chromium.launch_persistent_context(
                profile_dir(), channel='chrome', headless=headless,
                args=['--disable-blink-features=AutomationControlled'])
        except Exception as e:
            loi_cuoi = e
            if lan == 1:
                print('  Không mở được Chrome riêng (%s) — chờ 15s thử lại…'
                      % str(e).splitlines()[0][:80])
                time.sleep(15)
    raise ChromeKhongMoDuoc(str(loi_cuoi)[:300])


def _mo_chrome_rieng_tai(p, san):
    """Như _mo_chrome_rieng nhưng cho bước TẢI (profile theo sàn + nhận file tải)."""
    import time
    loi_cuoi = None
    for lan in (1, 2):
        try:
            return p.chromium.launch_persistent_context(
                profile_dir(san), channel='chrome',
                headless=(os.environ.get('SVH_HIEN') != '1'), accept_downloads=True)
        except Exception as e:
            loi_cuoi = e
            if lan == 1:
                print('  Không mở được Chrome riêng (%s) — chờ 15s thử lại…'
                      % str(e).splitlines()[0][:80])
                time.sleep(15)
    raise ChromeKhongMoDuoc(str(loi_cuoi)[:300])


def tin_khong_mo_duoc_chrome(chi_tiet=''):
    return ('⚠ KHÔNG MỞ ĐƯỢC Chrome riêng của script trên PC (profile '
            'koc-chrome-profile đang bị chiếm).\n'
            'KHÔNG phải mất đăng nhập — đăng nhập lại cũng không hết.\n'
            'Cách sửa (30 giây): trên PC đóng HẾT cửa sổ Chrome riêng của script '
            '(cửa sổ do dang-nhap-tai-file.bat mở ra, thường còn hỏi "Khôi phục '
            'trang?"), rồi bấm đúp\n'
            'C:\\sokho\\so-van-hanh-pwa\\scripts\\chay-tai-file-ngay.bat\n'
            '(Chrome thường anh dùng hằng ngày KHÔNG liên quan, cứ để nguyên.)')


def kiem_phien(gui_telegram=True):
    """Mở Chrome riêng (ẩn), vào lần lượt 3 trang, xem còn đăng nhập không.
    Trả danh sách sàn ĐÃ MẤT phiên (rỗng = tất cả còn tốt). Chạy mỗi sáng từ
    chay_tai_file.py và sau khi đăng nhập xong trong dang-nhap-tai-file.bat."""
    from playwright.sync_api import sync_playwright
    mat = []
    with sync_playwright() as p:
        ctx = _mo_chrome_rieng(p, headless=(os.environ.get('SVH_HIEN') != '1'))
        try:
            for san, url in TRANG_KIEM_PHIEN:
                page = ctx.new_page()
                try:
                    page.goto(url, timeout=60000, wait_until='domcontentloaded')
                    page.wait_for_timeout(6000)
                    ok = not trang_chua_dang_nhap(page, san)
                except Exception as e:
                    print('  %s: không mở được trang (%s) — coi như CHƯA rõ, không báo'
                          % (TEN_SAN[san], str(e)[:80]))
                    ok = True
                print('  %-24s %s' % (TEN_SAN[san], 'còn đăng nhập' if ok else 'MẤT PHIÊN → ' + page.url))
                if not ok:
                    mat.append(san)
                page.close()
        finally:
            ctx.close()
    if mat and gui_telegram:
        bao_telegram(tin_mat_dang_nhap(mat))
    return mat


# --------------------------------------------------------------------------
#  TIKTOK — thao tác ĐÃ KIỂM TRÊN GIAO DIỆN THẬT 18/11/2026
#  Bộ lịch của TikTok Seller (class "p-picker-*"): mở ô "Từ", bấm mũi tên lùi tháng
#  tới đúng tháng, bấm ngày đầu rồi ngày cuối (cùng 1 khung bên trái) → Áp dụng.
# --------------------------------------------------------------------------
import re


def dong_popup(page):
    """Tắt các bong bóng/hộp giới thiệu tính năng của TikTok (chặn click)."""
    for _ in range(5):
        got = False
        for t in ('Đã hiểu', 'Bỏ qua', 'Để sau'):
            # hộp thoại hiện ra trễ vài giây; nút không phải lúc nào cũng có role=button
            for loc in (page.locator('.core-modal-wrapper').get_by_text(t, exact=True),
                        page.get_by_text(t, exact=True)):
                try:
                    loc.first.click(timeout=1500)
                    got = True
                    break
                except Exception:
                    pass
        if not got:
            break
        page.wait_for_timeout(600)


def tt_chon_khoang_ngay(page, tu, den, o_nhap='input[placeholder="Từ"]'):
    """Chọn khoảng ngày [tu, den] (datetime.date, CÙNG 1 THÁNG, quá khứ) trên bộ lịch
    TikTok đang mở sẵn ô "Từ". Ném lỗi nếu không chọn được."""
    hdr_loc = page.locator('[class*="-picker-header-value"]')
    for lan in range(3):  # lịch có thể đã tự mở sẵn → không bấm nếu đã thấy
        try:
            hdr_loc.first.wait_for(state='visible', timeout=2500)
            break
        except Exception:
            (o_nhap(page) if callable(o_nhap) else page.locator(o_nhap)).first.click(timeout=8000)
            page.wait_for_timeout(800)
    hdr_loc.first.wait_for(state='visible', timeout=8000)
    muc_tieu = tu.year * 12 + tu.month
    for _ in range(30):
        hdr = page.locator('[class*="-picker-header-value"]').first.inner_text().strip()  # "10/2026"
        m, y = [int(x) for x in re.findall(r'\d+', hdr)[:2]]
        hien_tai = y * 12 + m
        if hien_tai == muc_tieu:
            break
        icons = page.locator('div[class$="-picker-header"]').first.locator(
            '[class*="-picker-header-icon"]:not([class*="-icon-hidden"])')
        if hien_tai > muc_tieu:
            icons.nth(1).click()          # ‹ lùi 1 tháng (icon 0 là « lùi 1 năm)
        else:
            raise RuntimeError('Bộ lịch đang ở tháng %s, trước tháng cần chọn' % hdr)
        page.wait_for_timeout(300)
    else:
        raise RuntimeError('Không lùi được bộ lịch tới tháng %02d/%d' % (tu.month, tu.year))
    # TikTok dùng 2 tiền tố class tuỳ trang: "p-picker-*" (đơn hàng) / "core-picker-*" (trả hàng)
    body = page.locator('[class$="-picker-body"]').first
    for ngay in (tu.day, den.day):
        body.locator('[class*="-picker-cell-in-view"] [class*="-picker-date-value"]',
                     has_text=re.compile(r'^%02d$' % ngay)).first.click(timeout=8000)
        page.wait_for_timeout(400)
    # xác nhận ô hiển thị đúng ngày đầu vừa chọn
    if callable(o_nhap):   # ô tuỳ biến (không phải <input>) — bỏ bước đọc lại giá trị
        return
    gia_tri = page.locator(o_nhap).first.input_value()
    if tu.strftime('%d/%m/%Y') not in gia_tri:
        raise RuntimeError('Ô ngày hiện "%s", mong đợi bắt đầu %s' % (gia_tri, tu.strftime('%d/%m/%Y')))


def tt_ten_file_lich_su(page):
    """Tên các file đang có trong "Lịch sử xuất dữ liệu" (để biết file nào là MỚI)."""
    return set(page.evaluate(r"""() => [...document.querySelectorAll('*')]
        .filter(e => e.children.length === 0 && /\.(xlsx|csv)$/i.test((e.textContent||'').trim()))
        .map(e => e.textContent.trim())"""))


def tt_moi_tao(ten, bat_dau):
    """File lịch sử có giờ tạo nhúng trong tên ("...-2026-11-18-11:35.xlsx"). Chỉ nhận file
    tạo SAU lúc bấm Xuất (trừ 2 phút) — chống tải nhầm file cũ khi danh sách lịch sử
    chưa kịp hiện lúc chụp `truoc`. Tên không có giờ thì coi là mới (đã lọc bằng set-diff)."""
    m = (re.search(r'(\d{4})-(\d{2})-(\d{2})-(\d{2})[:_](\d{2})', ten)
         or re.search(r'income_(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})\d{2}', ten))
    if not m:
        return True
    t = datetime.datetime(*[int(x) for x in m.groups()])
    return t >= bat_dau - datetime.timedelta(minutes=2)


def tt_bam_tai_hang(page, ten, downloads):
    """Bấm "Tải xuống" đúng HÀNG có tên file `ten` rồi lưu file. (Sửa 22/11/2026: bản cũ lọc
    `tr, div` + `.last` có thể trúng khối bao cả danh sách → tải nhầm file CŨ 18/11.) Hàng =
    tổ tiên nhỏ nhất của chữ tên file mà chỉ chứa ĐÚNG 1 tên file .xlsx/.csv. Trả đường dẫn
    đã lưu, hoặc None nếu hàng chưa có nút Tải xuống."""
    h = page.evaluate_handle(r"""(ten) => {
        const leaf = [...document.querySelectorAll('*')].find(
            e => e.children.length === 0 && (e.textContent||'').trim() === ten);
        if (!leaf) return null;
        let r = leaf;
        while (r.parentElement) {
            const n = (r.parentElement.textContent.match(/\.(xlsx|csv)/gi) || []).length;
            if (n > 1) break;
            r = r.parentElement;
        }
        return r;
    }""", ten)
    row = h.as_element()
    if row is None:
        return None
    btn = row.query_selector('button:has-text("Tải xuống")')
    if btn is None or not btn.is_visible():
        return None
    # 17/12/2026: hàng hiện ngay lúc "Đang xuất" với nút Tải xuống còn MỜ → bấm là
    # TimeoutError 30s, hỏng cả lượt (T11/2026 ngày 15 + 16/12). Chưa bật thì chờ vòng sau.
    if not btn.is_enabled():
        return None
    with page.expect_download(timeout=90000) as dl:
        btn.click()
    d = dl.value
    dest = os.path.join(downloads, d.suggested_filename)
    d.save_as(dest)
    return dest


def tt_cho_va_tai(page, truoc, downloads, cho_giay=240):
    """Chờ TikTok sinh xong file MỚI trong lịch sử xuất rồi bấm "Tải xuống".
    `truoc` = tt_ten_file_lich_su() chụp TRƯỚC khi bấm Xuất. Trả đường dẫn file đã lưu."""
    bat_dau = datetime.datetime.now()
    han = time.time() + cho_giay
    while time.time() < han:
        page.wait_for_timeout(4000)
        moi = [t for t in tt_ten_file_lich_su(page) - truoc if tt_moi_tao(t, bat_dau)]
        for ten in moi:
            dest = tt_bam_tai_hang(page, ten, downloads)
            if dest:
                return dest
    raise RuntimeError('TikTok chưa sinh xong file sau %d giây' % cho_giay)


def tt_don_hang(page, tu, den, downloads):
    """TikTok — Tất cả đơn hàng: tab Tất cả → Bộ lọc Thời gian đã tạo → Xuất (Excel)."""
    page.goto('https://seller-vn.tiktok.com/order?tab=all', wait_until='domcontentloaded',
              timeout=60000)
    page.wait_for_timeout(5000)
    dong_popup(page)
    page.wait_for_timeout(2500)
    dong_popup(page)  # có hộp giới thiệu hiện TRỄ sau khi tải xong
    page.get_by_role('button', name='Bộ lọc').first.click(timeout=8000)
    page.wait_for_timeout(1500)
    tt_chon_khoang_ngay(page, tu, den)
    page.get_by_role('button', name='Áp dụng').first.click()
    page.wait_for_timeout(4000)
    page.get_by_role('button', name='Xuất', exact=True).first.click(timeout=8000)
    page.wait_for_timeout(2000)
    # phạm vi = "Đơn hàng đã lọc" (mặc định); định dạng Excel
    page.get_by_text('Excel', exact=True).first.click()
    truoc = tt_ten_file_lich_su(page)
    page.get_by_role('button', name='Xuất', exact=True).last.click()
    return tt_cho_va_tai(page, truoc, downloads)


def tt_nut_icon(page, vi_tri):
    """Trang Trả hàng của TikTok có hàng 3 nút CHỈ CÓ ICON ở thanh công cụ (lọc, sắp xếp,
    tải xuống) — không có chữ nên bấm theo thứ tự trái→phải. vi_tri: 0=lọc, 2=tải xuống."""
    h = page.evaluate_handle(r"""(vt) => {
        const bs = [...document.querySelectorAll('button')].filter(b => {
            const r = b.getBoundingClientRect();
            return b.offsetParent && (b.innerText||'').trim().length <= 5 && b.querySelector('svg')
                   && r.y > 250 && r.y < 460 && r.width < 80;
        }).sort((a, b) => a.getBoundingClientRect().x - b.getBoundingClientRect().x);
        return bs.length >= 3 ? bs[vt] : null;
    }""", vi_tri)
    el = h.as_element()
    if el is None:
        raise RuntimeError('không thấy 3 nút icon ở thanh công cụ trang trả hàng')
    return el


def tt_tra_hang(page, tu, den, downloads):
    """TikTok — Đơn trả hàng/hoàn tiền: tab Tất cả → lọc Thời gian tạo → icon tải xuống
    → Excel → Xuất."""
    page.goto('https://seller-vn.tiktok.com/order/return', wait_until='domcontentloaded',
              timeout=60000)
    page.wait_for_timeout(6000)
    dong_popup(page)
    page.wait_for_timeout(2500)
    dong_popup(page)
    page.get_by_text('Tất cả', exact=True).first.click(timeout=8000)
    page.wait_for_timeout(4000)
    tt_nut_icon(page, 0).click()
    page.wait_for_timeout(2000)
    tt_chon_khoang_ngay(page, tu, den)
    page.get_by_role('button', name='Áp dụng').first.click()
    page.wait_for_timeout(4000)
    tt_nut_icon(page, 2).click()
    page.wait_for_timeout(3500)  # ngăn kéo "Xuất đơn hàng" trượt ra chậm
    page.get_by_text('Excel', exact=True).first.click(timeout=15000)
    truoc = tt_ten_file_lich_su(page)
    page.get_by_role('button', name='Xuất', exact=True).last.click()
    return tt_cho_va_tai(page, truoc, downloads)


# Các luồng đã viết riêng theo từng file (khoá = trường "kieu" trong registry).
def tt_tai_chinh(page, tu, den, downloads):
    """TikTok — Tài chính (income_...): Tài chính → Giao dịch → tab Đã quyết toán → Xuất →
    hộp "Chọn phạm vi ngày để xuất" (tối đa 90 ngày) → OK → Xuất → nút "Lịch sử xuất dữ
    liệu" → Tải xuống. (Khoảng ngày của hộp xuất là NGÀY QUYẾT TOÁN — đã kiểm 18/11.)"""
    page.goto('https://seller-vn.tiktok.com/finance/transactions', wait_until='domcontentloaded',
              timeout=60000)
    page.wait_for_timeout(9000)
    dong_popup(page)
    page.wait_for_timeout(1500)
    dong_popup(page)
    page.get_by_text('Đã quyết toán', exact=True).first.click(timeout=8000)
    page.wait_for_timeout(3000)
    page.get_by_role('button', name='Xuất', exact=True).first.click(timeout=8000)
    page.wait_for_timeout(3000)
    tt_chon_khoang_ngay(page, tu, den,
                        o_nhap=lambda pg: pg.get_by_text('Thời gian bắt đầu', exact=True))
    page.get_by_role('button', name='OK', exact=True).first.click(timeout=8000)
    page.wait_for_timeout(1000)
    bat_dau = datetime.datetime.now()
    page.get_by_role('button', name='Xuất', exact=True).last.click(timeout=8000)
    # file mới nằm trong popover "Lịch sử xuất dữ liệu" — mở nó rồi chờ hàng mới
    han = time.time() + 240
    while time.time() < han:
        page.wait_for_timeout(5000)
        try:
            page.get_by_role('button', name=re.compile('Lịch sử xuất dữ liệu')).first.click(timeout=5000)
        except Exception:
            continue
        page.wait_for_timeout(2500)
        for ten in tt_ten_file_lich_su(page):
            if not tt_moi_tao(ten, bat_dau):
                continue
            dest = tt_bam_tai_hang(page, ten, downloads)
            if dest:
                return dest
    raise RuntimeError('TikTok chưa sinh xong file Tài chính sau 240 giây')


def tt_shop_performance(page, tu, den, downloads):
    """TikTok — Shop Performance (kênh bán KOC/shop + traffic). ĐÃ KIỂM THẬT 11/12/2026:
    Số liệu phân tích → Phân tích cửa hàng → khối "Số liệu chính" → bộ lịch (arco, mặc định
    chế độ "Tùy chỉnh", ngày hiện "1" không zero-pad) → chọn tu..den → icon tải
    (data-testid="export-button") → tải thẳng file Shop_Performance_<ngày xuất>.xlsx.
    Kỳ thật nằm ở dòng 1 file ("Ngày phân tích: dd/mm/yyyy-dd/mm/yyyy") → đọc lại để
    chắc chắn không tải nhầm kỳ. Trang Liên kết (affiliate) có CAPTCHA nên KHÔNG dùng."""
    page.goto('https://seller-vn.tiktok.com/compass/data-overview', wait_until='domcontentloaded',
              timeout=60000)
    page.wait_for_timeout(9000)
    dong_popup(page)
    page.wait_for_timeout(1500)
    dong_popup(page)
    page.locator('.m4b-date-picker-range').first.click(timeout=10000)
    page.wait_for_timeout(1200)
    try:   # chế độ "Tùy chỉnh" (mặc định đã bật; bấm lại cho chắc)
        page.locator('.m4b-date-picker-range-mode-item').first.click(timeout=3000)
        page.wait_for_timeout(600)
    except Exception:
        pass
    muc_tieu = tu.year * 12 + tu.month
    for _ in range(30):
        hdr = page.locator('.arco-picker-header-value').first.inner_text().strip()   # "11/2026"
        m, y = [int(x) for x in re.findall(r'\d+', hdr)[:2]]
        if y * 12 + m == muc_tieu:
            break
        if y * 12 + m < muc_tieu:
            raise RuntimeError('Bộ lịch đang ở %s, trước tháng cần chọn' % hdr)
        page.locator('.arco-picker-header').first.locator(
            '.arco-picker-header-icon:not(.arco-picker-header-icon-hidden)').nth(1).click()   # ‹
        page.wait_for_timeout(350)
    else:
        raise RuntimeError('Không lùi được bộ lịch tới %02d/%d' % (tu.month, tu.year))
    body = page.locator('.arco-picker-body').first
    for ngay in (tu.day, den.day):
        body.locator('.arco-picker-cell-in-view .arco-picker-date-value',
                     has_text=re.compile(r'^0?%d$' % ngay)).first.click(timeout=8000)
        page.wait_for_timeout(600)
    page.wait_for_timeout(6000)   # số liệu tải lại theo kỳ mới
    with page.expect_download(timeout=90000) as dl:
        page.locator('[data-testid="export-button"]').first.click(timeout=10000)
    d = dl.value
    dest = os.path.join(downloads, d.suggested_filename)
    d.save_as(dest)
    # chống tải nhầm kỳ: đọc dòng 1 của file
    import openpyxl
    wb = openpyxl.load_workbook(dest, read_only=True)
    o = next(wb.worksheets[0].iter_rows(min_row=1, max_row=1, values_only=True))[0] or ''
    wb.close()
    mong = '%s-%s' % (tu.strftime('%d/%m/%Y'), den.strftime('%d/%m/%Y'))
    if mong not in str(o).replace(' ', ''):
        os.remove(dest)
        raise RuntimeError('File Shop Performance sai kỳ: "%s", mong đợi %s' % (o, mong))
    return dest


# ---------------------------------------------------------------- SHOPEE (chốt 18/11/2026)
SP_THANG_EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august',
               'september', 'october', 'november', 'december']


def sp_kiem_mat_khau(page):
    """Mục Tài Chính của Shopee đòi nhập mật khẩu. KHÔNG BAO GIỜ nhập hộ — dừng và báo."""
    try:
        if page.get_by_text('nhập mật khẩu Shopee', exact=False).first.is_visible(timeout=1500):
            raise RuntimeError('SHOPEE_HOI_MAT_KHAU')
    except RuntimeError:
        raise
    except Exception:
        pass


def sp_chon_khoang_ngay(page, tu, den, o_nhap):
    """Bộ chọn ngày Shopee (eds-daterange-picker, 2 lịch cạnh nhau). `o_nhap` = locator để
    bấm mở. Nhãn tháng lúc tiếng Việt ("Tháng 10"), lúc tiếng Anh ("October") tuỳ trang."""
    if o_nhap is not None:
        o_nhap.click(timeout=8000)
    page.wait_for_timeout(1000)
    L = '.eds-daterange-picker-panel__body-left'

    def thang_hien_tai():
        txt = ' '.join(page.locator(L + ' .eds-picker-header__label').all_inner_texts()).lower()
        y = int(re.search(r'(20\d\d)', txt).group(1))
        m = re.search(r'th\S*ng\s*(\d+)', txt)
        if m:
            return (y, int(m.group(1)))
        for k, n in enumerate(SP_THANG_EN):
            if n in txt:
                return (y, k + 1)
        raise RuntimeError('không đọc được tháng của bộ chọn ngày: ' + txt)

    muc_tieu = (tu.year, tu.month)
    for _ in range(48):
        cur = thang_hien_tai()
        if cur == muc_tieu:
            break
        nut = '.eds-picker-header__prev' if cur > muc_tieu else '.eds-picker-header__next'
        page.locator(L + ' ' + nut).nth(1).click()   # nút thứ 2 = lùi/tiến 1 THÁNG (nút 1 = 1 năm)
        page.wait_for_timeout(250)
    else:
        raise RuntimeError('không lật được bộ chọn ngày tới %s' % (muc_tieu,))

    def bam_ngay(d, panel):
        page.locator('.eds-daterange-picker-panel__body-%s .eds-date-table__cell-inner' % panel) \
            .get_by_text(str(d.day), exact=True).first.click(timeout=5000)
        page.wait_for_timeout(300)

    bam_ngay(tu, 'left')
    bam_ngay(den, 'left' if (den.year, den.month) == (tu.year, tu.month) else 'right')
    page.wait_for_timeout(800)


def sp_cho_va_tai(page, tien_to, downloads, cho_giay=300, mo_ds=None):
    """Mở "Lịch sử Xuất Báo cáo" của Shopee, chờ hàng báo cáo MỚI có tên bắt đầu bằng
    `tien_to` hết "Đang được xử lý" rồi bấm Tải về. Tên báo cáo có khoảng ngày nhúng trong tên
    (vd Order.all.20261001_20261031.xlsx) nên khớp theo tiền tố đã gồm ngày."""
    han = time.time() + cho_giay
    nut_ds = re.compile('Lịch sử Xuất Báo cáo|Export History|Report History|Lịch sử xuất', re.I)
    while time.time() < han:
        page.wait_for_timeout(4000)
        if mo_ds is not None:
            # Income có danh sách báo cáo RIÊNG trên trang Doanh thu → hàm riêng mở nó
            try:
                mo_ds()
            except Exception:
                continue
        else:
            # Order.* dùng chung 1 danh sách: mở từ trang Đơn hàng, tải lại mỗi vòng.
            page.goto('https://banhang.shopee.vn/portal/sale/order',
                      wait_until='domcontentloaded', timeout=60000)
            page.wait_for_timeout(5000)
            try:
                page.get_by_text(nut_ds).first.click(timeout=8000)
            except Exception:
                continue
        page.wait_for_timeout(1500)
        h = page.evaluate_handle(r"""(tt) => {
            const re = new RegExp('^' + tt);
            const leaf = [...document.querySelectorAll('*')].find(e => e.children.length === 0
                && re.test((e.textContent||'').trim()));
            if (!leaf) return null;
            let r = leaf;
            while (r.parentElement) {
                const n = (r.parentElement.textContent.match(/\d{8}_\d{8}/g) || []).length;
                if (n > 1) break;
                r = r.parentElement;
            }
            return r;
        }""", tien_to)
        row = h.as_element()
        if row is None:
            continue
        for btn in row.query_selector_all('text=/Tải về|Download/'):
            if btn.is_visible():
                with page.expect_download(timeout=120000) as dl:
                    btn.click()
                d = dl.value
                dest = os.path.join(downloads, d.suggested_filename)
                d.save_as(dest)
                return dest
        # còn "Đang được xử lý" → đóng popover, chờ vòng sau
        page.keyboard.press('Escape')
        page.mouse.click(700, 700)
    raise RuntimeError('Shopee chưa sinh xong báo cáo "%s" sau %d giây' % (tien_to, cho_giay))


def sp_don_hang(page, tu, den, downloads):
    """Shopee — Tất cả đơn hàng: Quản Lý Đơn Hàng → Xuất → chọn khoảng ngày → Xuất →
    Lịch sử Xuất Báo cáo → Tải về (Order.all.YYYYMMDD_YYYYMMDD.xlsx). Khoảng tối đa 31 ngày."""
    page.goto('https://banhang.shopee.vn/portal/sale/order', wait_until='domcontentloaded',
              timeout=60000)
    page.wait_for_timeout(6000)
    page.get_by_role('button', name='Xuất', exact=True).first.click(timeout=10000)
    page.wait_for_timeout(2000)
    o = page.locator('.eds-modal .eds-date-picker__input, .eds-date-picker__input').first
    sp_chon_khoang_ngay(page, tu, den, o)
    page.locator('.eds-modal').get_by_role('button', name='Xuất', exact=True).click(timeout=8000)
    page.wait_for_timeout(2500)
    return sp_cho_va_tai(page, re.escape('Order.all.%s_%s' % (tu.strftime('%Y%m%d'),
                                                              den.strftime('%Y%m%d'))), downloads)


def sp_tra_hang(page, tu, den, downloads):
    """Shopee — Trả hàng/Hoàn tiền: Đơn Trả hàng/Hoàn tiền → tab "Đơn Trả hàng Hoàn tiền" →
    Mở rộng → "Ngày yêu cầu" → Export → Tải về (Order.return_refund.<tu>_<den+1>.xls — Shopee
    cộng thêm 1 ngày ở cuối nên chỉ khớp theo ngày bắt đầu)."""
    page.set_viewport_size({'width': 1400, 'height': 1200})   # bộ chọn ngày xoè xuống dưới
    page.goto('https://banhang.shopee.vn/portal/sale/returnrefundcancel',
              wait_until='domcontentloaded', timeout=60000)
    page.wait_for_timeout(6000)
    b = page.get_by_text('Đã hiểu', exact=True)
    if b.count() and b.first.is_visible():
        b.first.click()
        page.wait_for_timeout(800)
    page.get_by_text('Đơn Trả hàng Hoàn tiền (').first.click(timeout=8000)
    page.wait_for_timeout(2500)
    page.get_by_text('Mở rộng').first.click(timeout=8000)
    page.wait_for_timeout(1500)
    o = page.get_by_text('Vui lòng chọn thời gian yêu cầu').first
    sp_chon_khoang_ngay(page, tu, den, o)
    page.get_by_role('button', name='Export').first.click(timeout=8000)
    page.wait_for_timeout(3000)
    return sp_cho_va_tai(page, re.escape('Order.return_refund.%s_' % tu.strftime('%Y%m%d')),
                         downloads)


def sp_shop_stats(page, tu, den, downloads):
    """Shopee — Shop Stats (Phân Tích Bán Hàng → Tổng quan). Viết 15/12/2026 sau khi làm tay
    5 tháng thiếu (T4, T5, T7, T10, T11/2026): trước đó file này KHÔNG có luồng nên bị bỏ
    qua im lặng, sổ mất hẳn mục Voucher extra + Doanh thu theo kênh của tháng đó.

    Luồng thật đã kiểm: "Loại Đơn Hàng" phải để **Đơn Đã Thanh Toán** (mặc định là "Đơn hàng
    đã đặt" → file vẫn có đủ sheet nhưng khác bộ đang dùng) → "Khung Thời Gian" → di chuột
    vào "Theo tháng" → bấm đúng tháng → "Tải dữ liệu" tải thẳng về máy (không qua lịch sử
    xuất). Shopee CHẶN 1 lần xuất/phút: gọi lại sớm hơn chỉ hiện toast, không ra file.
    Chỉ chạy cho kỳ TRỌN 1 THÁNG (lịch tháng) — kỳ lẻ ngày thì bỏ qua."""
    if tu.day != 1 or (den + datetime.timedelta(days=1)).day != 1 or tu.month != den.month:
        raise RuntimeError('Shop Stats chỉ xuất được theo trọn tháng (%s → %s)'
                           % (tu.strftime('%d/%m/%Y'), den.strftime('%d/%m/%Y')))
    page.set_viewport_size({'width': 1400, 'height': 1000})
    page.goto('https://banhang.shopee.vn/datacenter/dashboard', wait_until='domcontentloaded',
              timeout=60000)
    page.wait_for_timeout(12000)

    # 1) Loại Đơn Hàng → Đơn Đã Thanh Toán
    page.get_by_text('Loại Đơn Hàng', exact=True).first.click(timeout=10000)
    page.wait_for_timeout(1200)
    page.get_by_text('Đơn Đã Thanh Toán', exact=True).last.click(timeout=8000)
    page.wait_for_timeout(4000)

    # 2) Khung Thời Gian → Theo tháng → <tháng của kỳ> (đổi năm bằng mũi tên « nếu cần)
    page.get_by_text('Khung Thời Gian', exact=True).first.click(timeout=10000)
    page.wait_for_timeout(1200)
    page.get_by_text('Theo tháng', exact=True).first.hover(timeout=8000)
    page.wait_for_timeout(1500)
    for _ in range(6):
        nam = page.locator('text=/^20\\d\\d$/').first.inner_text(timeout=5000).strip()
        if int(nam) == tu.year:
            break
        page.get_by_text('«', exact=True).first.click(timeout=5000)
        page.wait_for_timeout(800)
    else:
        raise RuntimeError('không lùi được bộ chọn về năm %d' % tu.year)
    page.get_by_text('Tháng %d' % tu.month, exact=True).first.click(timeout=8000)
    page.wait_for_timeout(9000)   # số liệu tải lại theo kỳ mới

    # 3) Tải dữ liệu — tải thẳng, Shopee chặn 1 lần/phút nên thử lại tối đa 3 lượt
    loi = None
    for lan in range(3):
        try:
            with page.expect_download(timeout=60000) as dl:
                page.get_by_text('Tải dữ liệu', exact=True).first.click(timeout=10000)
            d = dl.value
            dest = os.path.join(downloads, d.suggested_filename)
            d.save_as(dest)
            mong = '%s-%s' % (tu.strftime('%Y%m%d'), den.strftime('%Y%m%d'))
            if mong not in os.path.basename(dest):
                raise RuntimeError('file Shop Stats tải về không đúng kỳ %s: %s'
                                   % (mong, os.path.basename(dest)))
            return dest
        except Exception as e:                      # thường là dính chặn 1 lần/phút
            loi = e
            print('    (Shop Stats lượt %d chưa ra file — chờ 65s rồi thử lại)' % (lan + 1))
            page.wait_for_timeout(65000)
    raise RuntimeError('Shopee không trả file Shop Stats sau 3 lượt: %s' % loi)


def sp_income(page, tu, den, downloads):
    """Shopee — Tài chính/Doanh thu: tab Đã thanh toán → ô ngày → "Chọn ngày" → chọn khoảng →
    Xuất → Lịch sử → Tải về. Shopee trả file .zip (Income.đã phát hành.vn.<tu>_<den>.zip) chứa
    1 file xlsx — giải nén, giữ xlsx (đúng định dạng đang để ở Drive các tháng trước).
    Mục này đòi MẬT KHẨU Shopee: không bao giờ nhập hộ, báo chủ shop mở khoá."""
    page.set_viewport_size({'width': 1400, 'height': 1200})
    page.goto('https://banhang.shopee.vn/portal/finance/income/', wait_until='domcontentloaded',
              timeout=60000)
    page.wait_for_timeout(8000)
    sp_kiem_mat_khau(page)
    page.get_by_text('Đã thanh toán', exact=True).first.click(timeout=8000)
    page.wait_for_timeout(2000)
    page.get_by_text(re.compile(r'(Tuần này|Hôm nay|Trong vòng \S+ \S+( \S+)?|Tùy chỉnh):')).first.click(timeout=8000)
    page.wait_for_timeout(1200)
    page.get_by_text('Chọn ngày', exact=True).first.click(timeout=8000)
    page.wait_for_timeout(1200)
    sp_chon_khoang_ngay(page, tu, den, None)   # picker đã mở sẵn sau "Chọn ngày"
    page.wait_for_timeout(1500)
    page.get_by_role('button', name='Xuất', exact=True).first.click(timeout=8000)
    page.wait_for_timeout(2500)
    def mo_ds():
        page.goto('https://banhang.shopee.vn/portal/finance/income/',
                  wait_until='domcontentloaded', timeout=60000)
        page.wait_for_timeout(7000)
        sp_kiem_mat_khau(page)
        page.get_by_text('Đã thanh toán', exact=True).first.click(timeout=8000)
        page.wait_for_timeout(1500)
        hop = page.get_by_role('button', name='Xuất', exact=True).first.bounding_box()
        # nút "danh sách báo cáo" chỉ có biểu tượng + số đỏ, nằm ngay bên phải nút Xuất
        page.mouse.click(hop['x'] + hop['width'] + 45, hop['y'] + hop['height'] / 2)

    zip_path = sp_cho_va_tai(page, re.escape('Income.') + r'.*?' + re.escape(
        '%s_%s' % (tu.strftime('%Y%m%d'), den.strftime('%Y%m%d'))), downloads, mo_ds=mo_ds)
    if zip_path.lower().endswith('.zip'):
        import zipfile
        with zipfile.ZipFile(zip_path) as z:
            xs = [n for n in z.namelist() if n.lower().endswith(('.xlsx', '.xls'))]
            if not xs:
                raise RuntimeError('file zip Income không chứa xlsx')
            dest = os.path.join(downloads, os.path.basename(xs[0]))
            with open(dest, 'wb') as f:
                f.write(z.read(xs[0]))
        os.remove(zip_path)
        return dest
    return zip_path



class _ChuaCoFile(Exception):
    """Hàng lịch sử chưa xuất hiện — vòng lặp chờ tiếp (không phải lỗi thật)."""


def tt_ads_chon_ky(page, tu, den):
    """Chọn kỳ ở trang Quảng cáo bằng cách BẤM NGÀY trong bộ lịch. Sửa 17/12/2026: gõ ngày
    thì ô kết thúc không nhận (vẫn là hôm nay), và class ở trang này là `theme-arco-picker-*`
    chứ không phải `arco-picker-*` nên lần bấm ngày dự phòng cũng trượt."""
    page.locator('input[placeholder="Ngày bắt đầu"]').first.click(timeout=15000)
    page.wait_for_timeout(1000)
    tim = r"""([nam, thang, ngay]) => {
        const hien = e => e.getBoundingClientRect().width > 0;
        const heads = [...document.querySelectorAll('[class*="arco-picker-header"]')]
            .filter(h => hien(h) && /(^|\s)\S*arco-picker-header(\s|$)/.test(h.className));
        let dau = null;
        for (const h of heads) {
            const so = (h.textContent.match(/\d+/g) || []).map(Number);
            const y = so.find(x => x > 1900), m = so.find(x => x <= 12);
            if (dau === null) dau = y * 12 + m;
            if (y !== nam || m !== thang) continue;
            let k = h;
            while (k && !k.querySelector('[class*="arco-picker-body"]')) k = k.parentElement;
            if (!k) continue;
            const o = [...k.querySelectorAll('[class*="arco-picker-cell-in-view"]')].find(
                c => !/cell-disabled/.test(c.className) && Number(c.textContent.trim()) === ngay);
            if (o) { (o.querySelector('[class*="arco-picker-date-value"]') || o).click(); return 'ok'; }
        }
        if (dau === null) return 'khong-thay-lich';
        const lui = dau > nam * 12 + thang;
        const h = lui ? heads[0] : heads[heads.length - 1];
        const ic = [...h.querySelectorAll('[class*="arco-picker-header-icon"]')]
            .filter(i => hien(i) && !/hidden/.test(i.className));
        // thứ tự nút: « ‹ … › » → lùi/tiến 1 THÁNG là nút trong
        const nut = lui ? ic[1] : ic[ic.length - 2];
        if (!nut) return 'khong-thay-nut';
        nut.click();
        return 'doi-thang';
    }"""
    for d in (tu, den):
        kq = None
        for _ in range(30):
            kq = page.evaluate(tim, [d.year, d.month, d.day])
            page.wait_for_timeout(700)
            if kq != 'doi-thang':
                break
        if kq != 'ok':
            raise RuntimeError('Không chọn được ngày %s trên bộ lịch quảng cáo (%s)' % (d, kq))


def tt_ads_gmvmax(page, tu, den, downloads, entry=None):
    """TikTok — 3 file quảng cáo GMV Max (thêm 15/12/2026, xem .claude/shared/reference_ads_cost.md).
    ĐÃ KIỂM THẬT 15/12/2026 trên PC bằng Claude in Chrome:
      Quảng cáo → "Bảng thông tin quảng cáo" (/ads-creation/dashboard?mpa=1) → khối "Danh sách
      chiến dịch" → chọn nút Product GMV Max hoặc LIVE GMV Max → tab Chiến dịch / Mẫu quảng cáo
      → chọn kỳ bằng 2 ô ngày → "Xuất" → "Tổng hợp" → mở lại "Xuất" → mục "Lịch sử xuất" →
      bấm icon tải ở hàng "<Product|Live|Creative> campaign data (tu - den)".
    entry['ads_tab'] = product | live ; entry['ads_cap'] = chien_dich | mau_quang_cao."""
    e = entry or {}
    tab = e.get('ads_tab', 'product')
    cap = e.get('ads_cap', 'chien_dich')
    url = ('https://seller-vn.tiktok.com/ads-creation/dashboard?mpa=1&type=%s&shop_region=VN' % tab)
    page.goto(url, wait_until='domcontentloaded', timeout=60000)
    page.wait_for_timeout(9000)
    dong_popup(page)
    page.wait_for_timeout(1500)
    dong_popup(page)

    # --- chọn kỳ: bấm ngày trong bộ lịch ---
    tt_ads_chon_ky(page, tu, den)
    page.wait_for_timeout(6000)
    gia_tri = [o.input_value() for o in page.locator('input[placeholder="Ngày bắt đầu"], input[placeholder="Ngày kết thúc"]').all()[:2]]
    if gia_tri[:2] != [tu.strftime('%Y-%m-%d'), den.strftime('%Y-%m-%d')]:
        raise RuntimeError('Ô ngày QC GMV Max đang là %s, mong đợi %s → %s'
                           % (gia_tri, tu.strftime('%Y-%m-%d'), den.strftime('%Y-%m-%d')))

    # --- chọn đúng nút Product/LIVE GMV Max và tab cấp báo cáo ---
    nhan_nut = 'LIVE GMV Max' if tab == 'live' else 'Product GMV Max'
    page.evaluate("""(t) => { const all=[]; const walk=(r)=>{for(const el of r.querySelectorAll('*')){if(el.shadowRoot)walk(el.shadowRoot);all.push(el);}}; walk(document);
        const own=(el)=>[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim();
        const b=all.find(e=>own(e)===t); if(b){b.scrollIntoView({block:'center'}); b.click();} }""", nhan_nut)
    page.wait_for_timeout(4000)
    if cap == 'mau_quang_cao':
        page.evaluate("""() => { const all=[]; const walk=(r)=>{for(const el of r.querySelectorAll('*')){if(el.shadowRoot)walk(el.shadowRoot);all.push(el);}}; walk(document);
            const own=(el)=>[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim();
            const b=all.find(e=>own(e)==='Mẫu quảng cáo' && /KsText/.test(e.className||'')); if(b){b.scrollIntoView({block:'center'}); b.dispatchEvent(new MouseEvent('click',{bubbles:true}));} }""")
        page.wait_for_timeout(6000)

    # --- Xuất → Tổng hợp ---
    bat_dau = datetime.datetime.now()
    mo_xuat = """() => { const all=[]; const walk=(r)=>{for(const el of r.querySelectorAll('*')){if(el.shadowRoot)walk(el.shadowRoot);all.push(el);}}; walk(document);
        const x=all.find(e=>/exportTrigger/.test(e.className||'')); if(!x) return false; x.scrollIntoView({block:'center'}); x.click(); return true; }"""
    if not page.evaluate(mo_xuat):
        raise RuntimeError('Không thấy nút "Xuất" trên bảng thông tin quảng cáo')
    page.wait_for_timeout(1800)
    page.evaluate("""() => { const all=[]; const walk=(r)=>{for(const el of r.querySelectorAll('*')){if(el.shadowRoot)walk(el.shadowRoot);all.push(el);}}; walk(document);
        const own=(el)=>[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim();
        const t=all.find(e=>own(e)==='Tổng hợp'); if(t) t.dispatchEvent(new MouseEvent('click',{bubbles:true})); }""")

    # --- chờ hàng mới trong "Lịch sử xuất" rồi bấm icon tải đúng hàng ---
    # Creative data KHÔNG có ngoặc đơn quanh kỳ, 2 loại kia có → so phần kỳ, bỏ ngoặc (17/12/2026)
    mong_ten = '%s - %s' % (tu.strftime('%Y-%m-%d'), den.strftime('%Y-%m-%d'))
    loai_ten = {'chien_dich': ('Live campaign data' if tab == 'live' else 'Product campaign data'),
                'mau_quang_cao': 'Creative data'}[cap]
    han = time.time() + 300
    while time.time() < han:
        page.wait_for_timeout(6000)
        if page.url.startswith('chrome-error:'):
            raise RuntimeError('ads.tiktok.com từ chối truy cập (403) — robot không tải được file '
                               'quảng cáo, phải tải tay (xem reference_ads_cost.md)')
        page.evaluate(mo_xuat)          # mở lại popover (nó tự đóng sau khi bấm Tổng hợp)
        page.wait_for_timeout(2000)
        tim_va_bam = """([ten, ky]) => { const all=[]; const walk=(r)=>{for(const el of r.querySelectorAll('*')){if(el.shadowRoot)walk(el.shadowRoot);all.push(el);}}; walk(document);
            const own=(el)=>[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim();
            const it=all.find(e=>own(e).startsWith(ten) && own(e).includes(ky));
            if(!it) return false;
            let p=it, icon=null;
            for(let i=0;i<5&&p&&!icon;i++){ p=p.parentElement; const c=[...p.querySelectorAll('.KsIconDownload')]; if(c.length) icon=c[0]; }
            if(!icon) return false;
            icon.dispatchEvent(new MouseEvent('click',{bubbles:true}));
            return true; }"""
        try:
            with page.expect_download(timeout=30000) as dl:
                if not page.evaluate(tim_va_bam, [loai_ten, mong_ten]):
                    raise _ChuaCoFile()
        except _ChuaCoFile:
            continue   # TikTok chưa sinh xong file — chờ vòng sau
        d = dl.value
        dest = os.path.join(downloads, d.suggested_filename)
        d.save_as(dest)
        if mong_ten not in d.suggested_filename:
            os.remove(dest)
            raise RuntimeError('File QC GMV Max sai kỳ: %s, mong đợi %s' % (d.suggested_filename, mong_ten))
        return dest
    raise RuntimeError('TikTok chưa sinh xong file %s sau 300 giây' % loai_ten)

LUONG = {'tt_don_hang': tt_don_hang, 'tt_tra_hang': tt_tra_hang, 'tt_tai_chinh': tt_tai_chinh,
         'tt_shop_performance': tt_shop_performance, 'tt_ads_gmvmax': tt_ads_gmvmax,
         'sp_don_hang': sp_don_hang, 'sp_tra_hang': sp_tra_hang, 'sp_income': sp_income,
         'sp_shop_stats': sp_shop_stats}


def chon_ky(page, san, entry, tu, den):
    """(Giữ cho tương thích) — các file đã có luồng riêng trong LUONG không dùng hàm này."""
    print('    (chưa có luồng riêng — chọn kỳ: %s → %s | HD: %s)'
          % (tu, den, entry['export'].get('chon_ky', '')))
    return False


def bam_nut_xuat(page, nut_text):
    """Bấm nút Xuất/Export theo CHỮ (bền hơn CSS selector). Trả True nếu bấm được."""
    for text in nut_text:
        try:
            loc = page.get_by_role('button', name=text, exact=False)
            if loc.count() > 0:
                loc.first.click(timeout=8000)
                return True
        except Exception:
            pass
        try:
            loc = page.get_by_text(text, exact=False)
            if loc.count() > 0:
                loc.first.click(timeout=8000)
                return True
        except Exception:
            pass
    return False


def tai_mot_file(ctx, san, entry, downloads, tu, den, anh_loi_dir):
    """Chạy luồng riêng của file (khoá "kieu" trong registry, hàm nằm trong LUONG).
    Trả (ok, thong_bao). File chưa có luồng: tuỳ chọn thì bỏ qua êm, bắt buộc thì báo lỗi."""
    kieu = entry.get('kieu')
    if entry.get('thu_cong'):
        # Chốt 18/11/2026: Shopee đòi mật khẩu ở mục Tài Chính (mở khoá hết hạn nhanh) nên
        # chủ shop TỰ tải file này và bỏ vào Drive; orchestrator sẽ lấy từ Drive.
        return True, '(chủ shop tự tải — orchestrator lấy từ Drive)'
    if kieu not in LUONG:
        if entry.get('bat_buoc'):
            return False, 'chưa có luồng tải tự động cho "%s"' % entry['mo_ta']
        return True, '(bỏ qua — chưa có luồng tự động, file tuỳ chọn)'
    page = ctx.new_page()
    page.set_viewport_size({'width': 1400, 'height': 900})
    try:
        last = None
        for lan in (1, 2):   # thử tối đa 2 lần: sàn đôi khi chậm/hiện hộp thoại bất chợt
            try:
                if kieu == 'tt_ads_gmvmax':
                    dest = LUONG[kieu](page, tu, den, downloads, entry)
                else:
                    dest = LUONG[kieu](page, tu, den, downloads)
                if la_trang_dang_nhap(page.url, san):
                    return False, 'MẤT ĐĂNG NHẬP %s (bị đẩy về %s)' % (san, page.url)
                return True, os.path.basename(dest)
            except Exception as e:
                last = e
                if 'SHOPEE_HOI_MAT_KHAU' in str(e):
                    return False, ('Shopee đòi MẬT KHẨU ở mục Tài Chính — chủ shop mở khoá: '
                                   'bấm đúp scripts/dang-nhap-tai-file.bat, vào Tài Chính > Doanh Thu, '
                                   'nhập mật khẩu, đóng cửa sổ')
                if la_trang_dang_nhap(page.url, san):
                    return False, 'MẤT ĐĂNG NHẬP %s (bị đẩy về %s)' % (san, page.url)
                try:
                    os.makedirs(anh_loi_dir, exist_ok=True)
                    page.screenshot(path=os.path.join(anh_loi_dir, '%s-lan%d.png' % (entry['id'], lan)))
                except Exception:
                    pass
        return False, 'lỗi khi tải "%s": %s' % (entry['mo_ta'], str(last)[:300])
    finally:
        try:
            page.close()
        except Exception:
            pass


def ky_tu_lich(lich):
    """Tính khoảng ngày mặc định cho lượt chạy.
    thang: 01 → hết tháng TRƯỚC (chạy đầu tháng/ sau ngày 20 của tháng kế).
    tuan:  Thứ 2 → Chủ nhật của TUẦN TRƯỚC."""
    import datetime
    today = datetime.date.today()
    if lich == 'thang':
        dau_thang_nay = today.replace(day=1)
        het_thang_truoc = dau_thang_nay - datetime.timedelta(days=1)
        tu = het_thang_truoc.replace(day=1)
        return tu, het_thang_truoc
    # tuần trước
    thu2_tuan_nay = today - datetime.timedelta(days=today.weekday())
    cn_tuan_truoc = thu2_tuan_nay - datetime.timedelta(days=1)
    thu2_tuan_truoc = cn_tuan_truoc - datetime.timedelta(days=6)
    return thu2_tuan_truoc, cn_tuan_truoc


def mo_dang_nhap(san):
    """Mở Chrome riêng, vào sẵn trang sàn để chủ shop đăng nhập 1 lần. san='ca-hai'
    mở cả TikTok lẫn Shopee ở 2 tab. Chủ shop đóng cửa sổ Chrome khi xong."""
    from playwright.sync_api import sync_playwright
    reg = doc_registry()
    urls = []
    for s_ in (['tiktok', 'shopee'] if san == 'ca-hai' else [san]):
        urls.append(next((e['export']['url'] for e in reg['files'] if e['san'] == s_),
                         'https://seller-vn.tiktok.com' if s_ == 'tiktok'
                         else 'https://banhang.shopee.vn'))
    if san == 'ca-hai':
        # tab 3: TikTok Affiliate — script KOC dùng cùng profile này (chốt 1/12/2026,
        # trước đây phải chạy riêng dang-nhap-koc.bat, dễ quên 1 trong 2)
        urls.append(AFFILIATE_URL)
    print('Mở Chrome RIÊNG của script để đăng nhập. Đăng nhập xong thì ĐÓNG cửa sổ Chrome.')
    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context(
            profile_dir(san), channel='chrome', headless=False, accept_downloads=True)
        for i, u in enumerate(urls):
            page = ctx.pages[0] if (i == 0 and ctx.pages) else ctx.new_page()
            # Không để 1 trang mở lỗi làm sập cả cửa sổ (1/12/2026: tab Affiliate hiện
            # about:blank — TikTok chuyển hướng nhiều lần, goto ném lỗi giữa chừng).
            try:
                page.goto(u, timeout=60000, wait_until='commit')
            except Exception as e:
                print('  (mở %s lỗi: %s — thử lại bằng cách khác)' % (u, str(e)[:80]))
                try:
                    page.evaluate("u => { window.location.href = u }", u)
                except Exception:
                    page.set_content(
                        '<h2 style="font-family:sans-serif">Dán địa chỉ này vào thanh địa chỉ '
                        'rồi đăng nhập:</h2><p style="font-size:18px"><a href="%s">%s</a></p>'
                        % (u, u))
        try:
            while ctx.pages:
                ctx.pages[0].wait_for_event('close', timeout=0)
        except Exception:
            pass
        try:
            ctx.close()
        except Exception:
            pass


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--lich', choices=['thang', 'tuan'])
    ap.add_argument('--downloads', help='thư mục nhận file tải')
    ap.add_argument('--login', choices=['tiktok', 'shopee', 'ca-hai'],
                    help='mở cửa sổ đăng nhập 1 lần cho sàn này rồi thoát')
    ap.add_argument('--chi', help='chỉ tải đúng 1 id trong registry (để test)')
    ap.add_argument('--kiem-phien', action='store_true',
                    help='chỉ kiểm Chrome riêng còn đăng nhập 3 trang không (rc=1 nếu mất)')
    ap.add_argument('--khong-telegram', action='store_true',
                    help='(đi kèm --kiem-phien) chỉ in ra, không gửi Telegram')
    args = ap.parse_args()

    if args.login:
        mo_dang_nhap(args.login)
        return 0

    if args.kiem_phien:
        print('Kiểm phiên đăng nhập Chrome riêng (%s):' % profile_dir())
        try:
            mat = kiem_phien(gui_telegram=not args.khong_telegram)
        except ChromeKhongMoDuoc as e:
            # KHÔNG phải mất đăng nhập — báo đúng bệnh, mã thoát 2 để phân biệt.
            print('✗ Không mở được Chrome riêng: %s' % e)
            if not args.khong_telegram:
                bao_telegram(tin_khong_mo_duoc_chrome(str(e)))
            return 2
        if mat:
            print('MẤT PHIÊN: %s' % ', '.join(TEN_SAN[x] for x in mat))
            return 1
        print('OK — cả 3 trang còn đăng nhập.')
        return 0

    if not (args.lich and args.downloads):
        ap.error('cần --lich và --downloads (hoặc --login / --kiem-phien)')

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print('Thiếu Playwright — chạy: py -m pip install playwright && py -m playwright install chromium')
        return 2

    downloads = os.path.expandvars(os.path.expanduser(args.downloads))
    os.makedirs(downloads, exist_ok=True)
    anh_loi_dir = os.path.join(downloads, '_loi')

    reg = doc_registry()
    jobs = [e for e in reg['files'] if e['lich'] == args.lich
            and (not args.chi or e['id'] == args.chi)]
    if not jobs:
        print('Không có mục nào khớp lịch=%s.' % args.lich)
        return 1

    tu, den = ky_tu_lich(args.lich)
    print('Tải lịch "%s", kỳ %s → %s, %d file.\n' % (args.lich, tu, den, len(jobs)))

    # gom theo sàn để mở mỗi profile 1 lần
    loi, xong = [], []
    with sync_playwright() as p:
        for san in sorted({e['san'] for e in jobs}):
            try:
                ctx = _mo_chrome_rieng_tai(p, san)
            except ChromeKhongMoDuoc as e:
                bao_telegram(tin_khong_mo_duoc_chrome(str(e)))
                return 2
            try:
                for entry in [e for e in jobs if e['san'] == san]:
                    print('• %s' % entry['mo_ta'])
                    ok, msg = tai_mot_file(ctx, san, entry, downloads, tu, den, anh_loi_dir)
                    if ok:
                        print('    ✓ %s' % msg)
                        xong.append(entry['mo_ta'])
                    else:
                        print('    ✗ %s' % msg)
                        if 'MẤT ĐĂNG NHẬP' in msg:
                            bao_telegram('Tải file Sổ Vận Hành dừng: %s.\n' % msg
                                         + tin_mat_dang_nhap([san]))
                            # Sửa 11/12/2026: trước đây không ghi vào `loi` → rc=0 dù tải
                            # 0 file → chay_tai_file đánh dấu "đã tải" → T11/2026 kẹt.
                            loi.append('%s: %s' % (entry['mo_ta'], msg))
                            # mất đăng nhập 1 sàn thì bỏ nốt file của sàn đó
                            break
                        if entry.get('bat_buoc'):
                            loi.append('%s: %s' % (entry['mo_ta'], msg))
            finally:
                ctx.close()

    print('\nXong %d file. Lỗi %d.' % (len(xong), len(loi)))
    if loi:
        bao_telegram('⚠ Tải file Sổ Vận Hành (%s) lỗi:\n- %s'
                     % (args.lich, '\n- '.join(loi)))
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
