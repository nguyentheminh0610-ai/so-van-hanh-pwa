# -*- coding: utf-8 -*-
"""Chép file quảng cáo (GMV Max TikTok + DVHT Shopee) từ kho file của Sổ Vận Hành
(Supabase Storage) về Drive, đúng thư mục "Tháng {M}-{YYYY}/{TikTok Shop|Shopee}".

Vì sao có script này (15/12/2026): 33 file quảng cáo T1–T11/2026 được tải và đẩy
thẳng lên kho của sổ bằng trình duyệt (xem .claude/shared/reference_ads_cost.md),
nên Drive chưa có bản sao. File Creative data ~420KB/tháng, quá lớn để đi qua
connector Drive, nên để PC chép: PC có sẵn G:\\My Drive.

Chạy trên PC: python tools\\dong_bo_ads_drive.py
Chỉ đọc kho + ghi vào Drive, không đụng số liệu trong sổ.
"""
import calendar
import json
import os
import sys
import urllib.parse
import urllib.request

KHO = 'https://dyvublxyrldmmnsrfvpz.supabase.co/storage/v1/object/public/monthly-files/'
GOC_DRIVE = os.environ.get('SVH_DRIVE', r'G:\My Drive\Dashboard Vận Hành - Data')

LOAI = {
    'tiktokAdsProduct':  ('TikTok Shop', 'Product-campaign-data'),
    'tiktokAdsLive':     ('TikTok Shop', 'Live-campaign-data'),
    'tiktokAdsCreative': ('TikTok Shop', 'Creative-data'),
}


def duong_dan_kho(nam, thang, key, ten_goc):
    cuoi = calendar.monthrange(nam, thang)[1]
    slug = '01-%02d-%d-%02d-%02d-%d' % (thang, nam, cuoi, thang, nam)
    ten = '%s-%d-%02d-01---%d-%02d-%02d.xlsx' % (ten_goc, nam, thang, nam, thang, cuoi)
    return '%s/%s__%s' % (slug, key, ten), ten


def main():
    nam = 2026
    thangs = range(1, 12)
    if len(sys.argv) > 1:
        thangs = [int(x) for x in sys.argv[1:]]
    ok = loi = bo = 0
    for thang in thangs:
        for key, (san, ten_goc) in LOAI.items():
            path, ten = duong_dan_kho(nam, thang, key, ten_goc)
            dich_thu_muc = os.path.join(GOC_DRIVE, 'Tháng %d-%d' % (thang, nam), san)
            dich = os.path.join(dich_thu_muc, ten)
            if os.path.exists(dich) and os.path.getsize(dich) > 0:
                print('bỏ qua (đã có): %s' % dich)
                bo += 1
                continue
            url = KHO + urllib.parse.quote(path)
            try:
                with urllib.request.urlopen(url, timeout=120) as r:
                    data = r.read()
                os.makedirs(dich_thu_muc, exist_ok=True)
                with open(dich, 'wb') as f:
                    f.write(data)
                print('chép xong: %s (%d KB)' % (dich, len(data) // 1024))
                ok += 1
            except Exception as e:
                print('LỖI %s T%d: %s' % (key, thang, str(e)[:120]))
                loi += 1
    print('\nXong: %d file chép mới, %d đã có sẵn, %d lỗi.' % (ok, bo, loi))
    return 1 if loi else 0


if __name__ == '__main__':
    sys.exit(main())
