# Tai clip GOC (khong nen) len BAN NHAP cua TikTok Studio / Shopee Video bang Chrome rieng cho script.
# CHI luu nhap, khong bao gio bam Dang. Sua mo ta, bia, san pham, nhac roi dang: lam tiep bang Claude in Chrome.
# Ly do co script nay: cong cu file_upload cua Claude in Chrome gioi han 10MB -> phai nen -> clip mo (su co 17/12/2026).
# Dung: python tai_nhap.py tiktok|shopee <duong dan clip> [mo ta / tieu de]
import os, re, sys, tempfile
import chung  # noqa: F401  (dat UTF-8 cho man hinh)
from playwright.sync_api import sync_playwright
PROFILE = os.environ.get('KOC_PROFILE_DIR', r'C:\Users\Admin\koc-chrome-profile')
san, clip = sys.argv[1], os.path.abspath(sys.argv[2]); mo_ta = sys.argv[3] if len(sys.argv) > 3 else ''
if san not in ('tiktok', 'shopee') or not os.path.exists(clip):
    sys.exit('Sai tham so hoac khong thay file: ' + clip)
URL = {'tiktok': 'https://www.tiktok.com/tiktokstudio/upload', 'shopee': 'https://banhang.shopee.vn/creator-center/video-upload/upload'}[san]
NHAP = {'tiktok': 'https://www.tiktok.com/tiktokstudio/content?tab=draft', 'shopee': 'https://banhang.shopee.vn/creator-center/video-upload/manage/draft'}[san]
anh = os.path.join(tempfile.gettempdir(), f'tai_nhap_{san}.png')

with sync_playwright() as p:
    try:
        c = p.chromium.launch_persistent_context(PROFILE, channel='chrome', headless=True, locale='vi-VN', viewport={'width': 1500, 'height': 1000},
                                                 args=['--disable-blink-features=AutomationControlled'])
    except Exception as e:
        sys.exit(f'Khong mo duoc Chrome rieng (script khac dang dung profile?): {str(e)[:200]}')
    g = c.new_page()

    def dung_lai(ly_do):
        e = anh.replace('.png', '_loi.png'); g.screenshot(path=e); c.close(); sys.exit(f'DUNG: {ly_do}. Anh man hinh: {e}')

    def so_nhap():
        g.goto(NHAP, wait_until='domcontentloaded', timeout=60000); g.wait_for_timeout(8000)
        m = re.search(r'Bản nháp\s*\(?(\d+)\)?', g.inner_text('body')); return int(m.group(1)) if m else 0

    truoc = so_nhap()
    g.goto(URL, wait_until='domcontentloaded', timeout=60000); g.wait_for_timeout(8000)
    if 'login' in g.url or g.locator('input[type=password]').count() or not g.locator('input[type=file]').count():
        dung_lai('Chrome rieng chua dang nhap, chu shop bam dup scripts/dang-nhap-tai-file.bat')
    g.locator('input[type=file]').first.set_input_files(clip)
    nut = g.get_by_role('button', name=re.compile(r'^(Lưu bản nháp|Lưu nháp|Save draft)$'))

    def bam_duoc():   # Shopee khoa nut bang class, khong bang thuoc tinh disabled
        return nut.first.is_enabled() and 'disabled' not in (nut.first.get_attribute('class') or '')

    def dong_hop():   # hop gioi thieu che trang; Huy = KHONG tu bat cai dat kiem tra tu dong cua tai khoan
        for ten in (r'^(Hủy|Cancel)$', r'^(Đã hiểu|Got it)$'):
            n = g.locator('[role=dialog], .TUXModal, .react-joyride__tooltip').get_by_role('button', name=re.compile(ten))
            if n.count() and n.first.is_visible():
                n.first.click(); g.wait_for_timeout(800)

    g.wait_for_timeout(5000)                 # cho dong tien do kip hien, khong thi tuong la da xong
    for _ in range(120):
        dong_hop()
        xong = (g.get_by_text(re.compile(r'(Đã tải lên|Uploaded)')).count() if san == 'tiktok'
                else not g.get_by_text(re.compile(r'Đang tải \(')).count())   # Shopee: het dong 'Dang tai (x / y MB)'
        if xong and nut.count() and bam_duoc(): break
        g.wait_for_timeout(2000)
    else:
        dung_lai('khong thay trang thai tai xong / nut Luu ban nhap')
    if mo_ta:
        o = g.locator('[contenteditable=true], textarea').first
        o.click(); g.keyboard.press('Control+A'); g.keyboard.press('Delete'); g.keyboard.type(mo_ta, delay=15); g.wait_for_timeout(1500)
        g.keyboard.press('End'); g.keyboard.type(' '); g.wait_for_timeout(500)
    for _ in range(60):                      # nut bi khoa khi clip con dang xu ly
        if bam_duoc(): break
        g.wait_for_timeout(2000)
    g.screenshot(path=anh)
    nut.first.click(); g.wait_for_timeout(8000); g.screenshot(path=anh.replace('.png', '_sau_luu.png'))
    print('Sau khi bam luu:', g.url.split('?')[0])
    sau = so_nhap()
    if sau <= truoc:
        dung_lai(f'da bam Luu ban nhap nhung danh sach nhap khong tang ({truoc} -> {sau})')
    g.screenshot(path=anh.replace('.png', '_nhap.png')); c.close()
    print(f'OK nhap {san}: {truoc} -> {sau}. Anh form: {anh} | anh danh sach: {anh.replace(".png", "_nhap.png")}')
