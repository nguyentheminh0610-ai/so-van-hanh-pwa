"""Kiểm 0 token cho skill review-followup-tiktok-dm (chốt 04/12/2026).

In ra JSON {"to_send": [...], "waiting_reply": [...]} lấy từ bảng cskh_reviews:
- to_send: đánh giá 1–3★ TikTok, review_date >= 2026-12-04, đã nhắn trong chat sàn > 24h,
  chưa có dòng "TikTok cá nhân" và chưa ghi "khách đã phản hồi" -> cần nhắn TikTok cá nhân.
  Sửa 16/12/2026: (1) dòng KHÔNG ghi số sao mà action_type là đánh giá xấu cũng được lấy (trước bị sót,
  đơn 587778180563043346) -> item có "check_stars": true, phải xem sao thật trước khi nhắn;
  (2) EXTRA_IDS = case trước 04/12 chủ shop chỉ định; (3) anh đã bấm Xong thì không nhắn nữa;
  (4) 1 đơn nhiều dòng đánh giá chỉ nhắn 1 lần.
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
EXTRA_IDS = {197}  # đơn 587252901909529851, chủ shop duyệt nhắn bước 2 ngày 16/12/2026
BAD_TYPES = ("danh_gia_xau", "khieu_nai_cho_bang_chung")

src = (Path(__file__).parent / "sync_returns_feed.py").read_text(encoding="utf-8")
URL = re.search(r'SUPABASE_URL = "([^"]+)"', src).group(1)
KEY = re.search(r'SUPABASE_KEY = "([^"]+)"', src).group(1)


def get(path):
    req = urllib.request.Request(f"{URL}/rest/v1/{path}", headers={"apikey": KEY, "Authorization": f"Bearer {KEY}"})
    return json.loads(urllib.request.urlopen(req, timeout=30).read().decode("utf-8"))


rows = get(
    "cskh_reviews?select=id,customer,order_code,review_date,stars,content,action_type,messaged_at,message_note,acked_at"
    "&platform=eq.tiktok&or=(stars.lte.3,stars.is.null)&messaged_at=not.is.null&order=review_date.desc&limit=200"
)
rows = [r for r in rows if r.get("stars") is not None or r.get("action_type") in BAD_TYPES]
VN = timezone(timedelta(hours=7))


def closed_by_owner(r):
    """Anh đã bấm Xong và sau đó không có bước ▸ mới (cùng cách tính "tự mở lại" của cskh.js)."""
    if not r.get("acked_at"):
        return False
    ack = datetime.fromisoformat(r["acked_at"].replace("Z", "+00:00"))
    now = datetime.now(VN)
    steps = []
    for d, m, hh, mm, state in re.findall(r"▸\s*(\d{1,2})/(\d{1,2})\s+(\d{1,2}):(\d{2})\s*·\s*\[([^\]]+)\]", r.get("message_note") or ""):
        at = datetime(now.year, int(m), int(d), int(hh), int(mm), tzinfo=VN)
        if at > now + timedelta(days=1):
            at = at.replace(year=now.year - 1)
        steps.append((at, state.strip()))
    if not steps:
        return True
    at, state = max(steps, key=lambda x: x[0])
    return state == "xong" or at <= ack + timedelta(minutes=1)


# đơn đã có dòng nào nhắn TikTok cá nhân / khách đã phản hồi -> cả đơn không nhắn lại
REPLIED = re.compile(r"khách\s+đã\s+(phản hồi|trả lời)", re.I)
done_orders = {r["order_code"] for r in rows if r.get("order_code")
               and ("TikTok cá nhân" in (r.get("message_note") or "") or REPLIED.search(r.get("message_note") or ""))}
cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
to_send, waiting = [], []
for r in rows:
    if closed_by_owner(r):
        continue
    note = r.get("message_note") or ""
    last = note.strip().splitlines()[-1] if note.strip() else ""
    item = {k: r.get(k) for k in ("id", "customer", "order_code", "stars", "content")}
    if "TikTok cá nhân" in note:
        m = re.search(r"TikTok cá nhân @(\S+)", note)
        item["tiktok_id"] = m.group(1) if m else None
        if "[chờ khách]" in last:
            waiting.append(item)
        continue
    if r.get("order_code") in done_orders:
        continue
    if (r.get("review_date") or "") < START_DATE and r["id"] not in EXTRA_IDS:
        continue
    if REPLIED.search(note) or "[xong]" in last:
        continue
    if datetime.fromisoformat(r["messaged_at"].replace("Z", "+00:00")) > cutoff:
        continue
    if r.get("stars") is None:
        item["check_stars"] = True
    to_send.append(item)
    if r.get("order_code"):
        done_orders.add(r["order_code"])

sys.stdout.reconfigure(encoding="utf-8")
print(json.dumps({"to_send": to_send, "waiting_reply": waiting}, ensure_ascii=False))
sys.exit(1 if (to_send or waiting) else 0)
