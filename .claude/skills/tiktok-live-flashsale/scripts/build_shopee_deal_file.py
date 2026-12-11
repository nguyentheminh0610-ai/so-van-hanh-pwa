#!/usr/bin/env python3
"""
Build a Shopee Flash Sale (Flash Sale Của Shop) bulk-upload xlsx
(Mã sản phẩm, Mã phân loại hàng, Giá đã giảm) from a cached Shopee SKU
mapping + a chosen price tier from the "Giá FS" sheet.

Usage:
    python3 build_shopee_deal_file.py <tier_prices.json> <shopee_sku_mapping.json> <out.xlsx>

tier_prices.json: {"CL01": 165620, ...} -- one price per SKU-code PREFIX,
    built by make_tier_prices.py from the live "Giá FS" sheet.

shopee_sku_mapping.json: {"rows": [{"product_id","model_id","seller_sku",
    "current_price","product_name"}, ...]} -- built from Shopee's own
    "Cập Nhật Hàng Loạt > Thông tin Bán hàng" export
    (banhang.shopee.vn/portal/product-mass/mass-update/download).

What it does: same join + safety-check logic as build_deal_file.py
(TikTok) -- drops any row where deal_price >= current_price (not a real
discount), reports what got dropped and why, and prints an approval
summary grouped by price for the shop owner.

NOTE -- Shopee's "Flash Sale Của Shop" caps each time-slot at ~10
products (not variants). This script does not pick which ~10 products go
in a given slot -- that is a product-selection call for the shop owner.
It emits every matching row so the owner can pick per slot when they
upload, or split the output into several per-slot files themselves.
"""
import argparse
import json
import sys
import os
import openpyxl

SIZE_ORDER = ["S", "M", "L", "XL", "XXL", "2XL", "3XL"]


def vnd(n):
    return f"{n:,}".replace(",", ".") + "đ"


def print_approval_summary(kept, names):
    by_price = {}
    for d in kept:
        prefix = d["prefix"]
        size = d["seller_sku"][len(prefix) + 1:] if d["seller_sku"] != prefix else ""
        g = by_price.setdefault((prefix, d["deal_price"]), {"sizes": set(), "curs": set()})
        g["sizes"].add(size)
        if d["current_price"]:
            g["curs"].add(d["current_price"])

    groups = {}
    for (prefix, deal), g in by_price.items():
        sizes = tuple(sorted(g["sizes"], key=lambda s: SIZE_ORDER.index(s) if s in SIZE_ORDER else 99))
        cur_range = (min(g["curs"]), max(g["curs"])) if g["curs"] else None
        name = names.get(prefix, f"{prefix} (chưa có tên)")
        groups.setdefault((sizes, cur_range, deal), set()).add(name)

    lines = []
    for (sizes, cur_range, deal), nm in groups.items():
        size_txt = "/".join(s for s in sizes if s) or "-"
        if not cur_range:
            price_txt = f"giá FS {vnd(deal)}"
        elif cur_range[0] == cur_range[1]:
            cur = cur_range[0]
            price_txt = f"{vnd(cur)} → {vnd(deal)} (-{round((cur - deal) * 100 / cur)}%)"
        else:
            lo, hi = cur_range
            price_txt = (f"{vnd(lo)}–{vnd(hi)} → {vnd(deal)} "
                         f"(-{round((lo - deal) * 100 / lo)}% đến -{round((hi - deal) * 100 / hi)}%)")
        lines.append((", ".join(sorted(nm)), f"• {', '.join(sorted(nm))} — size {size_txt}: {price_txt}"))

    print("\n=== DANH SÁCH DUYỆT (gửi chủ shop) -- SHOPEE ===")
    for _, line in sorted(lines):
        print(line)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("tier_prices_json")
    ap.add_argument("shopee_sku_mapping_json")
    ap.add_argument("out_xlsx")
    ap.add_argument("--keep-no-discount", action="store_true",
                    help="Giữ cả dòng có deal_price >= current_price thay vì bỏ -- dùng khi xuất giá "
                         "KHÔNG phải một mức giảm thật (vd tier 'norday', chốt 10/12/2026)")
    args = ap.parse_args()
    tier_prices_path, mapping_path, out_path = args.tier_prices_json, args.shopee_sku_mapping_json, args.out_xlsx

    tier_prices = json.load(open(tier_prices_path, encoding="utf-8"))
    cache = json.load(open(mapping_path, encoding="utf-8"))
    rows = cache["rows"]

    names_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "..", "..", "shared", "sku_names.json")
    names_path = os.path.normpath(names_path)
    names = json.load(open(names_path, encoding="utf-8")) if os.path.exists(names_path) else {}

    kept = []
    skipped_bad_price = []
    seen_prefixes_in_cache = set()
    # dedupe: same (product_id, model_id) can repeat if the export has dup rows
    seen_keys = set()

    # Longest-prefix match (see build_deal_file.py for why a naive rsplit is
    # wrong for two-size-token combo SKUs like "CB-CL01CL06-L-L"). Chốt
    # 10/12/2026, cùng fix với bản TikTok.
    known_prefixes = sorted(tier_prices.keys(), key=len, reverse=True)

    def match_prefix(sku):
        for p in known_prefixes:
            if sku == p or sku.startswith(p + "-"):
                return p
        return None

    for r in rows:
        sku = r["seller_sku"]
        prefix = match_prefix(sku)
        if prefix is None:
            seen_prefixes_in_cache.add(sku.rsplit("-", 1)[0] if "-" in sku else sku)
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
        kept.append({
            "product_id": r["product_id"],
            "model_id": r["model_id"],
            "deal_price": deal_price,
            "seller_sku": sku,
            "current_price": cur,
            "prefix": prefix,
        })

    requested_prefixes = set(tier_prices.keys())
    skipped_no_price = requested_prefixes - seen_prefixes_in_cache

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Sheet"
    ws.append(["Mã sản phẩm", "Mã phân loại hàng", "Giá đã giảm"])
    for d in kept:
        # Shopee's bulk-upload parser wants these as NUMBERS, not text --
        # openpyxl wrote the cached (string) product_id/model_id straight in,
        # which left the cells as Text and made Shopee reject the whole file
        # ("Tập tin tải chứa một số thông tin không thể định dạng"). Safe to
        # cast here: Shopee's IDs are 11-12 digits, well inside a double's
        # ~15-17 safe digits of precision -- unlike TikTok's 19-digit IDs
        # (build_deal_file.py), which must stay as text or they'd silently
        # round. Chốt 11/12/2026.
        ws.append([int(d["product_id"]), int(d["model_id"]), d["deal_price"]])
    wb.save(out_path)

    print(f"Wrote {len(kept)} rows to {out_path}")
    print_approval_summary(kept, names)
    if skipped_no_price:
        print(f"\nWARNING: {len(skipped_no_price)} SKU code(s) in tier_prices have NO row at all in "
              f"the Shopee catalog export (not matched, or cache is stale): {sorted(skipped_no_price)}")
    if skipped_bad_price:
        bad_prefixes = sorted(set(d["prefix"] for d in skipped_bad_price))
        print(f"\nWARNING: {len(skipped_bad_price)} size-row(s) across {len(bad_prefixes)} SKU code(s) "
              f"were dropped because deal_price >= current Shopee price (not a real discount): {bad_prefixes}")


if __name__ == "__main__":
    main()
