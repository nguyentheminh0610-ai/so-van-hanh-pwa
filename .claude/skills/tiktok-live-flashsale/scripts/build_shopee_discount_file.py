#!/usr/bin/env python3
"""
Build a Shopee "Khuyến Mãi Của Shop" (Shop Discount program) bulk-upload
xlsx from a cached Shopee SKU mapping + a chosen price tier from the
"Giá FS" sheet.

NOT the same feature as "Flash Sale Của Shop" (see build_shopee_deal_file.py
-- 3-column Mã sản phẩm/Mã phân loại hàng/Giá đã giảm template). "Khuyến
Mãi Của Shop" is a different campaign type with its OWN 9-column template
(Chọn Sản Phẩm > Đăng Danh Sách Sản Phẩm > Tải về Bản Mẫu), confirmed real
on 11/12/2026 from a template the shop owner downloaded himself
(assets/shopee_discount_template.xlsx):

    Mã sản phẩm | Tên Sản phẩm (Tùy chọn) | Số SKU Sản phẩm (Tùy chọn) |
    Mã phân loại hàng | Tên phân loại hàng (Tùy chọn) |
    Số SKU Phân loại hàng (Tùy chọn) | Giá gốc (Tùy chọn) |
    Giá đã giảm | Giới hạn đặt hàng (Tùy chọn)

Using the Flash-Sale 3-column file here fails with Shopee's "Tập tin tải
chứa một số thông tin không thể định dạng" -- wrong template entirely, not
a data-type bug.

Usage:
    python3 build_shopee_discount_file.py <tier_prices.json> <shopee_sku_mapping.json> <out.xlsx>
"""
import argparse
import json
import os
import openpyxl

TEMPLATE_PATH = os.path.normpath(os.path.join(
    os.path.dirname(os.path.abspath(__file__)), "..", "assets", "shopee_discount_template.xlsx"))


def main():
    import sys
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("tier_prices_json")
    ap.add_argument("shopee_sku_mapping_json")
    ap.add_argument("out_xlsx")
    ap.add_argument("--keep-no-discount", action="store_true",
                    help="Giữ cả dòng có deal_price >= current_price (vd tier 'norday')")
    args = ap.parse_args()

    tier_prices = json.load(open(args.tier_prices_json, encoding="utf-8"))
    cache = json.load(open(args.shopee_sku_mapping_json, encoding="utf-8"))
    rows = cache["rows"]

    known_prefixes = sorted(tier_prices.keys(), key=len, reverse=True)

    def match_prefix(sku):
        for p in known_prefixes:
            if sku == p or sku.startswith(p + "-"):
                return p
        return None

    seen_keys = set()
    kept = []
    skipped_bad_price = []
    seen_prefixes_in_cache = set()
    for r in rows:
        sku = r["seller_sku"]
        prefix = match_prefix(sku)
        if prefix is None:
            continue
        seen_prefixes_in_cache.add(prefix)
        key = (r["product_id"], r["model_id"])
        if key in seen_keys:
            continue
        seen_keys.add(key)
        deal_price = int(tier_prices[prefix])
        cur = r.get("current_price")
        if cur is not None and deal_price >= cur and not args.keep_no_discount:
            skipped_bad_price.append({**r, "deal_price": deal_price, "prefix": prefix})
            continue
        kept.append({**r, "deal_price": deal_price, "prefix": prefix})

    requested_prefixes = set(tier_prices.keys())
    skipped_no_price = requested_prefixes - seen_prefixes_in_cache

    wb = openpyxl.load_workbook(TEMPLATE_PATH)
    ws = wb["Sheet"]
    for d in kept:
        ws.append([
            int(d["product_id"]),
            d.get("product_name") or None,
            None,
            int(d["model_id"]),
            d["seller_sku"],
            None,
            d.get("current_price") or None,
            d["deal_price"],
            None,
        ])
    wb.save(args.out_xlsx)

    print(f"Wrote {len(kept)} rows to {args.out_xlsx}")
    if skipped_no_price:
        print(f"WARNING: {len(skipped_no_price)} SKU code(s) have NO row in the Shopee catalog: {sorted(skipped_no_price)}")
    if skipped_bad_price:
        bad_prefixes = sorted(set(d["prefix"] for d in skipped_bad_price))
        print(f"WARNING: {len(skipped_bad_price)} row(s) across {len(bad_prefixes)} code(s) dropped (deal_price >= current price): {bad_prefixes}")


if __name__ == "__main__":
    main()
