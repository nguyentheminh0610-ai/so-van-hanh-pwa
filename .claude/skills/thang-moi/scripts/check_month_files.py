#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Kiểm bộ file tháng TRƯỚC khi upload lên Sổ Vận Hành.

Nhận diện loại file theo NỘI DUNG (tên sheet + tiêu đề cột), giống hệt cách
calc.js/detectFile() làm, nên đổi tên file thoải mái vẫn nhận đúng. In ra:
  - đủ/thiếu 6 file BẮT BUỘC + 5 file tuỳ chọn
  - khoảng ngày thật trong từng file (bắt lỗi tải nhầm tháng)
  - tỷ lệ đơn CHƯA hoàn thành (bắt lỗi tải file quá sớm — xem SKILL.md)

Dùng:  python3 check_month_files.py <thư mục chứa file tháng>
Thoát mã 0 = bộ file dùng được, 1 = còn vấn đề phải xử lý.
"""
import sys, os, zipfile, re, collections, datetime, unicodedata

try:
    import openpyxl
except ImportError:
    openpyxl = None

# role -> (mô tả, bắt buộc?)
ROLES = {
    'shopeeOrders':        ('Shopee — Đơn hàng (Order.all)', True),
    'shopeeReturnRefund':  ('Shopee — Trả/hoàn (Order.return_refund)', True),
    'income':              ('Shopee — Tài chính (Income)', True),
    'tiktokOrders':        ('TikTok — Đơn hàng (Tất cả đơn hàng)', True),
    'tiktokReturns':       ('TikTok — Trả hàng/hoàn tiền', True),
    'tiktokFinance':       ('TikTok — Tài chính (income_...)', True),
    'shopStats':           ('Shopee — Shop Stats', False),
    'shopeeFailedDelivery':('Shopee — Giao hàng thất bại', False),
    'tiktokCreatorList':   ('TikTok — Creator List', False),
    'tiktokAffiliateOrders':('TikTok — Affiliate Orders', False),
    'tiktokVideoAnalysis': ('TikTok — Video Analysis', False),
    # chốt 11/12/2026: GMV theo kênh KOC/shop như dashboard + traffic (xem calc.js parseTiktokShopPerformance)
    'tiktokShopPerformance': ('TikTok — Shop Performance (kênh bán + traffic)', False),
    # chốt 15/12/2026: 3 file quảng cáo GMV Max (xem .claude/shared/reference_ads_cost.md)
    'tiktokAdsProduct':    ('TikTok — QC GMV Max: Product campaign data (video)', False),
    'tiktokAdsLive':       ('TikTok — QC GMV Max: Live campaign data', False),
    'tiktokAdsCreative':   ('TikTok — QC GMV Max: Creative data (tách KOC/shop)', False),
    'shopeeAds':           ('Shopee — Quảng cáo (Dịch vụ Hiển thị, CSV)', False),
}


def sheet_names(path):
    """Tên sheet, không cần parse hết file (xlsx là zip + workbook.xml)."""
    try:
        with zipfile.ZipFile(path) as z:
            xml = z.read('xl/workbook.xml').decode('utf-8', 'ignore')
        return re.findall(r'<sheet[^>]*name="([^"]+)"', xml)
    except Exception:
        return []


def _open_wb(path):
    """BẪY ĐÃ DÍNH: file Shopee "Order.return_refund....xls" thực chất là XLSX
    (zip, bắt đầu bằng 'PK') chỉ bị đặt sai đuôi — openpyxl từ chối theo ĐUÔI
    file nên phải nạp qua BytesIO, bỏ qua tên file."""
    import io
    with open(path, 'rb') as f:
        head = f.read(2)
    if head != b'PK':
        raise ValueError('không phải file Excel dạng xlsx (zip)')
    with open(path, 'rb') as f:
        # KHÔNG dùng read_only: file sàn khai sai <dimension> nên ở chế độ đó
        # openpyxl chỉ đọc được 1 cột của dòng tiêu đề (đã dính thật 22/10).
        return openpyxl.load_workbook(io.BytesIO(f.read()), read_only=False, data_only=True)


def header_and_rows(path, sheet=None, header_row=1, max_rows=5000):
    """Đọc tiêu đề + các dòng (giới hạn) của 1 sheet."""
    if openpyxl is None:
        return [], []
    wb = _open_wb(path)
    ws = wb[sheet] if (sheet and sheet in wb.sheetnames) else wb[wb.sheetnames[0]]
    # BẪY: file xuất từ sàn khai sai <dimension> nên ở chế độ read_only
    # openpyxl tưởng bảng chỉ có 1 cột → đọc ra đúng 1 ô rồi kết luận thiếu cột.
    if hasattr(ws, 'reset_dimensions'):
        ws.reset_dimensions()
    hdr, rows = [], []
    for i, row in enumerate(ws.iter_rows(values_only=True), start=1):
        if i < header_row:
            continue
        if i == header_row:
            hdr = [str(c).strip() if c is not None else '' for c in row]
            continue
        rows.append(row)
        if len(rows) >= max_rows:
            break
    wb.close()
    return hdr, rows


def classify(path):
    """Đoán role từ nội dung file. Trả (role, sheet dùng, header)."""
    # Quảng cáo Shopee là CSV (không phải xlsx) — nhận bằng dòng 1 như calc.js
    if path.lower().endswith('.csv'):
        try:
            with open(path, encoding='utf-8-sig', errors='ignore') as f:
                dong1 = f.readline()
        except Exception:
            dong1 = ''
        d1 = unicodedata.normalize('NFC', dong1)
        if 'Dịch vụ Hiển thị trả theo CPC' in d1 or d1.lstrip().startswith('Chiến dịch nhóm - Shopee'):
            return 'shopeeAds', None, 1
        return None, None, 1
    sheets = sheet_names(path)
    low = [s.lower() for s in sheets]
    if 'OrderSKUList' in sheets:
        return 'tiktokOrders', 'OrderSKUList', 0
    if any(s == 'Chi tiết đơn hàng' for s in sheets):
        return 'tiktokFinance', 'Chi tiết đơn hàng', 1
    if 'Doanh thu' in sheets and 'Service Fee Details' in sheets:
        return 'income', 'Doanh thu', 3
    if any('đơn đã thanh toán' in s for s in low):
        return 'shopStats', sheets[0], 1
    hdr, _ = header_and_rows(path, None, 1, 1)
    hs = ' | '.join(hdr).lower()
    if hdr and unicodedata.normalize('NFC', hdr[0]).lower().startswith('ngày phân tích:'):
        return 'tiktokShopPerformance', None, 1
    # THỨ TỰ QUAN TRỌNG: file Order.all của Shopee CŨNG có cột "Trạng thái Trả
    # hàng/Hoàn tiền" nên phải nhận file trả/hoàn bằng cột riêng của nó trước.
    if 'mã số khiếu nại' in hs:
        return 'shopeeReturnRefund', None, 1
    if 'return status' in hs or 'return order id' in hs:
        return 'tiktokReturns', None, 1
    if 'lý do hủy' in hs or 'lý do huỷ' in hs:
        return 'shopeeOrders', None, 1
    if 'trạng thái đơn hàng' in hs and 'mã vận đơn' in hs:
        return 'shopeeFailedDelivery', None, 1
    # Quảng cáo GMV Max TikTok (15/12/2026) — header ở dòng 1, sheet "Data"/"Sheet1"
    if 'id bài đăng' in hs and 'loại ủy quyền' in hs:
        return 'tiktokAdsCreative', None, 1
    if 'id chiến dịch' in hs and 'số lượt xem phiên live' in hs:
        return 'tiktokAdsLive', None, 1
    if 'id chiến dịch' in hs and 'chi phí (liên kết)' in hs:
        return 'tiktokAdsProduct', None, 1
    if 'tên nhà sáng tạo' in hs and 'ctor' in hs:
        return 'tiktokCreatorList', None, 1
    if 'tên nhà sáng tạo' in hs and ('lượt xem video' in hs or 'tỷ lệ xem hết' in hs):
        return 'tiktokVideoAnalysis', None, 1
    if 'tên nhà sáng tạo' in hs:
        return 'tiktokAffiliateOrders', None, 1
    return None, None, 1


DATE_COLS = {
    'shopeeOrders': 'Ngày đặt hàng',
    'tiktokOrders': 'Created Time',
}
STATUS_COLS = {
    'shopeeOrders': ('Trạng Thái Đơn Hàng', 'Mã đơn hàng', {'Hoàn thành'}, {'Đã hủy', 'Đã huỷ'}),
    'tiktokOrders': ('Order Status', 'Order ID', {'Đã hoàn tất'}, {'Đã hủy', 'Đã huỷ'}),
}


def parse_date(v):
    if isinstance(v, datetime.datetime):
        return v.date()
    if isinstance(v, datetime.date):
        return v
    s = str(v or '')
    m = re.match(r'^(\d{4})-(\d{2})-(\d{2})', s)
    if m:
        return datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    m = re.match(r'^(\d{2})/(\d{2})/(\d{4})', s)
    if m:
        return datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
    # file tài chính TikTok ghi ngày kiểu 2026/09/30 (gạch chéo, năm trước)
    m = re.match(r'^(\d{4})/(\d{2})/(\d{2})', s)
    if m:
        return datetime.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    return None


def main():
    if len(sys.argv) < 2:
        print('Dùng: python3 check_month_files.py <thư mục chứa file tháng>')
        return 2
    folder = sys.argv[1]
    if not os.path.isdir(folder):
        print(f'Không thấy thư mục: {folder}')
        return 2
    if openpyxl is None:
        print('Thiếu thư viện openpyxl — chạy: python3 -m pip install openpyxl')
        return 2

    found, problems, notes = {}, [], []
    files = [f for f in sorted(os.listdir(folder))
             if f.lower().endswith(('.xlsx', '.xls', '.csv')) and not f.startswith('~$')]
    if not files:
        print(f'Thư mục {folder} không có file .xlsx/.xls/.csv nào.')
        return 1

    print(f'Quét {len(files)} file trong {folder}\n')
    for fn in files:
        path = os.path.join(folder, fn)
        try:
            role, sheet, hrow = classify(path)
        except Exception as e:
            problems.append(f'{fn}: không đọc được file ({e})')
            continue
        if role is None:
            notes.append(f'KHÔNG nhận diện được: {fn} (bỏ qua — nếu cần dùng thì chọn tay loại file khi upload)')
            continue
        if role in found:
            problems.append(f'TRÙNG vai trò "{ROLES[role][0]}": {found[role]["file"]} và {fn} — chỉ giữ 1 file')
            continue
        info = {'file': fn, 'sheet': sheet}
        if role == 'tiktokShopPerformance':
            hdr1, _ = header_and_rows(path, None, 1, 1)
            m = re.search(r'(\d{2}/\d{2}/\d{4})\s*-\s*(\d{2}/\d{2}/\d{4})', hdr1[0] if hdr1 else '')
            if m:
                info['tu'], info['den'] = parse_date(m.group(1)), parse_date(m.group(2))
        # khoảng ngày + tỷ lệ đơn chưa hoàn thành (chỉ với 2 file đơn hàng)
        if role in DATE_COLS:
            skip = 2 if role == 'tiktokOrders' else 1   # TikTok có 1 dòng mô tả cột
            hdr, rows = header_and_rows(path, sheet, 1, 100000)
            if role == 'tiktokOrders':
                rows = rows[1:]
            dcol = DATE_COLS[role]
            di = hdr.index(dcol) if dcol in hdr else None
            if di is not None:
                ds = [parse_date(r[di]) for r in rows if len(r) > di]
                ds = [d for d in ds if d]
                if ds:
                    info['tu'], info['den'] = min(ds), max(ds)
            scol, ocol, done, cancel = STATUS_COLS[role]
            si = hdr.index(scol) if scol in hdr else None
            oi = hdr.index(ocol) if ocol in hdr else None
            if si is not None and oi is not None:
                seen, c = set(), collections.Counter()
                for r in rows:
                    if len(r) <= max(si, oi):
                        continue
                    o = r[oi]
                    if o is None or o in seen:
                        continue
                    seen.add(o)
                    c[str(r[si] or '').strip()] += 1
                chua = sum(v for k, v in c.items() if k not in done and k not in cancel)
                conlai = sum(v for k, v in c.items() if k not in cancel)
                info['chuaXong'] = (chua, conlai)
            else:
                problems.append(f'{fn}: thiếu cột "{scol}" hoặc "{ocol}" — sàn có thể đã đổi tên cột')
        found[role] = info

    for role, (label, required) in ROLES.items():
        if role in found:
            i = found[role]
            extra = ''
            if 'tu' in i:
                extra += f"  [{i['tu']:%d/%m} → {i['den']:%d/%m}]"
            if 'chuaXong' in i:
                chua, conlai = i['chuaXong']
                pct = (chua / conlai * 100) if conlai else 0
                extra += f"  chưa hoàn thành {chua}/{conlai} đơn ({pct:.1f}%)"
                if pct > 10 and os.environ.get('SVH_CHO_PHEP_CHUA_HOAN_THANH') == '1':
                    # Chốt 18/11/2026: lịch tự động ngày 1 và 15 CỐ Ý tải sớm,
                    # sổ tự cập nhật lại khi đơn hoàn thành -> chỉ ghi chú, không chặn.
                    notes.append(f'{label}: {pct:.1f}% đơn chưa hoàn thành (chạy sớm có chủ đích, '
                                 f'lần sau sẽ cập nhật lại).')
                elif pct > 10:
                    problems.append(
                        f'{label}: {pct:.1f}% đơn chưa hoàn thành — TẢI QUÁ SỚM. '
                        f'Đợi qua ngày 20 của tháng kế tiếp rồi tải lại, nếu không lãi sẽ bị tụt giả tạo.')
            print(f'  ✓ {label:45s} {i["file"]}{extra}')
        else:
            mark = '✗ THIẾU (BẮT BUỘC)' if required else '– chưa có (tuỳ chọn)'
            print(f'  {mark:21s} {label}')
            if role == 'income' and os.environ.get('SVH_CHO_PHEP_THIEU_INCOME') == '1':
                # Chốt 30/11/2026: Income Shopee chủ shop phải tải tay (Shopee đòi
                # mật khẩu) nên có thể về muộn. Chủ shop muốn vẫn lên SỐ TẠM để xem
                # trước. ĐÁNH ĐỔI: thiếu file này là thiếu phí sàn + thực nhận
                # Shopee -> LÃI CAO GIẢ TẠO. Máy tự tính lại khi có Income.
                notes.append(f'{label}: CHƯA CÓ — số sẽ thiếu phí sàn và thực nhận '
                             f'Shopee, lãi cao giả tạo. Chỉ dùng để xem tạm.')
            elif required:
                problems.append(f'Thiếu file BẮT BUỘC: {label}')

    sp_perf = found.get('tiktokShopPerformance')
    if sp_perf and 'tu' in sp_perf and 'tiktokOrders' in found and 'tu' in found['tiktokOrders']:
        a, b = sp_perf, found['tiktokOrders']
        if (a['tu'].month, a['tu'].year) != (b['tu'].month, b['tu'].year):
            # file tuỳ chọn → chỉ in lưu ý, KHÔNG chặn cả tháng (sổ tự bỏ file sai kỳ)
            print(f"  ⚠ Lưu ý: Shop Performance là kỳ {a['tu']:%d/%m/%Y}-{a['den']:%d/%m/%Y}, KHÁC tháng file đơn hàng TikTok — tải nhầm kỳ")

    # file QC TikTok chỉ tên file mang kỳ → so với tháng của file đơn hàng (sổ cũng tự bỏ file sai kỳ)
    for r in ('tiktokAdsProduct', 'tiktokAdsLive', 'tiktokAdsCreative'):
        if r in found and 'tu' in found.get('tiktokOrders', {}):
            d, m = found['tiktokOrders']['tu'], re.search(r'(20\d\d)-(\d\d)-\d\d', found[r]['file'])
            if m and (int(m.group(1)), int(m.group(2))) != (d.year, d.month):
                print(f"  ⚠ Lưu ý: {found[r]['file']} KHÁC tháng file đơn hàng TikTok — tải nhầm kỳ")

    # khoảng ngày 2 sàn có khớp nhau không
    if 'shopeeOrders' in found and 'tiktokOrders' in found:
        a, b = found['shopeeOrders'], found['tiktokOrders']
        if 'tu' in a and 'tu' in b and (a['tu'].month, a['tu'].year) != (b['tu'].month, b['tu'].year):
            problems.append(f"2 sàn KHÁC THÁNG: Shopee {a['tu']:%m/%Y} vs TikTok {b['tu']:%m/%Y} — tải nhầm kỳ")

    if notes:
        print('\nGhi chú:')
        for n in notes:
            print('  · ' + n)
    print()
    if problems:
        print('CẦN XỬ LÝ:')
        for p in problems:
            print('  ⚠ ' + p)
        return 1
    print('Bộ file ĐỦ và HỢP LỆ — upload lên Sổ Vận Hành được.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
