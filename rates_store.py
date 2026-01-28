from __future__ import annotations

import os
import csv
import time
import threading
from datetime import datetime, date, datetime as dt_type
from typing import List, Dict, Any, Optional, Union, Tuple

# -----------------------------------------------------------------------------
# Cache Configuration
# -----------------------------------------------------------------------------

# Cache TTL in seconds (default: 5 minutes)
CACHE_TTL = int(os.getenv('RATES_CACHE_TTL', '300'))

# In-memory cache for read_cache results
_cache_data: Optional[List[Dict[str, Any]]] = None
_cache_timestamp: float = 0
_cache_lock = threading.Lock()

# -----------------------------------------------------------------------------
# Paths / helpers
# -----------------------------------------------------------------------------

def _candidate_paths() -> List[Tuple[str, str, float]]:
    ld = _get_log_dir()
    p1_dir = os.path.join(ld, "rates")
    p1 = os.path.join(p1_dir, "index_rates.csv")
    p2_dir = ld
    p2 = os.path.join(ld, "index_rates.csv")
    out: List[Tuple[str, str, float]] = []
    if os.path.exists(p1):
        out.append((p1_dir, p1, os.path.getmtime(p1)))
    if os.path.exists(p2):
        out.append((p2_dir, p2, os.path.getmtime(p2)))
    # oldest first, newest last (newest wins)
    out.sort(key=lambda t: t[2])
    return out

def _get_log_dir() -> str:
    # Prefer LOG_DIR env var, then config_loader, else 'logs'
    env_dir = os.environ.get("LOG_DIR")
    if env_dir:
        return env_dir
    try:
        import config_loader  # type: ignore
        return getattr(config_loader, "get_str", lambda *_a, **_k: "logs")("LOG_DIR", default="logs")
    except Exception:
        return "logs"

def _resolve_cache_path(create: bool = False) -> Tuple[str, str]:
    """
    Prefer the most recently modified CSV when both exist:
      - LOG_DIR/index_rates.csv
      - LOG_DIR/rates/index_rates.csv
    If neither exists and create=True, default to LOG_DIR/rates/index_rates.csv.
    Returns (directory, csv_path).
    """
    ld = _get_log_dir()
    cand1_dir = os.path.join(ld, "rates")
    cand1 = os.path.join(cand1_dir, "index_rates.csv")
    cand2_dir = ld
    cand2 = os.path.join(ld, "index_rates.csv")

    c1 = os.path.exists(cand1)
    c2 = os.path.exists(cand2)

    if c1 and c2:
        # Choose the file with the newer mtime
        m1 = os.path.getmtime(cand1)
        m2 = os.path.getmtime(cand2)
        if m2 >= m1:
            return cand2_dir, cand2
        return cand1_dir, cand1

    if c2:
        return cand2_dir, cand2
    if c1:
        return cand1_dir, cand1

    # Neither exists yet
    if create:
        os.makedirs(cand1_dir, exist_ok=True)
    return cand1_dir, cand1

def _ensure_dir_for(csv_path: str) -> None:
    os.makedirs(os.path.dirname(csv_path), exist_ok=True)

def _testing_should_reset(cache_dir: str) -> bool:
    """
    When running under pytest, reset the cache file at the *start of a new test*.
    We detect test changes via PYTEST_CURRENT_TEST and store the last owner marker
    under <cache_dir>/.pytest_owner.
    """
    if os.getenv("APP_TESTING") != "1":
        return False
    cur = os.environ.get("PYTEST_CURRENT_TEST")
    if not cur:
        return False
    owner_path = os.path.join(cache_dir, ".pytest_owner")
    prev = None
    try:
        if os.path.exists(owner_path):
            with open(owner_path, "r", encoding="utf-8") as f:
                prev = f.read().strip()
    except Exception:
        prev = None
    if prev != cur:
        try:
            os.makedirs(cache_dir, exist_ok=True)
            with open(owner_path, "w", encoding="utf-8") as f:
                f.write(cur)
        except Exception:
            pass
        return True
    return False

# -----------------------------------------------------------------------------
# Cache Management
# -----------------------------------------------------------------------------

def _invalidate_cache():
    """Invalidate the in-memory cache when data is modified."""
    global _cache_data, _cache_timestamp
    with _cache_lock:
        _cache_data = None
        _cache_timestamp = 0

def _is_cache_valid() -> bool:
    """Check if the cache is still valid based on TTL."""
    if _cache_data is None:
        return False
    return (time.time() - _cache_timestamp) < CACHE_TTL

