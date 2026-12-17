#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Tồn kho + SL bán 7 ngày theo mã gốc/size -> khoá "stock" của sku-performance.json.
Kèm "packs" = số đơn 7 ngày theo số SP trong đơn, tab 7. Vật tư của Sổ Kho đọc để tính giấy gói.

Tab "Hiệu suất SKU" dùng để tính cột "Còn bán được" = tồn ÷ tốc độ bán 7 ngày gần
nhất (chủ shop yêu cầu 18/12/2026). tools/sync_sku_performance.py gọi fetch_stock()
mỗi lần chạy (2 ngày/lần trên PC trực). Chạy tay để chỉ làm mới phần tồn:
    python tools/sku_stock.py

Quy ước:
- Tồn = inventory_quantity của Sapo = số "Có thể bán", ĐÃ trừ đơn chờ gửi (đối chiếu
  với inventory_levels.available ngày 18/12/2026) -> không trừ đơn mở thêm lần nữa.
- Bán = MỌI đơn tạo trong 7 ngày trừ đơn huỷ, không chỉ đơn Hoàn thành: đơn vài ngày
  gần nhất phần lớn còn đang giao, chỉ đếm Hoàn thành thì tốc độ bán bị hụt và số
  ngày còn lại bị thổi lên.
"""
import json, subprocess, os, sys, datetime, re, collections

try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

CRED = os.path.expanduser('~/.config/sapo/credentials.json')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'sku-performance.json')
UA = ('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 '
      '(KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36')
STOCK_DAYS = 7
SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'XXXL']
SIZE_RE = re.compile(r'^(.*?)-?(XXXL|XXL|XL|S|M|L)$', re.I)


def split_size(sku):
    """CL05-XL -> ('CL05','XL'); không khớp -> (sku, None). Giống sync_sku_performance."""
    m = SIZE_RE.match((sku or '').strip())
    if m:
        return m.group(1).rstrip('-/ ').upper(), m.group(2).upper()
    return (sku or '').upper(), None


def rows_of(store, key, sec, path, name):
    """Đi hết các trang của 1 danh sách."""
    page = 1
    while True:
        r = subprocess.run(['curl', '-sf', '-u', f'{key}:{sec}',
                            '-H', f'User-Agent: {UA}', '-H', 'Accept: application/json',
                            f'https://{store}{path}&limit=250&page={page}'],
                           capture_output=True, text=True, encoding='utf-8',
                           errors='replace', timeout=180)
        if r.returncode != 0:
            raise RuntimeError(f'curl loi {r.returncode} cho {path} trang {page}')
        rows = json.loads(r.stdout).get(name, [])
        if not rows:
            return
        yield from rows
        page += 1


def fetch_stock(store, key, sec):
    """{'days': 7, 'models': {'CL01': {'S': {'ton': 26, 'ban': 120}, ...}}}"""
    models = collections.defaultdict(lambda: collections.defaultdict(lambda: {'ton': 0, 'ban': 0}))
    for v in rows_of(store, key, sec, '/admin/variants.json?', 'variants'):
        if v.get('type') == 'combo':            # tồn combo là số dẫn xuất từ SKU con
            continue
        base, size = split_size(v.get('sku'))
        if size:
            models[base][size]['ton'] += int(v.get('inventory_quantity') or 0)

    packs = collections.Counter()               # '0' = đơn chỉ có hàng không size (dép, tất)
    now = datetime.datetime.now(datetime.timezone.utc)
    dmin = (now - datetime.timedelta(days=STOCK_DAYS)).strftime('%Y-%m-%dT%H:%M:%SZ')
    for o in rows_of(store, key, sec, f'/admin/orders.json?created_on_min={dmin}', 'orders'):
        if o.get('cancelled_on') or o.get('status') == 'cancelled':
            continue
        sp = 0
        for li in o.get('line_items') or []:
            q = li.get('quantity') or 0
            if li.get('deleted') or li.get('gift_card') or q <= 0:
                continue
            base, size = split_size(li.get('sku'))
            if size:
                models[base][size]['ban'] += q
                sp += q
        packs['4+' if sp >= 4 else str(sp)] += 1

    out = {}
    for base, sizes in models.items():
        keep = {s: sizes[s] for s in SIZES
                if s in sizes and (sizes[s]['ton'] > 0 or sizes[s]['ban'] > 0)}
        if keep:
            out[base] = keep
    return {'days': STOCK_DAYS,
            'generatedAt': datetime.datetime.now().strftime('%Y-%m-%d %H:%M'),
            'packs': dict(packs),
            'models': out}


def main():
    with open(CRED, encoding='utf-8') as fh:
        cred = json.load(fh)
    stock = fetch_stock(cred['store'], cred['api_key'], cred['api_secret'])
    with open(OUT, encoding='utf-8') as fh:
        data = json.load(fh)
    data['stock'] = stock
    with open(OUT, 'w', encoding='utf-8') as fh:
        json.dump(data, fh, ensure_ascii=False, indent=0)
    print(f"OK -> stock: {len(stock['models'])} mau")


if __name__ == '__main__':
    main()
