from datetime import date
from typing import Optional

import psycopg2

from .config import DATABASE_URL


def fetch_daily_revenue(branch_id: Optional[str] = None) -> list[tuple[str, int]]:
    """Daily revenue totals from the payments table, oldest first.

    Returns a list of (date, total) tuples where date is "YYYY-MM-DD" and
    total is the summed total_amount minus tip_amount (MK, integer; tips are not shop revenue) recorded that day.
    """
    where = "WHERE branch_id = %s" if branch_id else ""
    params = (branch_id,) if branch_id else ()
    query = f"""
        SELECT created_at::date AS day, SUM(total_amount - tip_amount) AS total
        FROM payments
        {where}
        GROUP BY 1
        ORDER BY 1
    """

    conn = psycopg2.connect(DATABASE_URL)
    try:
        with conn.cursor() as cur:
            cur.execute(query, params)
            rows = cur.fetchall()
    finally:
        conn.close()

    return [(row[0].isoformat(), int(row[1])) for row in rows]


def fetch_daily_split(branch_id: str, include_seed: bool = False) -> list[tuple[date, int, int]]:
    """Per-day (day, haircut_total, cosmetics_total), oldest first.

    Haircuts are `service` payments, cosmetics are `product` payments. Demo rows
    (cashier = 'seed') are excluded unless `include_seed` is set (backtest demo only).
    """
    seed_filter = "" if include_seed else "AND cashier <> 'seed'"
    query = f"""
        SELECT (created_at AT TIME ZONE 'Africa/Blantyre')::date AS day,
               COALESCE(SUM(total_amount - tip_amount) FILTER (WHERE type = 'service'), 0) AS haircut_total,
               COALESCE(SUM(total_amount - tip_amount) FILTER (WHERE type = 'product'), 0) AS cosmetics_total
        FROM payments
        WHERE branch_id = %s {seed_filter}
        GROUP BY 1
        ORDER BY 1
    """
    conn = psycopg2.connect(DATABASE_URL)
    try:
        with conn.cursor() as cur:
            cur.execute(query, (branch_id,))
            rows = cur.fetchall()
    finally:
        conn.close()
    return [(row[0], int(row[1]), int(row[2])) for row in rows]


def fetch_branch_days(branch_id: str) -> dict[date, str]:
    """Explicit open / closed records ({day: 'open' | 'closed'}) from branch_days."""
    conn = psycopg2.connect(DATABASE_URL)
    try:
        with conn.cursor() as cur:
            cur.execute("SELECT day, status FROM branch_days WHERE branch_id = %s", (branch_id,))
            rows = cur.fetchall()
    finally:
        conn.close()
    return {row[0]: row[1] for row in rows}
