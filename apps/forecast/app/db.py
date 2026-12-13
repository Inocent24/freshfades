from datetime import date

import psycopg2

from .config import require_database_url

# Fail at startup, with a clear message, rather than on the first request.
DATABASE_URL: str = require_database_url()


def _connect():
    """A connection that gives up after 5 s to connect and 10 s per statement."""
    return psycopg2.connect(DATABASE_URL, connect_timeout=5, options="-c statement_timeout=10000")


def fetch_daily_split(branch_id: str, include_seed: bool = False) -> list[tuple[date, int, int]]:
    """Per-day (day, haircut_total, cosmetics_total), oldest first.

    Haircuts are `service` payments, cosmetics are `product` payments. Totals are
    the summed `total_amount` (MK), the same figure the API reports as revenue.
    Demo rows (cashier = 'seed') are excluded unless `include_seed` is set (backtest demo only).
    """
    seed_filter = "" if include_seed else "AND cashier <> 'seed'"
    query = f"""
        SELECT (created_at AT TIME ZONE 'Africa/Blantyre')::date AS day,
               COALESCE(SUM(total_amount) FILTER (WHERE type = 'service'), 0) AS haircut_total,
               COALESCE(SUM(total_amount) FILTER (WHERE type = 'product'), 0) AS cosmetics_total
        FROM payments
        WHERE branch_id = %s {seed_filter}
        GROUP BY 1
        ORDER BY 1
    """
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute(query, (branch_id,))
            rows = cur.fetchall()
    finally:
        conn.close()
    return [(row[0], int(row[1]), int(row[2])) for row in rows]


def fetch_branch_days(branch_id: str) -> dict[date, str]:
    """Explicit open / closed records ({day: 'open' | 'closed'}) from branch_days."""
    conn = _connect()
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT day, status FROM branch_days WHERE branch_id = %s", (branch_id,))
            rows = cur.fetchall()
    finally:
        conn.close()
    return {row[0]: row[1] for row in rows}
