import math
import datetime
import decimal
import json
from typing import Any, Optional
import numpy as np

try:
    import pyarrow as pa
except ImportError:
    pa = None

# Cap cell payload size for table pages so the browser stays light
TABLE_CELL_MAX_CHARS = 500


def clean_value(val: Any, *, max_str_len: Optional[int] = None) -> Any:
    """
    Recursively clean values to make them 100% JSON serializable.
    Handles PyArrow types, numpy types, decimals, dates/timestamps,
    binary data, NaNs, Infinities, and nested dicts/lists.
    When max_str_len is set, long strings / nested JSON are truncated for table payloads.
    """
    if val is None:
        return None

    # Handle PyArrow Scalar objects
    if pa is not None and isinstance(val, pa.Scalar):
        val = val.as_py()
        if val is None:
            return None

    # Handle NaNs and Infinities
    if isinstance(val, float):
        if math.isnan(val) or math.isinf(val):
            return None
        return val

    if isinstance(val, bool):
        return val

    if isinstance(val, int):
        return val

    if isinstance(val, str):
        if max_str_len is not None and len(val) > max_str_len:
            return val[:max_str_len] + "…"
        return val

    # NumPy types
    if isinstance(val, (np.integer, np.unsignedinteger)):
        return int(val)
    if isinstance(val, np.floating):
        f_val = float(val)
        return None if (math.isnan(f_val) or math.isinf(f_val)) else f_val
    if isinstance(val, np.bool_):
        return bool(val)
    if isinstance(val, np.ndarray):
        return [clean_value(x, max_str_len=max_str_len) for x in val.tolist()]

    # Dates and Datetimes
    if isinstance(val, (datetime.datetime, datetime.date, datetime.time)):
        return val.isoformat()

    # Timedeltas
    if isinstance(val, datetime.timedelta):
        return str(val)

    # Decimals
    if isinstance(val, decimal.Decimal):
        if val.is_nan() or val.is_infinite():
            return None
        return float(val)

    # Binary data
    if isinstance(val, (bytes, bytearray, memoryview)):
        b_val = bytes(val)
        try:
            text = b_val.decode('utf-8')
        except UnicodeDecodeError:
            text = f"hex:{b_val.hex()}"
        if max_str_len is not None and len(text) > max_str_len:
            return text[:max_str_len] + "…"
        return text

    # Collections: list, tuple, set
    if isinstance(val, (list, tuple, set)):
        cleaned = [clean_value(x, max_str_len=max_str_len) for x in val]
        if max_str_len is not None:
            try:
                encoded = json.dumps(cleaned, default=str)
                if len(encoded) > max_str_len:
                    return encoded[:max_str_len] + "…"
            except Exception:
                pass
        return cleaned

    # Dictionary / Struct / Map
    if isinstance(val, dict):
        cleaned_dict = {}
        for k, v in val.items():
            str_key = str(clean_value(k))
            cleaned_dict[str_key] = clean_value(v, max_str_len=max_str_len)
        if max_str_len is not None:
            try:
                encoded = json.dumps(cleaned_dict, default=str)
                if len(encoded) > max_str_len:
                    return encoded[:max_str_len] + "…"
            except Exception:
                pass
        return cleaned_dict

    # Fallback string representation
    try:
        text = str(val)
        if max_str_len is not None and len(text) > max_str_len:
            return text[:max_str_len] + "…"
        return text
    except Exception:
        return None


def serialize_rows(
    rows: list[dict[str, Any]],
    *,
    max_str_len: Optional[int] = None,
) -> list[dict[str, Any]]:
    """
    Serialize a list of row dictionaries for JSON output.
    """
    serialized = []
    for row in rows:
        serialized.append({k: clean_value(v, max_str_len=max_str_len) for k, v in row.items()})
    return serialized
