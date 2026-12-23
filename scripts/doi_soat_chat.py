# -*- coding: utf-8 -*-
"""Đối soát nguồn CHAT cho tab Hậu mãi (chốt 22/11/2026).

Vì sao có script này: lượt CSKH inbox ghi MỌI cuộc chat vào nhật ký C:\\sokho\\cskh-log\\*.jsonl,
nhưng việc đẩy case lên Sổ Vận Hành (bảng cskh_chat_errors) là 1 bước riêng và hay bị bỏ qua khi
task chưa chắc đó là lỗi shop. Rà 22/11: từ 17/11 lọt ít nhất 4 khách báo rách / giao nhầm.

Script KHÔNG mở trình duyệt, KHÔNG tốn token, KHÔNG nhắn khách, KHÔNG gửi Telegram, KHÔNG quy lỗi.
Nó chỉ: đọc nhật ký -> khách nào báo hàng lỗi / giao nhầm mà chưa có trên sổ thì thêm 1 thẻ vào khu
Chat, để chủ shop tự xem rồi bấm "Ghi Sổ Kho: lỗi kho / lỗi sản phẩm" hoặc "Xong".

Giao THIẾU không thuộc script này (đi luồng gửi bù - resend_cases).

Chạy tay:
    python scripts/doi_soat_chat.py --dry-run          # chỉ in ra, không ghi
    python scripts/doi_soat_chat.py                    # ghi thật
    python scripts/doi_soat_chat.py --days 14          # nhìn lại bao nhiêu ngày nhật ký (mặc định 7)
Chi tiết: .claude/shared/hau-mai-so-van-hanh.md

Phần 2 - TỰ ĐIỀN MÃ (chốt 04/12/2026): thẻ nào trên sổ thiếu mã đơn / mã vận đơn thì script tự tra
(nhật ký chat + Sapo) rồi điền, để chủ shop không phải tự đi tìm mã. Xem fill_codes() bên dưới.
"""
import argparse, datetime as dt, glob, gzip, io, json, os, re, subprocess, sys, urllib.error, urllib.parse, urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOG_DIR = os.environ.get('CSKH_LOG_DIR', r'C:\sokho\cskh-log')

# Chỉ xét các loại hội thoại sau mua. tu_van_size / ton_kho / koc... không thể là báo lỗi hàng.
CATEGORIES = {'khieu_nai', 'doi_tra', 'hau_mai', 'sau_mua'}

W = r'(?<![0-9A-Za-zÀ-ỹ])'   # ranh giới từ tiếng Việt (\b không hiểu dấu)
E = r'(?![0-9A-Za-zÀ-ỹ])'
# Lỗi SẢN PHẨM: khách tả hàng hỏng
RE_SP = re.compile(W + r'(rách|thủng|lủng|bung chỉ|tuột chỉ|sứt chỉ|đứt chỉ|bục chỉ|hàng lỗi|bị lỗi|lỗi vải|lỗi đường may|'
                       r'bẩn|vết bẩn|vết ố|bị ố|phai màu|ra màu|loang màu|hỏng khoá|hỏng khóa|đứt dây|mốc)' + E, re.I)
# Lỗi KHO: giao nhầm mẫu / màu / size
RE_KHO = re.compile(W + r'((giao|gửi|ship|đóng|nhận)( cho)?( em| e| mình| m| tôi| t)? (nhầm|sai|lộn)|nhầm mẫu|nhầm màu|nhầm hàng|'
                        r'sai mẫu|sai màu|sai hàng|không đúng mẫu|không đúng màu|ko đúng mẫu|k đúng mẫu|khác mẫu|mà lại giao|mà giao)' + E, re.I)
# Khách TỰ đặt nhầm thì không phải lỗi shop -> không lên sổ theo đường này
RE_SELF = re.compile(W + r'(đặt|mua|chọn|bấm|ấn|order) (nhầm|sai|lộn)' + E, re.I)
RE_ORDER = [re.compile(r'(?<!\d)(5\d{17})(?!\d)'),                     # TikTok
            re.compile(r'(?<![0-9A-Z])(2\d{5}[0-9A-Z]{8})(?![0-9A-Z])')]  # Shopee
RE_PHONE = re.compile(r'(?<!\d)(0|\+84)\d{8,10}(?!\d)')

CHAT_URL = {'tiktok': 'https://seller-vn.tiktok.com/chat/inbox/current?shop_region=VN',
            'shopee': 'https://banhang.shopee.vn/webchat/conversations'}
NEW_COLS = ('case_type', 'progress_note', 'needs_action', 'action_type')


