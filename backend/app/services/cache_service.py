"""Anonymous upload cache: clear after idle timeout (no auth/sessions)."""

from __future__ import annotations

import json
from datetime import datetime, timezone, timedelta
from pathlib import Path
from typing import Any

# backend/app/services/cache_service.py -> backend/uploads
UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
REGISTRY_FILE = UPLOAD_DIR / "registry.json"

# Clear uploads only after this long with no activity (not from upload time).
CACHE_IDLE_TTL = timedelta(minutes=30)
CACHE_TTL_SECONDS = int(CACHE_IDLE_TTL.total_seconds())
# Frontend warning when this much time remains before idle cleanup.
IDLE_WARNING_SECONDS = 5 * 60
PURGE_INTERVAL_SECONDS = 30
# Never orphan-delete a file younger than this (avoids racing an in-progress upload).
ORPHAN_GRACE = timedelta(minutes=2)


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


def utc_now_iso() -> str:
    return utc_now().isoformat()


def parse_iso(value: str | None) -> datetime | None:
    if not value:
        return None
    try:
        dt = datetime.fromisoformat(value.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt
    except Exception:
        return None


def load_registry_raw() -> dict[str, Any]:
    if REGISTRY_FILE.exists():
        try:
            with open(REGISTRY_FILE, "r") as f:
                data = json.load(f)
                return data if isinstance(data, dict) else {}
        except Exception:
            return {}
    return {}


def save_registry(registry: dict[str, Any]) -> None:
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    with open(REGISTRY_FILE, "w") as f:
        json.dump(registry, f, indent=2)


def _remove_file(path: str | Path) -> None:
    try:
        p = Path(path)
        if p.exists():
            p.unlink()
    except Exception:
        pass


def _activity_time(entry: dict[str, Any]) -> datetime | None:
    return parse_iso(entry.get("last_accessed_at")) or parse_iso(entry.get("uploaded_at"))


def is_expired(entry: dict[str, Any], now: datetime | None = None) -> bool:
    """Expired when idle longer than CACHE_IDLE_TTL. Missing timestamps => expired."""
    now = now or utc_now()
    activity = _activity_time(entry)
    if activity is None:
        return True
    return activity + CACHE_IDLE_TTL <= now


def enrich_entry(entry: dict[str, Any], now: datetime | None = None) -> dict[str, Any]:
    """Attach idle expiry fields for API consumers."""
    now = now or utc_now()
    activity = _activity_time(entry)
    out = dict(entry)
    if activity is None:
        out["expires_at"] = None
        out["expires_in_seconds"] = 0
        out["idle_ttl_seconds"] = CACHE_TTL_SECONDS
        return out
    expires_at = activity + CACHE_IDLE_TTL
    out["expires_at"] = expires_at.isoformat()
    out["expires_in_seconds"] = max(0, int((expires_at - now).total_seconds()))
    out["idle_ttl_seconds"] = CACHE_TTL_SECONDS
    return out


def purge_expired() -> int:
    """
    Delete idle uploads and drop them from the registry.
    Orphan parquet files are only removed if older than ORPHAN_GRACE and not registered
    (prevents deleting a file mid-upload before registry write).
    """
    registry = load_registry_raw()
    now = utc_now()
    kept: dict[str, Any] = {}
    removed = 0

    for file_id, entry in registry.items():
        if not isinstance(entry, dict):
            removed += 1
            continue

        file_path = Path(entry.get("file_path") or (UPLOAD_DIR / f"{file_id}.parquet"))
        if not file_path.exists():
            # Ghost registry row (file already gone)
            removed += 1
            continue

        if is_expired(entry, now):
            _remove_file(file_path)
            removed += 1
        else:
            kept[file_id] = entry

    live_paths = {str(Path(e["file_path"]).resolve()) for e in kept.values() if e.get("file_path")}
    live_ids = set(kept.keys())
    try:
        for path in UPLOAD_DIR.glob("*.parquet"):
            resolved = str(path.resolve())
            stem = path.stem
            if resolved in live_paths or stem in live_ids:
                continue
            try:
                mtime = datetime.fromtimestamp(path.stat().st_mtime, tz=timezone.utc)
            except Exception:
                continue
            # Skip fresh files: an upload may still be writing / registering them
            if now - mtime < ORPHAN_GRACE:
                continue
            _remove_file(path)
    except Exception:
        pass

    if removed or len(kept) != len(registry):
        save_registry(kept)
    elif not REGISTRY_FILE.exists():
        save_registry(kept)

    return removed


def load_registry(*, purge: bool = True) -> dict[str, Any]:
    if purge:
        purge_expired()
    return load_registry_raw()


def touch_file_access(file_id: str) -> dict[str, Any] | None:
    """Mark a file as recently used so the idle timer resets."""
    registry = load_registry_raw()
    entry = registry.get(file_id)
    if not isinstance(entry, dict):
        return None
    file_path = Path(entry.get("file_path") or (UPLOAD_DIR / f"{file_id}.parquet"))
    if not file_path.exists():
        registry.pop(file_id, None)
        save_registry(registry)
        return None
    now_iso = utc_now_iso()
    entry["last_accessed_at"] = now_iso
    registry[file_id] = entry
    save_registry(registry)
    return enrich_entry(entry)


def get_file_entry(file_id: str, *, touch: bool = True) -> dict[str, Any] | None:
    registry = load_registry(purge=True)
    entry = registry.get(file_id)
    if not isinstance(entry, dict):
        return None
    file_path = Path(entry.get("file_path") or (UPLOAD_DIR / f"{file_id}.parquet"))
    if not file_path.exists():
        registry.pop(file_id, None)
        save_registry(registry)
        return None
    if touch:
        return touch_file_access(file_id)
    return enrich_entry(entry)


def list_file_entries() -> list[dict[str, Any]]:
    registry = load_registry(purge=True)
    now = utc_now()
    result = []
    dirty = False
    for file_id, entry in list(registry.items()):
        if not isinstance(entry, dict):
            registry.pop(file_id, None)
            dirty = True
            continue
        file_path = Path(entry.get("file_path") or (UPLOAD_DIR / f"{file_id}.parquet"))
        if not file_path.exists():
            registry.pop(file_id, None)
            dirty = True
            continue
        result.append(enrich_entry(entry, now))
    if dirty:
        save_registry(registry)
    return result


def clear_all_uploads() -> int:
    """End session: delete every cached parquet and wipe the registry."""
    registry = load_registry_raw()
    removed = 0
    for file_id, entry in list(registry.items()):
        path = None
        if isinstance(entry, dict):
            path = entry.get("file_path")
        _remove_file(path or (UPLOAD_DIR / f"{file_id}.parquet"))
        removed += 1
    try:
        for path in UPLOAD_DIR.glob("*.parquet"):
            _remove_file(path)
    except Exception:
        pass
    save_registry({})
    return removed


def session_summary() -> dict[str, Any]:
    files = list_file_entries()
    storage_used = sum(int(f.get("file_size") or 0) for f in files)
    # Session expiry is driven by the soonest file expiry (shared idle clock via heartbeats)
    expires_in = None
    expires_at = None
    for f in files:
        sec = f.get("expires_in_seconds")
        if sec is None:
            continue
        if expires_in is None or sec < expires_in:
            expires_in = sec
            expires_at = f.get("expires_at")
    return {
        "files_in_session": len(files),
        "storage_used_bytes": storage_used,
        "expires_at": expires_at,
        "expires_in_seconds": expires_in if expires_in is not None else CACHE_TTL_SECONDS,
        "idle_ttl_seconds": CACHE_TTL_SECONDS,
        "idle_warning_seconds": IDLE_WARNING_SECONDS,
        "files": files,
    }
