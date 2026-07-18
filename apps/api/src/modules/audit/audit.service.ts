import { pool } from "../../config/db"

// Server-side audit trail — previously localStorage-only on the web app, which
// meant each device saw only its own history. Staff actions POST here; a few
// server-side events (public bookings) are written directly.

export interface AuditEntry {
    id: number
    branchId: string
    actor: string
    action: string
    description: string
    createdAt: string
}

interface AuditRow {
    id: number
    branch_id: string
    actor: string
    action: string
    description: string
    created_at: string
}

function toEntry(row: AuditRow): AuditEntry {
    return {
        id: row.id,
        branchId: row.branch_id,
        actor: row.actor,
        action: row.action,
        description: row.description,
        createdAt: row.created_at,
    }
}

export async function createAuditEntry(input: {
    branchId: string
    actor: string
    action: string
    description: string
}): Promise<AuditEntry> {
    const result = await pool.query<AuditRow>(
        `INSERT INTO audit_log (branch_id, actor, action, description)
         VALUES ($1, $2, $3, $4) RETURNING *`,
        [input.branchId, input.actor, input.action, input.description],
    )
    return toEntry(result.rows[0])
}

/** Newest first; capped so the dashboard payload stays bounded. */
export async function listAuditEntries(branchId?: string, limit = 500): Promise<AuditEntry[]> {
    const where = branchId ? "WHERE branch_id = $2" : ""
    const params: (string | number)[] = branchId ? [limit, branchId] : [limit]
    const result = await pool.query<AuditRow>(
        `SELECT * FROM audit_log ${where} ORDER BY created_at DESC, id DESC LIMIT $1`,
        params,
    )
    return result.rows.map(toEntry)
}
