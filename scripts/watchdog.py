# -*- coding: utf-8 -*-
r"""Cho canh he thong - 0 token AI (chot 21/11/2026, sau su co mat dien 20/11).

Chay bang Windows Task Scheduler (`Claude - Watchdog`): 30 phut/lan + khi PC khoi dong.
KHONG can Claude, KHONG can Chrome -> mat dien / Claude loi / Chrome ket approval van
tu bao duoc cho chu shop, khong can ai vao kiem tra tung truong hop.

Kiem:
  1. review-return-check: lan chay `ok` gan nhat > 14h (task 08:00/20:00 bi ket Chrome
     approval -> status blocked mai) -> bao Telegram.
  2. Phieu gui bu (`resend_cases`) dang mo (collecting/verifying) im > 3h -> bao Telegram
     (moi phieu toi da 1 lan / 6h) de chu shop khong phai tu di tim phieu bi ket.
  3. Phieu `wait_approve_1/2` cho anh duyet > 1h -> nhac (1 lan / 3h).
  4. --boot: PC vua khoi dong lai -> bao 1 dong "PC vua bat lai ...".
  5. Phien TikTok Seller (tu 17/12/2026 o Chrome VANG, truoc do Chrome Minh) tu het han DUNG 7 NGAY sau lan dang nhap gan nhat
     (doi chieu co 28/10, 4/11, 18/11, 25/11, 3/12/2026 - chot 04/12/2026). Hay roi vao nua dem
     -> CSKH TikTok chet ca dem + luot quet 08:00 bi chan. Nhac truoc qua Telegram (chi gio
     08-21h): 1 lan khi con <= 36h, 1 lan khi con <= 6h, de chu shop dang nhap lai luc tien.
     Moc dang nhap = lan cuoi con thay dang xuat (mtime co tiktok-logout-alert-*.flag), hoac
     `python scripts/watchdog.py --tiktok-login` neu chu shop chu dong dang nhap lai som.
  6. (28/12/2026) Tin gop moi sang 08:30-12:00: phieu gui bu dang cho anh > 24h (truoc do 4 phieu nam im 3-4 ngay khong ai nhac).
  7. (28/12/2026) Don giao thieu co yeu cau tra hang dang mo, han san (`han=` o dong co) con <= 24h -> nhac 1 lan, gio 08-21h.
  8. (31/12/2026) Luot CSKH inbox ngung chay (im > 60 phut ban ngay/toi, > 150 phut ban dem) -> bao Telegram, toi da 3 gio/lan;
     chay lai thi bao 1 dong. Xem cskh_heartbeat().
  9. (31/12/2026) Tin tong hop "tin em chua tu tra loi" luc 23:30 (thay task AI cskh-unanswered-daily-summary). Xem unanswered_summary().
Thu khong gui that, khong ghi trang thai: `python scripts/watchdog.py --dry-run` (them --digest de xem tin sang bat ky luc nao,
--summary de xem tin 23:30).
Telegram: ~/.config/telegram/credentials.json (ngoai repo). Chua co -> chi ghi log.
Trang thai chong bao trung: C:/sokho/resend-data\watchdog_state.json (ngoai git).
"""
import glob, gzip, json, os, re, sys, urllib.request, urllib.parse, datetime as dt

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SB = 'https://dyvublxyrldmmnsrfvpz.supabase.co/rest/v1'
STATE = r'C:/sokho/resend-data\watchdog_state.json'
KEY = re.search(r'eyJ[A-Za-z0-9_.-]+', open(os.path.join(ROOT, 'init.js'), encoding='utf8').read()).group(0)
NOW = dt.datetime.now(dt.timezone.utc)


def get(path):
    # doc nen (24/12/2026): giam dung luong tai tu Supabase, ket qua khong doi
    req = urllib.request.Request(SB + '/' + path, headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
                                                           'Accept-Encoding': 'gzip'})
    with urllib.request.urlopen(req, timeout=30) as r:
        b = r.read()
        if r.headers.get('Content-Encoding') == 'gzip':
            b = gzip.decompress(b)
    return json.loads(b.decode('utf-8'))


