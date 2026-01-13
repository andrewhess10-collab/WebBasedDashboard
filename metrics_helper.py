from __future__ import annotations
import os, csv
from datetime import datetime, timezone
from typing import Dict, Any

try:
    import config_loader  # type: ignore
    LOG_DIR = getattr(config_loader, "get_str", lambda *_a, **_k: "logs")("LOG_DIR", default="logs")
except Exception:
    LOG_DIR = "logs"

CSV_PATH = os.path.join(LOG_DIR, "metrics.csv")

def summarize() -> Dict[str, Any]:
    today = datetime.now(timezone.utc).date()
    counts_today = {"dry_run":0, "post_success":0, "export_csv":0}
    last7: Dict[str, Dict[str,int]] = {}  # date -> event -> count
    if not os.path.exists(CSV_PATH):
        return {"today": counts_today, "last7": {}}
    with open(CSV_PATH, "r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            try:
                ts = datetime.fromisoformat(row["ts"].replace("Z","+00:00"))
            except Exception:
                continue
            d = ts.date()
            ev = (row.get("event") or "").strip()
            if d == today and ev in counts_today:
                counts_today[ev] += 1
            if (today - d).days <= 7 and ev:
                day = d.isoformat()
                last7.setdefault(day, {"dry_run":0,"post_success":0,"export_csv":0})[ev] += 1
    return {"today": counts_today, "last7": dict(sorted(last7.items()))}
