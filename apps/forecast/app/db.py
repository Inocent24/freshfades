from typing import Optional

import psycopg2

from .config import DATABASE_URL


def fetch_daily_revenue(branch_id: Optional[str] = None) -> list[tuple[str, int]]:
    """Daily revenue totals from the payments table, oldest first.

    Returns a list of (date, total) tuples where date is "YYYY-MM-DD" and
    total is the summed total_amount (MK, integer) recorded that day.
    """
    where = "WHERE branch_id = %s" if branch_id else ""
    params = (branch_id,) if branch_id else ()
    query = f"""
        SELECT created_at::date AS day, SUM(total_amount) AS total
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
