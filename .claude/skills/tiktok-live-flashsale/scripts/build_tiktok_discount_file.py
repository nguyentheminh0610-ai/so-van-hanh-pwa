#!/usr/bin/env python3
"""
Build a TikTok "Product Discount" (Khuyến mãi của Shop) bulk-upload xlsx
from the cached SKU mapping + a chosen price tier.

NOT the same feature/template as TikTok's "Flash Sale" (see
build_deal_file.py -- Product_id/SKU_id/Deal Price absolute price). TikTok
Shop's shop-discount program uses its OWN template (confirmed real
11/12/2026 from a template the shop owner downloaded himself, saved as
assets/tiktok_discount_template.xlsx):

    Product_id (required) | SKU_id (required) | Discount (required) |
    Total Purchase Limit (optional) | Buyer purchase limit (optional)

Key difference from Flash Sale: column C "Discount" is a PERCENTAGE off
the current price (cell format "0%", i.e. the underlying value is a
fraction like 0.24 for 24%), not an absolute deal price. Product_id and
SKU_id columns are formatted as Text ("@") -- must stay as str, same
precision reasoning as build_deal_file.py (TikTok IDs are 19 digits,
would silently round if written as a number).

Usage:
    python3 build_tiktok_discount_file.py <tier_prices.json> <out.xlsx> [--skill-dir DIR]
"""
import argparse
import json
import os
import sys
import openpyxl

TEMPLATE_NAME = "tiktok_discount_template.xlsx"


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("tier_prices_json")
    ap.add_argument("out_xlsx")
    ap.add_argument("--skill-dir", default=os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    args = ap.parse_args()

    mapping_path = os.path.join(args.skill_dir, "data", "sku_mapping.json")
    template_path = os.path.join(args.skill_dir, "assets", TEMPLATE_NAME)

    tier_prices = json.load(open(args.tier_prices_json, encoding="utf-8"))
    cache = json.load(open(mapping_path, encoding="utf-8"))
    rows = cache["rows"]

    known_prefixes = sorted(tier_prices.keys(), key=len, reverse=True)

    def match_prefix(sku):
        for p in known_prefixes:
            if sku == p or sku.startswith(p + "-"):
                return p
        return None

    kept = []
    skipped_no_price = set()
    skipped_bad_discount = []
    seen_prefixes_in_cache = set()
    for r in rows:
        sku = r["seller_sku"]
        prefix = match_prefix(sku)
        if prefix is None:
            continue
        seen_prefixes_in_cache.add(prefix)
        deal_price = int(tier_prices[prefix])
        cur = r.get("current_price")
        if not cur:
            continue
        # "Discount" is % off the CURRENT live price -- can't be <= 0% (no
        # real discount) or >= 100%. Drop and report instead of uploading
        # a campaign that undersells what Nor day was meant to represent.
        if deal_price >= cur:
            skipped_bad_discount.append({**r, "deal_price": deal_price, "prefix": prefix})
            continue
        discount_frac = round((cur - deal_price) / cur, 4)
        kept.append({
            "product_id": str(r["product_id"]),
            "sku_id": str(r["sku_id"]),
            "discount_frac": discount_frac,
            "prefix": prefix,
        })

    requested_prefixes = set(tier_prices.keys())
    skipped_no_price = requested_prefixes - seen_prefixes_in_cache

    wb = openpyxl.load_workbook(template_path)
    ws = wb["Sheet1"]
    r = 2
    for d in kept:
        ws.cell(row=r, column=1, value=d["product_id"])
        ws.cell(row=r, column=2, value=d["sku_id"])
        ws.cell(row=r, column=3, value=d["discount_frac"])
        r += 1
    wb.save(args.out_xlsx)

    print(f"Wrote {len(kept)} rows to {args.out_xlsx}")
    if skipped_no_price:
        print(f"WARNING: {len(skipped_no_price)} SKU code(s) have NO row in the cached mapping: {sorted(skipped_no_price)}")
    if skipped_bad_discount:
        bad_prefixes = sorted(set(d["prefix"] for d in skipped_bad_discount))
        print(f"WARNING: {len(skipped_bad_discount)} row(s) across {len(bad_prefixes)} code(s) dropped "
              f"(Nor day giá >= giá hiện tại -- không tính được % giảm dương): {bad_prefixes}")


if __name__ == "__main__":
    main()