def ts(s):
    return dt.datetime.fromisoformat(s.replace('Z', '+00:00'))


def hours(s):
    return (NOW - ts(s)).total_seconds() / 3600


DRY = '--dry-run' in sys.argv


def tg(text):
    """Gui Telegram, tra ve True khi gui duoc."""
    ok = False
    try:
        if DRY:
            raise RuntimeError('dry-run, khong gui')
        c = json.load(open(os.path.expanduser('~/.config/telegram/credentials.json')))
        data = urllib.parse.urlencode({'chat_id': c['chat_id'], 'text': text}).encode('utf8')
        urllib.request.urlopen('https://api.telegram.org/bot%s/sendMessage' % c['bot_token'], data, timeout=30)
        ok = True
    except Exception as e:
        print('[Telegram loi/chua cau hinh]', e)
    try:
        print(text)
    except Exception:   # console cp1252 khong in duoc tieng Viet -> khong duoc lam hong buoc ghi trang thai
        print(text.encode('ascii', 'replace').decode())
    return ok


def load_state():
    try:
        return json.load(open(STATE, encoding='utf8'))
    except Exception:
        return {}


def due(state, key, every_h):
    t = state.get(key)
    return not t or hours(t) >= every_h


TIKTOK_SESSION_DAYS = 7
FLAG_GLOB = r'C:/sokho/cskh-log/tiktok-logout-alert-*.flag'


def tiktok_login_at(st):
    """Moc dang nhap TikTok gan nhat (UTC): moc moi hon giua co dang xuat va --tiktok-login."""
    cands = []
    flags = glob.glob(FLAG_GLOB)
    if flags:
        cands.append(dt.datetime.fromtimestamp(max(os.path.getmtime(f) for f in flags), dt.timezone.utc))
    if st.get('tiktok_login_at'):
        cands.append(ts(st['tiktok_login_at']))
    return max(cands) if cands else None


def tiktok_session(st, now_iso):
    login = tiktok_login_at(st)
    if not login:
        return
    expiry = login + dt.timedelta(days=TIKTOK_SESSION_DAYS)
    left = (expiry - NOW).total_seconds() / 3600
    print('TikTok: dang nhap ~%s, het han ~%s (con %.1f gio)' % (
        login.astimezone().strftime('%H:%M %d/%m'), expiry.astimezone().strftime('%H:%M %d/%m'), left))
    if left <= 0 or not (8 <= dt.datetime.now().hour < 21):
        return   # da het han -> task CSKH tu bao "dang xuat"; ban dem khong nhac
    tag = login.isoformat()
    for limit, key in ((6, 'tt_warn6'), (36, 'tt_warn36')):
        if left <= limit:
            if st.get(key) != tag:
                tg('Phiên TikTok Seller trên Chrome vàng (SOME.TIME) sẽ tự hết hạn khoảng %s (còn ~%d giờ). '
                   'Anh đăng xuất rồi đăng nhập lại TikTok Seller trên Chrome vàng (SOME.TIME) vào lúc tiện trong ngày, '
                   'để phiên không chết giữa đêm. Đăng nhập xong bấm đúp "Da dang nhap lai TikTok.bat" '
                   'trên Desktop để em tính lại mốc 7 ngày.'
                   % (expiry.astimezone().strftime('%H:%M ngày %d/%m'), left))
                st[key] = tag
                if limit == 6:
                    st['tt_warn36'] = tag
            break


OWNER_WAIT_H = 24
STEP_RE = re.compile(r'^\s*▸\s*(\d\d)/(\d\d) (\d\d):(\d\d)\s*·\s*\[([^\]]+)\]\s*(.*)$')
HAN_RE = re.compile(r'\bhan=(\d\d)/(\d\d)(?: (\d\d):(\d\d))?')