def sb_conf():
    # anon key đã nằm công khai trong init.js (web tĩnh) - đọc lại từ đó, không chép thêm chỗ nào khác
    src = io.open(os.path.join(REPO, 'init.js'), encoding='utf-8').read()
    url = re.search(r"SUPABASE_URL\s*=\s*'([^']+)'", src).group(1)
    key = re.search(r"SUPABASE_ANON_KEY\s*=\s*'([^']+)'", src).group(1)
    return url.rstrip('/') + '/rest/v1/', key


def sb(method, path, body=None):
    url, key = sb_conf()
    # Accept-Encoding gzip (24/12/2026): giảm dung lượng tải từ Supabase, kết quả không đổi
    h = {'apikey': key, 'Authorization': 'Bearer ' + key, 'Content-Type': 'application/json', 'Accept-Encoding': 'gzip'}
    if method == 'POST':
        h['Prefer'] = 'return=representation'
    data = json.dumps(body).encode('utf-8') if body is not None else None
    req = urllib.request.Request(url + path, data=data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            b = r.read()
            if r.headers.get('Content-Encoding') == 'gzip':
                b = gzip.decompress(b)
            t = b.decode('utf-8')
            return json.loads(t) if t else None
    except urllib.error.HTTPError as e:
        b = e.read()
        if e.headers.get('Content-Encoding') == 'gzip':
            b = gzip.decompress(b)
        raise RuntimeError('%s %s' % (e.code, b.decode('utf-8', 'replace')[:400]))


def norm(u):
    return re.sub(r'\s+', '', str(u or '')).lstrip('@').lower()


def read_log(days):
    """-> {(platform, user): [dòng nhật ký có báo lỗi, cũ -> mới]}"""
    since = (dt.date.today() - dt.timedelta(days=days)).isoformat()
    out = {}
    for f in sorted(glob.glob(os.path.join(LOG_DIR, '20??-??-??.jsonl'))):
        day = os.path.basename(f)[:10]
        if day < since:
            continue
        with io.open(f, encoding='utf-8', errors='replace') as fh:
            for line in fh:
                line = line.strip()
                if not line:
                    continue
                try:
                    d = json.loads(line)
                except ValueError:
                    continue            # dòng hỏng thì bỏ qua, không làm chết cả lượt
                if not isinstance(d, dict) or d.get('category') not in CATEGORIES:
                    continue
                plat, user = str(d.get('platform') or '').lower(), norm(d.get('user'))
                if plat not in CHAT_URL or not user:
                    continue
                msg, ctx = str(d.get('last_msg') or ''), str(d.get('context') or '')
                both = msg + ' ' + ctx
                kho, sp = RE_KHO.search(both), RE_SP.search(both)
                if kho and not sp and RE_SELF.search(both):
                    kho = None
                if not (kho or sp):
                    continue
                order = ''
                for rx in RE_ORDER:
                    m = rx.search(both)
                    if m:
                        order = m.group(1)
                        break
                out.setdefault((plat, user), []).append({
                    'day': day, 'time': str(d.get('time') or ''), 'user_raw': str(d.get('user') or ''),
                    'msg': msg, 'ctx': ctx, 'order': order,
                    'claim': 'giao_nham' if kho else 'san_pham_loi',
                    'photo': bool(re.search(r'ảnh|video|hình', both, re.I)) and not re.search(r'chưa có ảnh|xin ảnh|chưa gửi ảnh', both, re.I)})
    return out


def known():
    """Khách / đơn đã có mặt trên sổ (cả 3 nguồn + gửi bù) -> không thêm lần nữa, tránh 1 việc hiện 2 nơi."""
    # GIẢM TẢI SUPABASE (chủ shop chốt 24/12/2026): trước đây đọc select=* của 60 ngày, 30 phút/lần
    # -> ~1,1 MB/lượt ≈ 1,6 GB/tháng (1/3 hạn mức gói miễn phí). Giờ chỉ nhìn 30 ngày và chỉ lấy
    # tên khách + mã đơn + vài cờ nhỏ để biết dòng đó có thành thẻ trên web không (KHÔNG lấy nội dung chat).
    # ĐỪNG đổi lại select=*.
    since = (dt.date.today() - dt.timedelta(days=30)).isoformat()
    users, orders, quiet = set(), set(), {}
    cot = {'cskh_chat_errors': 'platform,customer,order_code',
           'cskh_returns': 'platform,customer,order_code,needs_action,acked_at,errlog_status',
           'cskh_reviews': 'platform,customer,order_code,needs_action,acked_at,errlog_status'}
    for tbl, col, datecol in (('cskh_chat_errors', 'customer', 'chat_date'),
                              ('cskh_returns', 'customer', 'request_date'),
                              ('cskh_reviews', 'customer', 'review_date')):
        try:
            rows = sb('GET', '%s?select=%s&%s=gte.%s&limit=2000' % (tbl, cot[tbl], datecol, since))
        except RuntimeError as e:
            raise RuntimeError('không đọc được %s: %s' % (tbl, e))
        for r in rows:
            # Dòng trả hàng / đánh giá KHÔNG thành thẻ trên web (không cờ, không đề xuất, chưa ai đóng) thì
            # chủ shop chưa hề thấy -> không tính là "đã có". Vd khách chọn lý do "Đổi ý" trên sàn nhưng
            # trong chat nói quần rách. Giữ lại mã đơn để thẻ chat gộp đúng vào đơn đó.
            card = (tbl == 'cskh_chat_errors' or r.get('needs_action') or r.get('acked_at')
                    or (r.get('errlog_status') or 'none') != 'none')
            if not card:
                if r.get(col) and r.get('order_code'):
                    quiet.setdefault((r.get('platform'), norm(r[col])), r['order_code'])
                continue
            if r.get(col):
                users.add((r.get('platform'), norm(r[col])))
            if r.get('order_code'):
                orders.add((r.get('platform'), r['order_code']))
    # giao thiếu / đơn đang có phiếu gửi bù: luồng gửi bù lo, thẻ đã nằm sẵn trong khu Chat
    for r in sb('GET', 'resend_cases?select=platform,handle,orig_order_code,created_at&created_at=gte.%sT00:00:00&limit=2000' % since):
        if r.get('handle'):
            users.add((r.get('platform'), norm(r['handle'])))
        if r.get('orig_order_code'):
            orders.add((r.get('platform'), r['orig_order_code']))
    return users, orders, quiet


def build_row(plat, user, hits, order_hint=''):
    first, last = hits[0], hits[-1]
    order = order_hint or next((h['order'] for h in reversed(hits) if h['order']), '')
    claim = 'giao_nham' if any(h['claim'] == 'giao_nham' for h in hits) else 'san_pham_loi'
    ddmm = lambda h: h['day'][8:10] + '/' + h['day'][5:7]
    msg = RE_PHONE.sub('[SĐT]', last['msg']).strip()
    ctx = RE_PHONE.sub('[SĐT]', last['ctx']).strip()
    ev = ('%s %s khách: "%s" — %s' % (ddmm(last), last['time'], msg[:110], ctx))[:300]
    now = dt.datetime.now()
    step = ('▸ %s · [chờ anh] Đối soát nhật ký chat: khách báo %s từ %s, chưa có trên sổ. '
            'Anh mở chat xem rồi bấm Ghi Sổ Kho (lỗi kho / lỗi sản phẩm) hoặc Xong.'
            % (now.strftime('%d/%m %H:%M'), 'giao nhầm' if claim == 'giao_nham' else 'hàng lỗi', ddmm(first)))
    return {
        'dedup_key': '%s|%s|%s|doi_soat' % (plat, order or '@' + user, first['day']),
        'platform': plat, 'chat_date': last['day'], 'customer': first['user_raw'].lstrip('@') or user,
        'order_code': order or None, 'evidence': ev, 'has_photo': any(h['photo'] for h in hits),
        'chat_url': CHAT_URL[plat],
        'shop_error_kind': None, 'errlog_reason': None,   # KHÔNG quy lỗi - chủ shop tự chọn trên web
        'errlog_status': 'none',
        'case_type': claim, 'progress_note': step, 'needs_action': True, 'action_type': 'lien_he_khach',
    }


def insert(row):
    try:
        sb('POST', 'cskh_chat_errors', row)
        return 'ok'
    except RuntimeError as e:
        s = str(e)
        if '23505' in s or 'duplicate key' in s:
            return 'dup'
        if 'PGRST204' in s or '42703' in s:
            # Supabase chưa có 5 cột mới (chưa chạy phần 22/11/2026 của scripts/cskh-tables.sql).
            # Bảng cũ chỉ hiện dòng errlog_status='suggest' -> ghi kiểu cũ để thẻ vẫn lên sổ.
            old = {k: v for k, v in row.items() if k not in NEW_COLS}
            old['errlog_status'] = 'suggest'
            old['errlog_reason'] = 'Đối soát nhật ký chat — anh xem chat rồi tự chọn loại lỗi'
            try:
                sb('POST', 'cskh_chat_errors', old)
                return 'ok_old'
            except RuntimeError as e2:
                if '23505' in str(e2) or 'duplicate key' in str(e2):
                    return 'dup'
                raise
        raise


# ---------------------------------------------------------------------------------------------
# PHẦN 2 - TỰ ĐIỀN MÃ ĐƠN + MÃ VẬN ĐƠN (chốt 04/12/2026)
# Vì sao: thẻ đối soát chỉ có mã đơn khi dòng nhật ký tình cờ chép mã -> 04/12 có 10 thẻ thiếu mã,
# chủ shop phải tự mở sàn tìm mới bấm được "Ghi Sổ Kho". Giờ script tự tra, không tốn token:
#   - thiếu MÃ ĐƠN : tìm trong MỌI dòng nhật ký của khách đó (kể cả dòng hỏi ship), Shopee thì tra
#                    thêm Sapo theo tên khách. Chỉ điền khi ra ĐÚNG 1 đơn - nhiều đơn thì để trống
#                    (đoán sai mã còn tệ hơn để trống), lượt CSKH / chủ shop xem chat.
#   - thiếu MÃ VẬN ĐƠN: tra Sapo theo mã đơn (giống resend-missing-item/scripts/order_to_tracking.sh).
# Sapo lỗi / thiếu file mật khẩu thì bỏ qua êm, phần đối soát ở trên vẫn chạy bình thường.
SAPO_CRED = os.path.join(os.path.expanduser('~'), '.config', 'sapo', 'credentials.json')
SAPO_UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) '
           'Chrome/131.0.0.0 Safari/537.36')   # Cloudflare chặn nếu không giả Chrome
