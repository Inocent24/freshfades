import hmac
import os
import threading
import time

from flask import Flask, jsonify, request

from .config import HOST, PORT
from .db import fetch_branch_days, fetch_daily_split
from .features import build_daily_table, today_local
from .forecast import revenue_forecast

app = Flask(__name__)

BRANCHES = {"mulanje", "salima-kamuzu", "salima-town"}

MAX_HORIZON = 90

# Module-level cache: an XGBoost fit takes seconds, so we don't want to re-fit on every dashboard
# render. One fit per branch and local day covers the maximum horizon; requests slice it.
# Keyed (branch_id, local date) -> (fetched_at, result).
_CACHE_TTL_SECONDS = 15 * 60
_cache: dict[tuple, tuple[float, dict]] = {}
_cache_guard = threading.Lock()
_key_locks: dict[tuple, threading.Lock] = {}


def _lock_for(key: tuple) -> threading.Lock:
    with _cache_guard:
        return _key_locks.setdefault(key, threading.Lock())


def _fresh(key: tuple) -> dict | None:
    cached = _cache.get(key)
    if cached and time.monotonic() - cached[0] < _CACHE_TTL_SECONDS:
        return cached[1]
    return None


def _full_forecast(branch_id: str) -> dict:
    """The maximum-horizon forecast for a branch, fitted at most once per key at a time."""
    key = (branch_id, today_local())
    body = _fresh(key)
    if body is not None:
        return body
    with _lock_for(key):
        # Another request may have finished the fit while this one waited for the lock.
        body = _fresh(key)
        if body is not None:
            return body
        table = build_daily_table(fetch_daily_split(branch_id), fetch_branch_days(branch_id))
        result = revenue_forecast(table, MAX_HORIZON)
        body = {"branchId": branch_id, "model": result["model"], "forecast": result["forecast"]}
        with _cache_guard:
            for old in [k for k in _cache if k[1] != key[1]]:
                del _cache[old]
                _key_locks.pop(old, None)
            _cache[key] = (time.monotonic(), body)
        return body


@app.before_request
def require_token():
    """When FORECAST_TOKEN is set, everything but /health needs it in X-Forecast-Token (read per request so tests can set it)."""
    token = os.getenv("FORECAST_TOKEN")
    if not token or request.path == "/health":
        return None
    supplied = request.headers.get("X-Forecast-Token", "")
    if not hmac.compare_digest(supplied.encode(), token.encode()):
        return jsonify({"error": "Unauthorized"}), 401
    return None


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "service": "forecast"}


@app.get("/forecast/<branch_id>")
def forecast(branch_id: str):
    if branch_id not in BRANCHES:
        return jsonify({"error": "Unknown branch"}), 404

    horizon_raw = request.args.get("horizon", "7")
    try:
        horizon = int(horizon_raw)
    except ValueError:
        return jsonify({"error": "horizon must be an integer"}), 400
    if horizon < 1 or horizon > MAX_HORIZON:
        return jsonify({"error": f"horizon must be between 1 and {MAX_HORIZON}"}), 400

    try:
        body = _full_forecast(branch_id)
    except Exception:  # noqa: BLE001 — details stay in the log; callers get a fixed message
        app.logger.exception("Forecast failed for %s", branch_id)
        return jsonify({"error": "Forecast failed"}), 500

    return jsonify({**body, "forecast": body["forecast"][:horizon]})


if __name__ == "__main__":
    app.run(host=HOST, port=PORT)