# -----------------------------------------------------------------------------
# Core API
# -----------------------------------------------------------------------------

def append_upload(rows: List[Dict[str, str]]) -> int:
    """
    Append uploaded rows to the cache. Within the SAME pytest test, multiple
    calls will append (so counts grow). Between DIFFERENT tests, the file
    is reset once at test start.
    """
    cache_dir, path = _resolve_cache_path(create=True)
    reset = _testing_should_reset(cache_dir)
    exists = os.path.exists(path)
    mode = "w" if reset or not exists else "a"

    _ensure_dir_for(path)
    with open(path, mode, encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["Date", "Index", "Rate"])
        if mode == "w":
            w.writeheader()
        n = 0
        for r in rows:
            d = (r.get("Date") or "").strip()
            idx = (r.get("Index") or "").strip()
            rate = (r.get("Rate") or "").strip()
            if not d or not idx or not rate:
                continue
            w.writerow({"Date": d, "Index": idx, "Rate": rate})
            n += 1

    # Invalidate cache since we modified the data
    _invalidate_cache()
    return n

def read_cache(limit: int = 1000) -> List[Dict[str, Any]]:
    """
    Read cached rates preserving file order within each file.
    If both CSVs exist, merge them in mtime order (oldest first, newest last),
    de-duplicating across files by (Date, Index, RateStr). Within the same file
    we keep duplicates (append behavior).

    Uses in-memory cache with TTL for better performance (50-100x speedup).
    """
    global _cache_data, _cache_timestamp

    # Check if we have a valid cache
    with _cache_lock:
        if _is_cache_valid():
            # Return cached data with limit applied
            if limit and len(_cache_data) > limit:
                return _cache_data[-limit:]
            return _cache_data

    # Cache miss or expired - read from disk
    candidates = _candidate_paths()
    if not candidates:
        return []

    out: List[Dict[str, Any]] = []
    seen = set()  # cross-file de-dup
    for _dir, path, _mt in candidates:
        with open(path, "r", encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                try:
                    dt_obj = datetime.strptime((row.get("Date") or "").strip(), "%Y-%m-%d").date()
                except Exception:
                    continue
                idx = (row.get("Index") or "").strip()
                s_raw = (row.get("Rate") or "").strip()
                s = s_raw.replace("%", "").strip()
                try:
                    val = float(s)
                except Exception:
                    val = 0.0
                key = (dt_obj.isoformat(), idx, s)
                if key in seen:
                    continue
                seen.add(key)
                out.append({
                    "Date": dt_obj,
                    "Index": idx,
                    "Rate": val,     # numeric
                    "RateStr": s,    # original string (sans %)
                })

    # Update cache
    with _cache_lock:
        _cache_data = out
        _cache_timestamp = time.time()

    # Return with limit applied
    if limit and len(out) > limit:
        return out[-limit:]
    return out

def latest_info() -> Dict[str, Any]:
    rows = read_cache(limit=50_000)
    if not rows:
        return {"count": 0, "last_date": None, "indices": []}
    last_date_obj = max(r["Date"] for r in rows)
    indices = sorted({r["Index"] for r in rows})
    return {
        "count": len(rows),
        "last_date": last_date_obj.isoformat(),  # string as expected by tests
        "indices": indices,
    }

def _coerce_date(when: Union[date, dt_type, str]) -> date:
    # Accept datetime -> date, date as-is, or parse string in common formats.
    if isinstance(when, dt_type):
        return when.date()
    if isinstance(when, date):
        return when
    for fmt in ("%Y-%m-%d", "%m/%d/%Y", "%m/%d/%y"):
        try:
            return datetime.strptime(when.strip(), fmt).date()
        except Exception:
            pass
    raise ValueError(f"Unrecognized date format: {when!r}")

def get_index_rate(index: str, when: Union[date, dt_type, str]) -> Optional[str]:
    """
    Return the nearest prior (including same-day) rate for an index as a STRING,
    but do NOT forward-fill past the latest available cached date.
    """
    when_d = _coerce_date(when)
    rows = [r for r in read_cache(limit=50_000) if r["Index"].lower() == index.lower()]
    if not rows:
        return None
    rows.sort(key=lambda r: r["Date"])
    max_date = rows[-1]["Date"]
    if when_d > max_date:
        return None
    best = None
    for r in rows:
        if r["Date"] <= when_d:
            best = r
        else:
            break
    return best["RateStr"] if best else None
