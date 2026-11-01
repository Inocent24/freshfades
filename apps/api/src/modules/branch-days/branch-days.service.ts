import { pool } from "../../config/db"

export type BranchDayStatus = "open" | "closed"

export interface BranchDay {
    branchId: string
    /** YYYY-MM-DD */
    day: string
    /** null when nothing has been recorded for today yet. */
    status: BranchDayStatus | null
    openedAt: string | null
    closedAt: string | null
    updatedBy: string | null
    updatedAt: string | null
}

interface BranchDayRow {
    branch_id: string
    day: string
    status: BranchDayStatus
    opened_at: string | null
    closed_at: string | null
    updated_by: string | null
    updated_at: string
}

function toBranchDay(row: BranchDayRow): BranchDay {
    return {
        branchId: row.branch_id,
        day: row.day,
        status: row.status,
        openedAt: row.opened_at,
        closedAt: row.closed_at,
        updatedBy: row.updated_by,
        updatedAt: row.updated_at,
    }
}

// The day is a to_char'd string so node-postgres doesn't turn the DATE into a JS Date.
const SELECT_COLUMNS = `branch_id, to_char(day, 'YYYY-MM-DD') AS day, status, opened_at, closed_at, updated_by, updated_at`

/** Returns an empty (status null) shape if nothing was recorded for today. */
export async function getToday(branchId: string): Promise<BranchDay> {
    const result = await pool.query<BranchDayRow>(
        `SELECT ${SELECT_COLUMNS} FROM branch_days WHERE branch_id = $1 AND day = (now() AT TIME ZONE 'Africa/Blantyre')::date`,
        [branchId],
    )
    const row = result.rows[0]
    if (row) return toBranchDay(row)
    const today = await pool.query<{ day: string }>("SELECT to_char((now() AT TIME ZONE 'Africa/Blantyre')::date, 'YYYY-MM-DD') AS day")
    return {
        branchId,
        day: today.rows[0].day,
        status: null,
        openedAt: null,
        closedAt: null,
        updatedBy: null,
        updatedAt: null,
    }
}

/**
 * - open            → shop trades today; opened_at stamped, closed_at cleared (shift (re)opened)
 * - open + shiftEnded → end of the trading day; closed_at stamped, status stays open
 * - closed          → shop closed all day; opened_at / closed_at cleared
 */
export async function setToday(
    branchId: string,
    status: BranchDayStatus,
    shiftEnded: boolean,
    updatedBy: string,
): Promise<BranchDay> {
    const result = await pool.query<BranchDayRow>(
        `INSERT INTO branch_days (branch_id, day, status, opened_at, closed_at, updated_by, updated_at)
         VALUES (
             $1, (now() AT TIME ZONE 'Africa/Blantyre')::date, $2,
             CASE WHEN $2 = 'open' THEN now() END,
             CASE WHEN $2 = 'open' AND $3 THEN now() END,
             $4, now()
         )
         ON CONFLICT (branch_id, day) DO UPDATE SET
             status = EXCLUDED.status,
             opened_at = CASE
                 WHEN EXCLUDED.status <> 'open' THEN NULL
                 WHEN $3 THEN COALESCE(branch_days.opened_at, now())
                 ELSE now()
             END,
             closed_at = CASE WHEN EXCLUDED.status = 'open' AND $3 THEN now() END,
             updated_by = EXCLUDED.updated_by,
             updated_at = now()
         RETURNING ${SELECT_COLUMNS}`,
        [branchId, status, shiftEnded, updatedBy],
    )
    return toBranchDay(result.rows[0])
}
