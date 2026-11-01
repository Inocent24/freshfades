import time

from flask import Flask, jsonify, request

from .config import PORT
from .db import fetch_branch_days, fetch_daily_split
from .features import build_daily_table
from .forecast import revenue_forecast

app = Flask(__name__)

BRANCHES = {"mulanje", "salima-kamuzu", "salima-town"}

# Module-level cache: an XGBoost fit takes seconds, so we don't want to
# re-fit on every dashboard render. Keyed (branch_id, horizon) -> (fetched_at, result).
_CACHE_TTL_SECONDS = 15 * 60
_cache: dict[tuple, tuple[float, dict]] = {}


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
    if horizon < 1 or horizon > 90:
        return jsonify({"error": "horizon must be between 1 and 90"}), 400

    cache_key = (branch_id, horizon)
    cached = _cache.get(cache_key)
    if cached and time.monotonic() - cached[0] < _CACHE_TTL_SECONDS:
        return jsonify(cached[1])

    try:
        table = build_daily_table(fetch_daily_split(branch_id), fetch_branch_days(branch_id))
        result = revenue_forecast(table, horizon)
    except Exception as error:  # noqa: BLE001 — surfaced to the proxy as a 500 message
        return jsonify({"error": str(error)}), 500

    body = {"branchId": branch_id, "model": result["model"], "forecast": result["forecast"]}
    _cache[cache_key] = (time.monotonic(), body)
    return jsonify(body)


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=PORT)
