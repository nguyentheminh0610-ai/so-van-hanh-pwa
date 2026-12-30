#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Đẩy file "Tất cả đơn hàng" TikTok của lượt tải TUẦN lên Supabase Storage cho tab "Live"
của Sổ Vận Hành (chốt 30/12/2026, chủ shop: "muốn biết hiệu quả bạn live sớm nhất là 1 tuần",
"tải theo tuần có tốn token không?" → script thuần, 0 token).

Chạy sau tools/chay_tai_file.py --lich tuan (được gọi tự động trong chuỗi đó), hoặc tay:
  py tools\day_don_hang_live_tuan.py --downloads "%USERPROFILE%\Downloads\svh-tuan-2026-W52" --ky 2026-W52

Làm gì:
  1. Tìm file đơn hàng TikTok trong thư mục tải (tên có "đơn hàng", không phải "trả hàng").
  2. Upload (ghi đè) lên bucket monthly-files tại  live-shop/don-hang/<YYYY-MM>/<ky>.xlsx
  3. Cập nhật chỉ mục live-shop/don-hang/<YYYY-MM>.json = { files: [{ky, tu, den, path, tenFile}] }
     (tuần vắt sang 2 tháng → ghi vào chỉ mục cả 2 tháng; tab tự lọc theo ngày tạo đơn).
Tab Live (live.js → lvDamBaoSan) đọc chỉ mục này cho tháng CHƯA chốt, ghép các tuần lại → GMV,
bom/trả, khung giờ có đơn theo tuần mà không cần ai kéo file tay. Tháng đã chốt thì tab dùng
file tháng trong bản ghi monthly_reports như cũ.
Dùng anon key (đã công khai trong init.js); bucket cho phép anon upsert như các file tháng.
"""
import argparse, datetime, json, os, sys, unicodedata, urllib.request, urllib.error

SB_URL = 'https://dyvublxyrldmmnsrfvpz.supabase.co'
SB_KEY = ('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR5dnVibHh5cmxkbW1uc3JmdnB6Iiwicm9sZSI6'
          'ImFub24iLCJpYXQiOjE3ODg1MzU4MzMsImV4cCI6MjEwNDExMTgzM30.jM3hD0hNMZ5osaZHDDe5PSm9rQ1Jr6IdWFF0VjT1edI')
BUCKET = 'monthly-files'
PREFIX = 'live-shop/don-hang/'


def khong_dau(s):
    # 'đ' không phải dấu ghép nên NFD không tách được → đổi tay
    s = s.replace('đ', 'd').replace('Đ', 'D')
    return ''.join(c for c in unicodedata.normalize('NFD', s) if unicodedata.category(c) != 'Mn').lower()


def tim_file_don_hang(thu_muc):
    ung = []
    for f in os.listdir(thu_muc):
        n = khong_dau(f)
        if not n.endswith(('.xlsx', '.xls', '.csv')):
            continue
        if ('don hang' in n or 'tat ca don' in n or n.startswith('order')) and 'tra hang' not in n and 'hoan tien' not in n and 'return' not in n:
            # chỉ TikTok: file Shopee tên Order.all...
            if n.startswith('order.'):
                continue
            ung.append(os.path.join(thu_muc, f))
    ung.sort(key=lambda p: os.path.getmtime(p), reverse=True)
    return ung[0] if ung else None


def tuan_iso(ky):
    y, w = ky.split('-W')
    thu2 = datetime.date.fromisocalendar(int(y), int(w), 1)
    return thu2, thu2 + datetime.timedelta(days=6)


def req(method, path, body=None, ctype='application/json', upsert=False):
    url = SB_URL + path
    headers = {'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY}
    if body is not None:
        headers['Content-Type'] = ctype
    if upsert:
        headers['x-upsert'] = 'true'
    r = urllib.request.Request(url, data=body, method=method, headers=headers)
    with urllib.request.urlopen(r, timeout=120) as resp:
        return resp.status, resp.read()


def obj_path(p):
    return '/storage/v1/object/' + BUCKET + '/' + '/'.join(urllib.request.quote(x) for x in p.split('/'))


def doc_chi_muc(thang):
    try:
        st, data = req('GET', '/storage/v1/object/public/' + BUCKET + '/' + PREFIX + thang + '.json')
        j = json.loads(data.decode('utf-8'))
        return j if isinstance(j.get('files'), list) else {'files': []}
    except Exception:
        return {'files': []}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--downloads', required=True, help='thư mục chứa bộ file tuần đã tải')
    ap.add_argument('--ky', required=True, help='tuần ISO, vd 2026-W52')
    ap.add_argument('--file', help='đường dẫn file đơn hàng TikTok (bỏ qua bước tự tìm)')
    a = ap.parse_args()
    f = a.file or tim_file_don_hang(a.downloads)
    if not f or not os.path.isfile(f):
        print('⚠ Không thấy file "Tất cả đơn hàng" TikTok trong %s — bỏ qua bước đẩy cho tab Live.' % a.downloads)
        return 1
    tu, den = tuan_iso(a.ky)
    thangs = sorted({tu.strftime('%Y-%m'), den.strftime('%Y-%m')})
    ext = os.path.splitext(f)[1].lower()
    path = PREFIX + thangs[0] + '/' + a.ky + ext
    with open(f, 'rb') as fh:
        body = fh.read()
    ctype = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' if ext == '.xlsx' else 'application/octet-stream'
    try:
        req('POST', obj_path(path), body, ctype, upsert=True)
    except urllib.error.HTTPError as e:
        print('⚠ Upload lỗi %s: %s' % (e.code, e.read()[:200]))
        return 1
    muc = {'ky': a.ky, 'tu': tu.isoformat(), 'den': den.isoformat(), 'path': path,
           'tenFile': os.path.basename(f), 'luuLuc': datetime.datetime.now().isoformat(timespec='seconds')}
    for thang in thangs:
        cm = doc_chi_muc(thang)
        cm['files'] = [x for x in cm['files'] if x.get('ky') != a.ky] + [muc]
        cm['files'].sort(key=lambda x: x['tu'])
        cm['capNhat'] = muc['luuLuc']
        req('POST', obj_path(PREFIX + thang + '.json'), json.dumps(cm, ensure_ascii=False).encode('utf-8'),
            'application/json', upsert=True)
    print('✅ Đã đẩy %s (%s → %s) lên %s và cập nhật chỉ mục %s' % (os.path.basename(f), tu, den, path, ', '.join(thangs)))
    return 0


if __name__ == '__main__':
    sys.exit(main())