def local_dt(d, m, hh, mm):
    """DD/MM HH:MM gio may (Viet Nam) -> datetime. Ghi chu khong co nam: roi vao tuong lai xa thi la nam truoc."""
    now = dt.datetime.now()
    t = dt.datetime(now.year, int(m), int(d), int(hh), int(mm))
    if t - now > dt.timedelta(days=180):
        t = t.replace(year=now.year - 1)
    elif now - t > dt.timedelta(days=180):
        t = t.replace(year=now.year + 1)
    return t


def owner_wait(r):
    """(so gio dang cho anh, vuong gi) hoac None. Tinh tu dong [cho anh] DAU TIEN cua chuoi cuoi: task ghi lai moi luot van dem dung."""
    steps = [m.groups() for m in map(STEP_RE.match, (r.get('owner_note') or '').split('\n')) if m]
    run = []
    for s in reversed(steps):
        if s[4] != 'chờ anh':
            break
        run.append(s)
    if run:
        since = min(local_dt(*s[:4]) for s in run)
        h = (dt.datetime.now() - since).total_seconds() / 3600
    elif r['status'] in ('stalled', 'wait_approve_1', 'wait_approve_2'):
        h = hours(r['updated_at'])
    else:
        return None
    why = r.get('stall_reason') or r.get('last_error') or (run[0][5] if run else r['status'])
    return h, why if len(why) <= 110 else why[:107] + '...'


def open_deadlines(note):
    """Han san cua cac yeu cau tra hang con mo (dong ⚑ sau thang dong truoc cung yc + mo)."""
    last = {}
    for l in (note or '').split('\n'):
        if l.strip().startswith('⚑') and 'tt=' in l:
            yc, mo = re.search(r'\byc=(\S+)', l), re.search(r'\bmo=(\S+)', l)
            last[(yc and yc.group(1), mo and mo.group(1))] = l
    out = []
    for l in last.values():
        m = HAN_RE.search(l)
        if m and re.search(r'\btt=mo\b', l):
            d, mth, hh, mm = m.groups()
            out.append(local_dt(d, mth, hh or 23, mm or 59))
    return out


def resend_reminders(st):
    now = dt.datetime.now()
    cases = get('resend_cases?select=id,handle,platform,orig_order_code,status,item_summary,stall_reason,last_error,owner_note,updated_at'
                '&status=in.(collecting,verifying,approved,wait_approve_1,wait_approve_2,stalled)&order=id')
    rets = get('cskh_returns?select=customer,platform,order_code,message_note&shop_error_kind=eq.giao_thieu&acked_at=is.null&message_note=like.*han=*')
    dls = {}   # ma don -> (san, khach, han)
    for r in [(c['platform'], c['handle'], c['orig_order_code'], c['owner_note']) for c in cases] + \
             [(c['platform'], c['customer'], c['order_code'], c['message_note']) for c in rets]:
        for han in open_deadlines(r[3]):
            dls[r[2]] = (r[0], r[1], han)

    # 7. han san con <= 24h
    if 8 <= now.hour < 21:
        for code, (plat, who, han) in dls.items():
            left = (han - now).total_seconds() / 3600
            k = 'han%s_%s' % (code, han.strftime('%m%d%H%M'))
            if 0 < left <= 24 and not st.get(k):
                if tg('⏰ %s %s (đơn %s): khách trả hàng vì giao thiếu, sàn chờ shop phản hồi trước %s (còn ~%d giờ). Anh vào trang Trả hàng xử lý giúp.'
                      % (plat, who, code, han.strftime('%H:%M %d/%m'), left)):
                    st[k] = NOW.isoformat()

    # 6. tin gop moi sang
    force = '--digest' in sys.argv
    today = now.strftime('%Y-%m-%d')
    if not force and (st.get('digest_date') == today or not (now.hour * 60 + now.minute >= 510 and now.hour < 12)):
        return
    lines, seen = [], set()
    for c in cases:
        w = owner_wait(c)
        if w and w[0] >= OWNER_WAIT_H:
            seen.add(c['orig_order_code'])
            lines.append('• %s (%s), chờ %d ngày: %s' % (c['handle'], c['platform'], max(1, round(w[0] / 24)), w[1]))
    for code, (plat, who, han) in dls.items():
        if code not in seen and dt.timedelta(0) < now - han < dt.timedelta(days=7):
            lines.append('• %s (%s): đã quá hạn sàn %s mà sổ vẫn ghi yêu cầu còn mở' % (who, plat, han.strftime('%d/%m')))
    if not lines or tg('Phiếu gửi bù đang chờ anh quá 24 giờ (%d):\n%s\nXem ở tab Hậu mãi trên Sổ Vận Hành.' % (len(lines), '\n'.join(lines))):
        st['digest_date'] = today


