#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Đọc bộ số "Cài đặt lương" chủ shop tự sửa trên Sổ Kho (bảng warehouse_payroll_config, chốt 23/12/2026).

Các job chỉ cần 4 số: giờ chốt đơn và điểm trễ. Trước 1/2027 KHÔNG đọc bảng, dùng luật cũ (16h, 1 / +10 / 2 điểm).
Quy tắc chọn bộ số cho 1 tháng giống hệt pay27Cfg() trong sokho-luong-moi/index.html và init.js:
lấy dòng có tu_thang lớn nhất mà <= tháng đó; cùng tu_thang thì lấy dòng lưu sau cùng (id lớn nhất).
"""
import json
import urllib.request

TU_THANG = '2027-01'
GOC = {'gioChot': 16, 'diem1': 1, 'diemTon': 2, 'diemBu': 2}
CU = {'gioChot': 16, 'diem1': 1, 'diemTon': 10, 'diemBu': 2}   # đến hết 31/12/2026
URL = 'https://dyvublxyrldmmnsrfvpz.supabase.co/rest/v1/warehouse_payroll_config?select=id,tu_thang,cfg&order=id.asc'
# khoá anon công khai (cùng khoá app Sổ Kho đang dùng)
KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImR5dnVibHh5cmxkbW1uc3JmdnB6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg1MzU4MzMsImV4cCI6MjEwNDExMTgzM30.jM3hD0hNMZ5osaZHDDe5PSm9rQ1Jr6IdWFF0VjT1edI'
_rows = None


def _doc():
    global _rows
    if _rows is None:
        req = urllib.request.Request(URL, headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
        with urllib.request.urlopen(req, timeout=30) as r:
            _rows = json.loads(r.read().decode('utf-8')) or []
    return _rows


def chon(rows, ym):
    """Bộ số dùng cho tháng ym ('YYYY-MM'). Hàm thuần, không gọi mạng."""
    if ym < TU_THANG:
        return dict(CU)
    kq, best = dict(GOC), None
    for r in rows:
        if r['tu_thang'] <= ym and (best is None or (r['tu_thang'], r['id']) > (best['tu_thang'], best['id'])):
            best = r
    for k in GOC:
        v = ((best or {}).get('cfg') or {}).get(k)
        if isinstance(v, (int, float)) and not isinstance(v, bool):
            kq[k] = int(v)
    return kq


def cau_hinh(ngay):
    """Bộ số áp dụng cho 1 ngày (date). Không đọc được bảng thì BÁO LỖI, không đoán."""
    ym = ngay.strftime('%Y-%m')
    return chon(_doc() if ym >= TU_THANG else [], ym)


def gio_chot(ngay):
    return cau_hinh(ngay)['gioChot']
