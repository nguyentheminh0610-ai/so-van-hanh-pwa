"""Kiểm 0 token cho skill review-followup-tiktok-dm (chốt 04/12/2026).

In ra JSON {"to_send": [...], "waiting_reply": [...]} lấy từ bảng cskh_reviews:
- to_send: đánh giá 1–3★ TikTok, review_date >= 2026-12-04, đã nhắn trong chat sàn > 24h,
  chưa có dòng "TikTok cá nhân" và chưa ghi "khách đã phản hồi" -> cần nhắn TikTok cá nhân.
- waiting_reply: đã nhắn TikTok cá nhân, dòng ▸ cuối vẫn là [chờ khách] -> lượt chạy mở
  Business Suite xem khách trả lời chưa.
Cả 2 rỗng -> lượt quét KHÔNG cần mở tiktok.com (tiết kiệm token). Exit code 0 = rỗng, 1 = có việc.
"""
import json
import re
import sys
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

START_DATE = "2026-12-04"

src = (Path(__file__).parent / "sync_returns_feed.py").read_text(encoding="utf-8")
URL = re.search(r'SUPABASE_URL = "([^"]+)"', src).group(1)
KEY = re.search(r'SUPABASE_KEY = "([^"]+)"', src).group(1)


def get(path):
    req = urllib.request.Request(f"{URL}/rest/v1/{path}", headers={"apikey": KEY, "Authorization": f"Bearer {KEY}"})
    return json.loads(urllib.request.urlopen(req, timeout=30).read().decode("utf-8"))


rows = get(
    "cskh_reviews?select=id,customer,order_code,review_date,stars,content,messaged_at,message_note,acked_at"
    "&platform=eq.tiktok&stars=lte.3&messaged_at=not.is.null&order=review_date.desc&limit=200"
)
cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
to_send, waiting = [], []
for r in rows:
    note = r.get("message_note") or ""
    last = note.strip().splitlines()[-1] if note.strip() else ""
    item = {k: r.get(k) for k in ("id", "customer", "order_code", "stars", "content")}
    if "TikTok cá nhân" in note:
        m = re.search(r"TikTok cá nhân @(\S+)", note)
        item["tiktok_id"] = m.group(1) if m else None
        if "[chờ khách]" in last:
            waiting.append(item)
        continue
    if (r.get("review_date") or "") < START_DATE:
        continue
    if "khách đã phản hồi" in note or "[xong]" in last:
        continue
    if datetime.fromisoformat(r["messaged_at"].replace("Z", "+00:00")) > cutoff:
        continue
    to_send.append(item)

sys.stdout.reconfigure(encoding="utf-8")
print(json.dumps({"to_send": to_send, "waiting_reply": waiting}, ensure_ascii=False))
sys.exit(1 if (to_send or waiting) else 0)
