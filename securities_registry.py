from __future__ import annotations
import os, csv
from typing import List, Dict, Any

try:
    import config_loader  # type: ignore
    LOG_DIR = getattr(config_loader, "get_str", lambda *_a, **_k: "logs")("LOG_DIR", default="logs")
except Exception:
    LOG_DIR = "logs"

DIR = os.path.join(LOG_DIR, "securities")
CSV_PATH = os.path.join(DIR, "registry.csv")

def _ensure():
    os.makedirs(DIR, exist_ok=True)

def append_upload(rows: List[Dict[str,str]]) -> int:
    _ensure()
    exists = os.path.exists(CSV_PATH)
    with open(CSV_PATH, "a", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["Borrower","Facility","Ticker","Currency"])
        if not exists:
            w.writeheader()
        n=0
        for r in rows:
            if not r.get("Borrower") and not r.get("Facility"):
                continue
            w.writerow({
                "Borrower": (r.get("Borrower") or "").strip(),
                "Facility": (r.get("Facility") or "").strip(),
                "Ticker": (r.get("Ticker") or "").strip(),
                "Currency": (r.get("Currency") or "").strip(),
            })
            n += 1
        return n

def read_all() -> List[Dict[str,Any]]:
    if not os.path.exists(CSV_PATH):
        return []
    out=[]
    with open(CSV_PATH, "r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            out.append({k: (row.get(k) or "").strip() for k in ["Borrower","Facility","Ticker","Currency"]})
    return out
