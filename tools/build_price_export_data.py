#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Gộp sheet "Giá FS" (mọi mức: Nor day/2%/4%/5%) + catalog SKU 2 sàn (TikTok +
Shopee, cache của skill tiktok-live-flashsale) thành 1 file JSON duy nhất
(price-export-data.json, gốc repo) cho trang "Xuất File Giá" trong Sổ Vận Hành
(flashsale.js) đọc.

Vì sao gộp sẵn thay vì để trang web tự gọi Google Sheets API: trang là static
(Vercel), gọi thẳng Sheets API cần giấu key phía client -- không an toàn trên
repo public. Nên theo đúng pattern đã có của sku-performance.json: 1 script
Python sinh JSON tĩnh, commit + push, Vercel tự deploy lại.

Input (đọc tay, xem SKILL.md "tiktok-live-flashsale" bước 2 để lấy):
  --sheet-values <file.json>   : {"values": [[...], ...]} y hệt get_values trả
                                  về cho range "Giá FS!A1:G300".

Cache catalog (đã có sẵn, đồng bộ bằng skill tiktok-live-flashsale):
  .claude/skills/tiktok-live-flashsale/data/sku_mapping.json
  .claude/skills/tiktok-live-flashsale/data/shopee_sku_mapping.json

Chạy:
    python3 tools/build_price_export_data.py --sheet-values <file.json> [--push]
"""
import argparse
import json
import os
import re
import subprocess
import sys
import datetime

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:
    pass

REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
SKILL = os.path.join(REPO, ".claude", "skills", "tiktok-live-flashsale")
OUT = os.path.join(REPO, "price-export-data.json")

CODE_RE = re.compile(r"^\s*([A-Za-z0-9][A-Za-z0-9\-]*)\s*-\s*(.+?)\s*$")
TIER_COLS = {"listed": 2, "norday": 3, "normal": 4, "mini": 5, "spike": 6}


def to_int(s):
    if s is None or s == "":
        return None
    s = str(s).strip().replace(".", "").replace(",", "").replace("đ", "")
    if not s.replace("-", "").isdigit():
        return None
    return int(s)


def parse_sheet(values):
    tiers = {}
    for row in values[5:]:  # hàng 1-5 là tiêu đề/ghi chú, dữ liệu từ hàng 6 (index 5)
        if len(row) < 2 or not row[1]:
            continue
        m = CODE_RE.match(str(row[1]))
        if not m:
            continue
        prefix, name = m.group(1), m.group(2)
        entry = {"name": name}
        for key, col in TIER_COLS.items():
            entry[key] = to_int(row[col]) if col < len(row) else None
        tiers[prefix] = entry
    return tiers


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sheet-values", required=True)
    ap.add_argument("--push", action="store_true")
    args = ap.parse_args()

    sheet = json.load(open(args.sheet_values, encoding="utf-8"))
    tiers = parse_sheet(sheet["values"])

    tiktok_cache = json.load(open(os.path.join(SKILL, "data", "sku_mapping.json"), encoding="utf-8"))
    shopee_cache = json.load(open(os.path.join(SKILL, "data", "shopee_sku_mapping.json"), encoding="utf-8"))

    out = {
        "generatedAt": datetime.datetime.now().strftime("%Y-%m-%d %H:%M"),
        "tiers": tiers,
        "tiktok": [
            {
                "product_id": str(r["product_id"]),
                "sku_id": str(r["sku_id"]),
                "seller_sku": r["seller_sku"],
                "current_price": r.get("current_price"),
                "product_name": r.get("product_name"),
            }
            for r in tiktok_cache["rows"]
        ],
        "shopee": [
            {
                "product_id": str(r["product_id"]),
                "model_id": str(r["model_id"]),
                "seller_sku": r["seller_sku"],
                "current_price": r.get("current_price"),
                "product_name": r.get("product_name"),
            }
            for r in shopee_cache["rows"]
        ],
    }
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(out, fh, ensure_ascii=False, indent=0)
    print(f"OK -> {OUT} | {len(tiers)} mã sheet, {len(out['tiktok'])} dòng TikTok, {len(out['shopee'])} dòng Shopee")

    if args.push:
        rel = os.path.relpath(OUT, REPO)
        if subprocess.run(["git", "-C", REPO, "diff", "--quiet", "--", rel]).returncode == 0:
            print("Không có thay đổi - bỏ qua push.")
            return
        subprocess.run(["git", "-C", REPO, "add", rel], check=True)
        subprocess.run(["git", "-C", REPO, "-c", "user.name=sync-bot",
                        "-c", "user.email=nguyentheminh0610@gmail.com",
                        "commit", "-m", f"Dong bo du lieu xuat file gia {out['generatedAt']} (tu dong)",
                        "--quiet"], check=True)
        subprocess.run(["git", "-C", REPO, "push", "origin", "main", "--quiet"], check=True)
        print("Đã push - Vercel sẽ tự deploy.")


if __name__ == "__main__":
    main()
