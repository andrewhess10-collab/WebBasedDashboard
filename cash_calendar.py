# cash_calendar.py
from __future__ import annotations
import csv, os, glob, time, threading
from datetime import date, datetime, timedelta
from decimal import Decimal, InvalidOperation
from typing import List, Dict, Any, Tuple, Optional

try:
    import config_loader  # type: ignore
    LOG_DIR = getattr(config_loader, "get_str", lambda *_args, **_kw: "logs")("LOG_DIR", default="logs")
except Exception:
    LOG_DIR = "logs"

# Cache for filesystem scans (TTL: 60 seconds)
CACHE_TTL = int(os.getenv('CASH_CALENDAR_CACHE_TTL', '60'))
_dryrun_cache: Optional[List[Dict[str, Any]]] = None
_dryrun_cache_timestamp: float = 0
_dryrun_cache_lock = threading.Lock()

# --- basics -----------------------------------------------------------------
def _parse_amount(s: str) -> Decimal:
    if s is None:
        return Decimal("0")
    s = s.strip().replace(",", "").replace("$", "")
    if s.startswith("(") and s.endswith(")"):
        s = "-" + s[1:-1]
    try:
        return Decimal(s)
    except (InvalidOperation, ValueError):
        return Decimal("0")

def _ym_range(yyyymm: str | None) -> Tuple[date, date]:
    """Return inclusive start and end dates for a given YYYY-MM (or current month if None)."""
    today = date.today()
    if not yyyymm:
        y, m = today.year, today.month
    else:
        y, m = map(int, yyyymm.split("-"))
    start = date(y, m, 1)
    # next month minus a day
    if m == 12:
        end = date(y + 1, 1, 1) - timedelta(days=1)
    else:
        end = date(y, m + 1, 1) - timedelta(days=1)
    return start, end

def _read_manual_events() -> List[Dict[str, Any]]:
    """
    Optional user-managed file at logs/cash/manual_events.csv with columns:
    Date,Direction,Amount,Borrower,Notes
    Direction in {'in','out'}.
    """
    path = os.path.join(LOG_DIR, "cash", "manual_events.csv")
    if not os.path.exists(path):
        return []
    out: List[Dict[str, Any]] = []
    with open(path, "r", encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            try:
                d = datetime.strptime((row.get("Date") or "").strip(), "%Y-%m-%d").date()
            except Exception:
                continue
            direction = (row.get("Direction") or "in").strip().lower()
            amt = _parse_amount(row.get("Amount") or "0")
            out.append({
                "Date": d,
                "Direction": direction if direction in {"in","out"} else "in",
                "Amount": amt,
                "Borrower": (row.get("Borrower") or "").strip(),
                "Source": "Manual",
                "Notes": (row.get("Notes") or "").strip(),
            })
    return out

def _read_dryrun_events() -> List[Dict[str, Any]]:
    """
    Scan logs/**/ocr_dryrun_*.csv (supports partitioned structure) and pull probable
    cash items from OCR previews. We treat CashInterest as 'in' on EndDate/EffectiveDate.

    Uses in-memory cache with TTL for better performance.
    """
    global _dryrun_cache, _dryrun_cache_timestamp

    # Check cache
    with _dryrun_cache_lock:
        if _dryrun_cache is not None and (time.time() - _dryrun_cache_timestamp) < CACHE_TTL:
            return _dryrun_cache

    # Cache miss - scan filesystem (optimized to avoid deep recursion)
    paths = []

    # First check LOG_DIR root
    root_pattern = os.path.join(LOG_DIR, "ocr_dryrun_*.csv")
    paths.extend(glob.glob(root_pattern, recursive=False))

    # Then check one level deep (avoids expensive recursive glob)
    if os.path.isdir(LOG_DIR):
        for entry in os.listdir(LOG_DIR):
            subdir = os.path.join(LOG_DIR, entry)
            if os.path.isdir(subdir):
                sub_pattern = os.path.join(subdir, "ocr_dryrun_*.csv")
                paths.extend(glob.glob(sub_pattern, recursive=False))

    out: List[Dict[str, Any]] = []
    for p in sorted(set(paths)):
        try:
            with open(p, "r", encoding="utf-8-sig", newline="") as f:
                reader = csv.DictReader(f)
                for row in reader:
                    # Choose a date field in priority order
                    dt_raw = (row.get("EndDate") or row.get("EffectiveDate") or row.get("StartDate") or "").strip()
                    d = None
                    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%m/%d/%y"):
                        try:
                            d = datetime.strptime(dt_raw, fmt).date()
                            break
                        except Exception:
                            pass
                    if not d:
                        continue
                    amt = _parse_amount(row.get("CashInterest") or "0")
                    if amt == 0:
                        continue
                    out.append({
                        "Date": d,
                        "Direction": "in",
                        "Amount": amt,
                        "Borrower": (row.get("Borrower") or "").strip(),
                        "Source": f"DryRun:{os.path.basename(p)}",
                        "Notes": "",
                    })
        except Exception:
            # ignore unreadable files
            continue

    # Update cache
    with _dryrun_cache_lock:
        _dryrun_cache = out
        _dryrun_cache_timestamp = time.time()

    return out

def load_month_events(yyyymm: str | None) -> Dict[str, Any]:
    """Return dict with calendar rows for the month and rollups."""
    start, end = _ym_range(yyyymm)
    events = _read_dryrun_events() + _read_manual_events()

    # filter to month
    events = [e for e in events if start <= e["Date"] <= end]

    # group by day
    days: Dict[date, Dict[str, Any]] = {}
    for e in events:
        d = e["Date"]
        slot = days.setdefault(d, {"items": [], "in": Decimal("0"), "out": Decimal("0")})
        slot["items"].append(e)
        if e["Direction"] == "out":
            slot["out"] += e["Amount"]
        else:
            slot["in"] += e["Amount"]

    # compute totals
    total_in = sum((v["in"] for v in days.values()), Decimal("0"))
    total_out = sum((v["out"] for v in days.values()), Decimal("0"))

    # build a simple list of day rows for template
    day_rows = []
    d = start
    while d <= end:
        slot = days.get(d, {"items": [], "in": Decimal("0"), "out": Decimal("0")})
        day_rows.append({
            "date": d,
            "in": slot["in"],
            "out": slot["out"],
            "items": slot["items"],
        })
        d += timedelta(days=1)

    return {
        "start": start,
        "end": end,
        "month": f"{start:%Y-%m}",
        "total_in": total_in,
        "total_out": total_out,
        "net": total_in - total_out,
        "day_rows": day_rows,
    }

def append_manual_upload(rows: List[Dict[str, str]]) -> int:
    """
    Append uploaded CSV rows to logs/cash/manual_events.csv.
    Expects columns: Date,Direction,Amount,Borrower,Notes
    """
    path = os.path.join(LOG_DIR, "cash")
    os.makedirs(path, exist_ok=True)
    dest = os.path.join(path, "manual_events.csv")
    exists = os.path.exists(dest)
    fieldnames = ["Date","Direction","Amount","Borrower","Notes"]
    with open(dest, "a", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fieldnames)
        if not exists:
            w.writeheader()
        count = 0
        for r in rows:
            # basic sanitize + required fields
            if not r.get("Date") or not r.get("Amount"):
                continue
            w.writerow({
                "Date": r.get("Date", "").strip(),
                "Direction": (r.get("Direction") or "in").strip().lower(),
                "Amount": r.get("Amount", "").strip(),
                "Borrower": (r.get("Borrower") or "").strip(),
                "Notes": (r.get("Notes") or "").strip(),
            })
            count += 1
    return count
