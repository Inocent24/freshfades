import { pool } from "../../config/db"

// Server-side audit trail — previously localStorage-only on the web app, which
// meant each device saw only its own history. Staff actions POST here; a few
// server-side events (public bookings) are written directly.

export interface AuditEntry {
    id: number
    /** Null when the action isn't tied to one branch. */
    branchId: string | null
    actor: string
    action: string
    description: string
    createdAt: string
}

interface AuditRow {
    id: number
    branch_id: string | null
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

export async function createAuditEntry(
    input: {
        branchId: string | null
        actor: string
        action: string
        description: string
    },
    /** Pass a transaction client to write the entry atomically with other changes. */
    db: Pick<typeof pool, "query"> = pool,
): Promise<AuditEntry> {
    const result = await db.query<AuditRow>(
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

/**
 * Inserts an audit entry unless an identical one (same actor, action, branch and
 * description) exists within the window. An advisory lock serialises concurrent
 * identical calls — React StrictMode double-fires effects in dev. Returns whether
 * a row was inserted.
 */
export async function createAuditEntryDeduped(
    input: { branchId: string; actor: string; action: string; description: string },
    windowMinutes = 5,
): Promise<boolean> {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [
            `${input.actor}|${input.action}|${input.branchId}|${input.description}`,
        ])
        const existing = await client.query(
            `SELECT 1 FROM audit_log
             WHERE actor = $1 AND action = $2 AND branch_id = $3 AND description = $4
                AND created_at > now() - make_interval(mins => $5)
             LIMIT 1`,
            [input.actor, input.action, input.branchId, input.description, windowMinutes],
        )
        let inserted = false
        if (existing.rowCount === 0) {
            await client.query(
                "INSERT INTO audit_log (branch_id, actor, action, description) VALUES ($1, $2, $3, $4)",
                [input.branchId, input.actor, input.action, input.description],
            )
            inserted = true
        }
        await client.query("COMMIT")
        return inserted
    } catch (error) {
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}