CSKH_LOG = r'C:/sokho/cskh-log'
NHOM = [('khieu_nai', 'Khiếu nại'), ('doi_tra', 'Đổi/trả hàng'), ('sau_mua', 'Hỏi sau khi mua'),
        ('logistics', 'Vận chuyển/giao hàng'), ('ton_kho', 'Hỏi còn hàng'), ('gia_khuyen_mai', 'Giá/khuyến mãi'),
        ('koc_affiliate', 'KOC/hợp tác'), ('khac', 'Khác')]


def cskh_heartbeat(st):
    """8. (31/12/2026, chu shop: "lam ngay" truoc ky nghi 1/1) Luot CSKH inbox ngung chay -> bao Telegram.
    Moi luot CSKH (ca khi inbox trong) deu ghi lai sapo-shopee-last-check.txt / shopee-captcha-state.txt / nhat ky ngay,
    nen file moi nhat trong 3 loai do = lan cuoi 1 luot CSKH chay duoc toi phan Shopee. Khong ton token.
    Nguong: 9h-1h sang (20 va 15 phut/lan) im > 60 phut; 1h-9h (1 gio/lan) im > 150 phut. Nhac lai toi da 3 gio/lan.
    1h-7h khong gui (de sang bao), chay lai duoc thi bao 1 dong."""
    files = [os.path.join(CSKH_LOG, 'sapo-shopee-last-check.txt'), os.path.join(CSKH_LOG, 'shopee-captcha-state.txt')]
    files += glob.glob(os.path.join(CSKH_LOG, '20??-??-??.jsonl'))
    mt = [os.path.getmtime(f) for f in files if os.path.exists(f)]
    if not mt:
        return
    now = dt.datetime.now()
    last = dt.datetime.fromtimestamp(max(mt))
    quiet = (now - last).total_seconds() / 60
    limit = 150 if 1 <= now.hour < 9 else 60
    if now.hour == 9 and quiet < 150:      # vua chuyen tu khung dem 1 gio/lan sang khung ngay
        limit = 150
    print('CSKH: luot gan nhat %s (im %d phut, nguong %d)' % (last.strftime('%H:%M %d/%m'), quiet, limit))
    if quiet <= limit:
        if st.get('cskh_down'):
            if tg('✅ CSKH tự động đã chạy lại (lượt gần nhất %s).' % last.strftime('%H:%M %d/%m')):
                st.pop('cskh_down', None)
        return
    if 1 <= now.hour < 7 or not due(st, 'cskh_down', 3):
        return
    try:
        import subprocess
        out = subprocess.run(['tasklist', '/FI', 'IMAGENAME eq claude.exe', '/NH'], capture_output=True, text=True,
                             timeout=20, creationflags=0x08000000).stdout
        app = 'app Claude ĐANG mở' if 'claude.exe' in out.lower() else 'app Claude KHÔNG chạy trên PC (mở lại app là task tự chạy bù)'
    except Exception:
        app = 'chưa kiểm được app Claude'
    if tg('⚠️ CSKH tự động đã ngừng %d giờ %d phút: lượt gần nhất chạy xong lúc %s, từ đó chưa trả lời khách nào. '
          'Tình trạng: %s. Nếu app đang mở thì thường là: hết hạn mức tuần, Claude bị đăng xuất, hoặc Chrome hỏi quyền. '
          'Anh mở app Claude trên PC xem lượt "CSKH inbox" mới nhất báo gì.'
          % (quiet // 60, quiet % 60, last.strftime('%H:%M %d/%m'), app)):
        st['cskh_down'] = NOW.isoformat()


def unanswered_summary(st):
    """9. (31/12/2026) Tin tong hop "tin em chua tu tra loi" 23:30, thay task AI `cskh-unanswered-daily-summary`
    (5 dem 26-30/12 deu bi ngat giua chung vi cho duyet lenh, chu shop khong nhan duoc tin nao). Chi doc file nhat ky, 0 token.
    Thu: python scripts/watchdog.py --dry-run --summary
    Gui LAI tin cua mot ngay cu (02/01/2027, chu shop hoi lai tin 1/1 khi dang o may Mac):
        python scripts/watchdog.py --summary=2027-01-01      (gui that, khong doi 23:30, khong ghi trang thai)"""
    now = dt.datetime.now()
    force = any(a.startswith('--summary') for a in sys.argv)
    day = now.strftime('%Y-%m-%d')
    for a in sys.argv:
        if a.startswith('--summary=') and re.match(r'^\d{4}-\d{2}-\d{2}$', a[10:]):
            day = a[10:]
            now = dt.datetime.strptime(day, '%Y-%m-%d')
    if not force and (st.get('summary_date') == day or not (now.hour == 23 and now.minute >= 30)):
        return
    rows = {}
    path = os.path.join(CSKH_LOG, day + '.jsonl')
    if os.path.exists(path):
        for line in open(path, encoding='utf8', errors='replace'):
            try:
                r = json.loads(line)
            except Exception:
                continue
            key = (r.get('platform', ''), re.sub(r'[^a-z0-9]', '', str(r.get('user', '')).lower()))
            if key in rows:
                r['_n'] = rows[key].get('_n', 1) + 1
            rows[key] = r      # giu tin cuoi cua moi khach
    if not rows:
        ok = tg('📭 %s: hôm nay không có tin nhắn nào em bỏ qua.' % now.strftime('%d/%m'))
    else:
        tt = sum(1 for k in rows if k[0] == 'tiktok')
        parts = ['📝 Tin nhắn em chưa tự trả lời — %s\nTổng: %d khách (TikTok %d · Shopee %d)'
                 % (now.strftime('%d/%m'), len(rows), tt, len(rows) - tt)]
        known = [k for k, _ in NHOM]
        for cat, name in NHOM:
            rs = [r for r in rows.values() if (r.get('category') if r.get('category') in known else 'khac') == cat]
            if not rs:
                continue
            parts.append('\n%s (%d):' % (name, len(rs)))
            for r in rs:
                msg = str(r.get('last_msg', ''))
                parts.append('• [%s] %s%s: "%s"\n  ↳ %s' % (
                    'TT' if r.get('platform') == 'tiktok' else 'SP', r.get('user', '?'),
                    ' (nhắn %d lần)' % r['_n'] if r.get('_n') else '',
                    msg if len(msg) <= 120 else msg[:117] + '...', str(r.get('context', ''))[:260]))
        chunks, cur = [], ''      # Telegram gioi han 4096 ky tu/tin
        for p in parts:
            if cur and len(cur) + len(p) + 1 > 3800:
                chunks.append(cur)
                cur = ''
            cur = (cur + '\n' + p) if cur else p.lstrip('\n')
        chunks.append(cur)
        ok = all([tg(c) for c in chunks if c.strip()])
    if ok and not force:
        st['summary_date'] = day


def main():
    st = load_state()
    now_iso = NOW.isoformat()

    # 8 + 9 chay TRUOC cac muc can Supabase, va ghi trang thai ngay: Supabase loi cung khong lam mat canh bao CSKH.
    if '--tiktok-login' not in sys.argv:
        for fn in (cskh_heartbeat, unanswered_summary):
            try:
                fn(st)
            except Exception as e:
                print('[%s loi]' % fn.__name__, repr(e))
        if not DRY:
            os.makedirs(os.path.dirname(STATE), exist_ok=True)
            json.dump(st, open(STATE, 'w', encoding='utf8'))

    if '--tiktok-login' in sys.argv:
        st['tiktok_login_at'] = now_iso
        os.makedirs(os.path.dirname(STATE), exist_ok=True)
        json.dump(st, open(STATE, 'w', encoding='utf8'))
        print('Da ghi moc dang nhap TikTok: %s. Se nhac lai truoc khi het han (7 ngay).'
              % dt.datetime.now().strftime('%H:%M %d/%m'))
        return

    if '--boot' in sys.argv:
        tg('PC vừa khởi động lại lúc %s. Các task sẽ tự chạy bù; em sẽ báo nếu có việc bị lỡ.'
           % dt.datetime.now().strftime('%H:%M %d/%m'))

    # 1. review-return-check
    runs = get('cskh_run_log?select=ran_at,status,note&order=ran_at.desc&limit=30')
    last_ok = next((r for r in runs if r['status'] == 'ok'), None)
    age = hours(last_ok['ran_at']) if last_ok else 999
    if age > 14 and due(st, 'review', 6):
        why = runs[0]['note'][:120] if runs else 'chưa có log'
        tg('⚠️ Quét đánh giá/trả hàng đã %d giờ chưa chạy được lượt nào thành công. Lượt gần nhất: %s. '
           'Anh/em cần chạy bù tay.' % (age, why))
        st['review'] = now_iso

    # 2 + 3. Phieu gui bu
    rows = get('resend_cases?select=id,handle,platform,status,updated_at&status=in.(collecting,verifying,wait_approve_1,wait_approve_2,stalled)')
    # Chốt 21/11/2026: chủ shop KHÔNG muốn báo Telegram cho phiếu đứng im / chờ duyệt (rối) — các phiếu này
    # hiện thẳng trên Sổ Vận Hành (tab Hậu mãi) kèm "thiếu gì / khách chưa phản hồi". Bật lại bằng --resend-telegram.
    for r in (rows if '--resend-telegram' in sys.argv else []):
        h = hours(r['updated_at'])
        k = 'resend%s' % r['id']
        if r['status'] in ('collecting', 'verifying', 'stalled') and h > 3 and due(st, k, 6):
            tg('⚠️ Phiếu gửi bù #%s %s (%s) đang "%s" và đứng im %d giờ. Cần xem khách đã trả lời chưa / còn thiếu SĐT-địa chỉ không.'
               % (r['id'], r['handle'], r['platform'], r['status'], h))
            st[k] = now_iso
        elif r['status'].startswith('wait_approve') and h > 1 and due(st, k, 3):
            tg('Phiếu gửi bù #%s %s đang chờ anh duyệt (%s) từ %d giờ trước, xem tab Hậu mãi trên Sổ Vận Hành.'
               % (r['id'], r['handle'], r['status'], h))
            st[k] = now_iso

    # 5. Phien TikTok Seller sap het han (7 ngay sau lan dang nhap gan nhat)
    try:
        tiktok_session(st, now_iso)
    except Exception as e:
        print('[tiktok_session loi]', e)

    # 6 + 7. Phieu gui bu cho anh + han san cua don giao thieu
    try:
        resend_reminders(st)
    except Exception as e:
        print('[resend_reminders loi]', repr(e))

    if DRY:
        return
    os.makedirs(os.path.dirname(STATE), exist_ok=True)
    json.dump(st, open(STATE, 'w', encoding='utf8'))


if __name__ == '__main__':
    main()
