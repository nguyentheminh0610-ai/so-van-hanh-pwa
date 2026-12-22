#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Doc Sapo -> tong don nhap "Dang giao dich" (= chua thanh toan) theo nha cung cap -> ghi vao So Kho.

Vi sao co file nay (chu shop chot 23/12/2026): moi lan nhap Sapo xong chu shop nhan Zalo cho nha cung cap
"hom nay kiem bao nhieu" + "tong chua thanh toan", va den ky thi tra tien theo DUNG so tong do. So tong do la
tong so luong cua cac don nhap dang o trang thai "Dang giao dich" tren Sapo (status == "active").
Tab "8. Nhap hang" cua So Kho soan san tin nhan do, nen can so nay nam o Supabase.

Danh sach nha cung cap = moi nha cung cap da tung co don nhap tren Sapo (khoa API khong doc duoc trang nha cung cap: 403),
nen nha cung cap moi tu hien sau don nhap dau tien; doi ten tren Sapo thi So Kho doi theo.

CHI DOC Sapo. Ghi 1 bang warehouse_inbound_sapo qua ham nh_sapo_ghi (xem sokho-luong-moi/08-nhap-hang.sql).

Can co tren may:
  ~/.config/sapo/credentials.json   {store, api_key, api_secret}
  ~/.config/sapo/sokho-sync.json    {"khoa": "..."}  khoa rieng de ghi so nay (KHONG de trong repo - repo public).
                                    Ma bam cua khoa nam o bang warehouse_inbound_cfg tren Supabase.
Chay:
  python tools/sync_nhap_hang_sapo.py              # chi in ra, khong ghi
  python tools/sync_nhap_hang_sapo.py --ghi-so     # ghi vao Supabase
  python tools/sync_nhap_hang_sapo.py --json FILE  # luu ket qua ra file (cho ban xem thu)
"""
import base64, json, os, re, sys, urllib.request

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36"


def doc_json(url, headers, data=None):
    req = urllib.request.Request(url, data=data, headers=headers, method="POST" if data is not None else "GET")
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.loads(r.read().decode("utf-8"))


def sapo_dang_giao_dich():
    c = json.load(open(os.path.expanduser("~/.config/sapo/credentials.json"), encoding="utf-8"))
    store = c["store"] if "." in c["store"] else c["store"] + ".mysapo.net"
    auth = base64.b64encode((c["api_key"] + ":" + c["api_secret"]).encode()).decode()
    h = {"Authorization": "Basic " + auth, "Accept": "application/json", "User-Agent": UA}
    don, page = [], 1
    while True:
        l = doc_json("https://%s/admin/receive_inventories.json?limit=250&page=%d" % (store, page), h)["receive_inventories"]
        don += l
        if len(l) < 250 or page >= 40:
            break
        page += 1
    ncc, da_thay = {}, set()
    for d in don:
        if d["id"] in da_thay:
            continue
        da_thay.add(d["id"])
        sid = d.get("supplier_id")
        if not sid:
            continue
        x = ncc.setdefault(sid, {"id": sid, "ten": ((d.get("supplier") or {}).get("name") or "NCC %s" % sid), "so_don": 0, "sl": 0})
        if d.get("status") != "active":   # don da xong/da huy: chi lay ten nha cung cap de co trong danh sach chon
            continue
        x["so_don"] += 1
        x["sl"] += sum(int(i.get("quantity") or 0) for i in d.get("line_items") or [])
    return sorted(ncc.values(), key=lambda x: -x["sl"])


def supabase():
    # dung chung dia chi + khoa cong khai da nam san trong scripts/sync_returns_feed.py
    t = open(os.path.join(REPO, "scripts", "sync_returns_feed.py"), encoding="utf-8").read()
    return re.search(r'^SUPABASE_URL\s*=\s*"([^"]+)"', t, re.M).group(1), re.search(r'^SUPABASE_KEY\s*=\s*"([^"]+)"', t, re.M).group(1)


def main():
    ds = sapo_dang_giao_dich()
    for x in ds:
        print("%-24s %3d don  %6d sp" % (x["ten"], x["so_don"], x["sl"]))
    if "--json" in sys.argv:
        json.dump(ds, open(sys.argv[sys.argv.index("--json") + 1], "w", encoding="utf-8"), ensure_ascii=False)
    if "--ghi-so" not in sys.argv:
        print("(chi in, khong ghi. Them --ghi-so de ghi vao So Kho)")
        return 0
    khoa = json.load(open(os.path.expanduser("~/.config/sapo/sokho-sync.json"), encoding="utf-8"))["khoa"]
    url, key = supabase()
    r = doc_json(url + "/rest/v1/rpc/nh_sapo_ghi", {"apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json"},
                 json.dumps({"p_khoa": khoa, "p_ds": ds}).encode("utf-8"))
    if r.get("loi"):
        print("[LOI] So Kho tu choi: " + r["loi"])
        return 1
    print("Da ghi %d nha cung cap vao So Kho." % r.get("so", 0))
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as e:  # ghi log 1 dong, khong in khoa
        print("[LOI] %s: %s" % (type(e).__name__, e))
        sys.exit(1)