FILL_MAX = 40      # tối đa số lượt hỏi Sapo mỗi lần chạy; dòng mới tra trước để dòng cũ tra không ra không chiếm hết lượt


def sapo_orders(query):
    """-> list đơn Sapo khớp từ khoá, hoặc None nếu không gọi được. urllib dính lỗi SSL trên PC nên dùng curl;
    khoá API đưa qua stdin (-K -) để không lộ trên dòng lệnh."""
    try:
        c = json.load(io.open(SAPO_CRED, encoding='utf-8'))
        cfg = 'user = "%s:%s"\n' % (c['api_key'], c['api_secret'])
        url = 'https://%s/admin/orders.json?query=%s&limit=10' % (c['store'], urllib.parse.quote(query))
        r = subprocess.run(['curl', '-s', '--max-time', '40', '-K', '-', '-A', SAPO_UA, '-H', 'Accept: application/json', url],
                           input=cfg.encode('utf-8'), capture_output=True, timeout=60)
        return json.loads(r.stdout.decode('utf-8', 'replace')).get('orders') or []
    except Exception:
        return None


def sapo_tracking(o):
    for f in o.get('fulfillments') or []:
        t = f.get('tracking_number') or f.get('tracking_code')
        if t:
            return str(t)
    return ''


def log_orders(days=60):
    """-> {(platform, user): [mã đơn xuất hiện trong BẤT KỲ dòng nhật ký nào của khách]}"""
    since = (dt.date.today() - dt.timedelta(days=days)).isoformat()
    out = {}
    for f in sorted(glob.glob(os.path.join(LOG_DIR, '20??-??-??.jsonl'))):
        if os.path.basename(f)[:10] < since:
            continue
        with io.open(f, encoding='utf-8', errors='replace') as fh:
            for line in fh:
                try:
                    d = json.loads(line)
                except ValueError:
                    continue
                if not isinstance(d, dict):
                    continue
                plat, user = str(d.get('platform') or '').lower(), norm(d.get('user'))
                both = str(d.get('last_msg') or '') + ' ' + str(d.get('context') or '')
                for rx in RE_ORDER:
                    for m in rx.finditer(both):
                        lst = out.setdefault((plat, user), [])
                        if m.group(1) not in lst:
                            lst.append(m.group(1))
    return out


