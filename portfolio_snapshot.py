from __future__ import annotations
import os, csv, glob, time, threading
from decimal import Decimal, InvalidOperation
from typing import List, Dict, Any, Optional

try:
    import config_loader  # type: ignore
    LOG_DIR = getattr(config_loader, "get_str", lambda *_a, **_k: "logs")("LOG_DIR", default="logs")
except Exception:
    LOG_DIR = "logs"

# Cache for filesystem scans (TTL: 60 seconds)
CACHE_TTL = int(os.getenv('PORTFOLIO_CACHE_TTL', '60'))
_scan_cache: Optional[List[Dict[str, Any]]] = None
_scan_cache_timestamp: float = 0
_scan_cache_lock = threading.Lock()

def _dec(x:str) -> Decimal:
    if x is None: return Decimal("0")
    s = x.strip().replace(",","").replace("$","")
    if s.startswith("(") and s.endswith(")"): s = "-" + s[1:-1]
    try: return Decimal(s)
    except (InvalidOperation, ValueError): return Decimal("0")

def _scan_ocr_csvs() -> List[Dict[str,Any]]:
    """
    Scan for OCR CSV files with caching and optimized filesystem traversal.
    Uses in-memory cache with TTL for better performance.
    """
    global _scan_cache, _scan_cache_timestamp

    # Check cache
    with _scan_cache_lock:
        if _scan_cache is not None and (time.time() - _scan_cache_timestamp) < CACHE_TTL:
            return _scan_cache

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

    rows = []
    for path in sorted(set(paths)):
        try:
            with open(path, "r", encoding="utf-8-sig", newline="") as f:
                for r in csv.DictReader(f):
                    rows.append(r)
        except Exception:
            continue

    # Update cache
    with _scan_cache_lock:
        _scan_cache = rows
        _scan_cache_timestamp = time.time()

    return rows

def top_exposures(n:int=10) -> List[Dict[str,Any]]:
    rows = _scan_ocr_csvs()
    agg: Dict[str, Decimal] = {}
    for r in rows:
        borrower = (r.get("Borrower") or r.get("BORROWER") or "Unknown").strip() or "Unknown"
        # prefer YourShare if present, else CashInterest as a proxy
        val = _dec(r.get("YourShare") or r.get("CashInterest") or "0")
        agg[borrower] = agg.get(borrower, Decimal("0")) + val
    ranked = sorted(agg.items(), key=lambda kv: kv[1], reverse=True)[:n]
    return [{"Borrower": b, "Exposure": v} for b, v in ranked]