def fill_codes(dry):
    since = (dt.date.today() - dt.timedelta(days=30)).isoformat()   # 30 ngày + ít cột: giảm tải Supabase 24/12/2026
    logmap, calls, filled, left = None, 0, 0, 0
    cot = 'id,platform,customer,order_code,errlog_status,shop_error_kind,needs_action'
    for tbl, datecol in (('cskh_chat_errors', 'chat_date'), ('cskh_returns', 'request_date'), ('cskh_reviews', 'review_date')):
        rows = sb('GET', '%s?select=%s,%s%s&%s=gte.%s&acked_at=is.null&errlog_code=is.null&order=id.desc&limit=500' % (
            tbl, cot, datecol, ',progress_note' if tbl == 'cskh_chat_errors' else '', datecol, since))
        for r in rows or []:
            if (r.get('errlog_status') or 'none') == 'dismissed':
                continue
            # bảng trả hàng / đánh giá có hàng trăm dòng thường - chỉ điền cho dòng là lỗi shop hoặc đang chờ xử lý
            if tbl != 'cskh_chat_errors' and not (r.get('shop_error_kind') or r.get('needs_action')):
                continue
            plat, user, order = r.get('platform'), norm(r.get('customer')), r.get('order_code')
            body = {}
            if not order and user:
                if logmap is None:
                    logmap = log_orders()
                cands = list(logmap.get((plat, user), []))
                if not cands and plat == 'shopee' and calls < FILL_MAX:
                    calls += 1          # Sapo lưu tên khách Shopee = tên đăng nhập; TikTok thì không
                    day = str(r.get(datecol) or '')
                    lo = (dt.date.fromisoformat(day) - dt.timedelta(days=45)).isoformat() if day else ''
                    for o in sapo_orders(user) or []:
                        if norm((o.get('customer') or {}).get('first_name')) == user and lo <= str(o.get('created_on') or '')[:10] <= day:
                            cands.append(str(o.get('name') or ''))
                if len(cands) == 1 and cands[0]:
                    order = body['order_code'] = cands[0]
            if order and calls < FILL_MAX:
                calls += 1
                os_ = sapo_orders(order) or []
                hit = [o for o in os_ if order in (str(o.get('name')), str(o.get('reference_number')), str(o.get('source_identifier')))] or (os_ if len(os_) == 1 else [])
                tr = sapo_tracking(hit[0]) if hit else ''
                if tr:
                    body['errlog_code'] = tr
            if not body:
                left += 1
                continue
            filled += 1
            print('%s %s #%s %s | don=%s | van_don=%s' % ('SE DIEN ' if dry else 'DA DIEN ', tbl, r['id'], r.get('customer'),
                                                         order or '-', body.get('errlog_code') or '-'))
            if not dry:
                if tbl == 'cskh_chat_errors' and 'progress_note' in r:
                    body['progress_note'] = ((r.get('progress_note') or '') + '\n▸ %s · Tự điền %s (tra nhật ký chat + Sapo).' % (
                        dt.datetime.now().strftime('%d/%m %H:%M'),
                        ' + '.join(x for x, k in (('mã đơn', 'order_code'), ('mã vận đơn', 'errlog_code')) if k in body))).strip()
                sb('PATCH', '%s?id=eq.%s' % (tbl, r['id']), body)
    print('OK dien_ma=%d con_thieu=%d%s' % (filled, left, ' (dry-run)' if dry else ''))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--days', type=int, default=7)
    a = ap.parse_args()
    if not os.path.isdir(LOG_DIR):
        print('LOI: khong thay thu muc nhat ky %s' % LOG_DIR)
        return 1
    hits = read_log(a.days)
    users, orders, quiet = known()
    added = skipped = 0
    for (plat, user), hs in sorted(hits.items(), key=lambda kv: kv[1][0]['day']):
        hit_orders = {h['order'] for h in hs if h['order']}
        if (plat, user) in users or any((plat, o) in orders for o in hit_orders):
            skipped += 1
            if a.dry_run:
                print('DA CO    %s | %s' % (plat, user))
            continue
        row = build_row(plat, user, hs, quiet.get((plat, user), ''))
        if a.dry_run:
            print('SE THEM  %s | %s | don=%s | %s | %s' % (plat, row['customer'], row['order_code'] or '-', row['case_type'], row['evidence']))
            added += 1
            continue
        res = insert(row)
        if res in ('ok', 'ok_old'):
            added += 1
            print('DA THEM  %s | %s | %s%s' % (plat, row['customer'], row['case_type'], ' (bang cu, chua co cot moi)' if res == 'ok_old' else ''))
        else:
            skipped += 1
    print('OK khach_bao_loi=%d them=%d da_co=%d%s' % (len(hits), added, skipped, ' (dry-run)' if a.dry_run else ''))
    try:
        fill_codes(a.dry_run)
    except Exception as e:       # điền mã là phần phụ - lỗi thì báo 1 dòng, không làm hỏng lượt đối soát
        print('CANH BAO dien ma loi: %s' % str(e)[:200])
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except Exception as e:      # in 1 dòng LOI để runner ghi log
        print('LOI: %s' % e)
        sys.exit(1)
