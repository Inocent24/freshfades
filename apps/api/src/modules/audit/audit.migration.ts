import { pool } from "../../config/db"

export async function migrateAudit(): Promise<void> {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS audit_log (
            id SERIAL PRIMARY KEY,
            branch_id TEXT NOT NULL,
            actor TEXT NOT NULL,
            action TEXT NOT NULL,
            description TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    `)
    // Null = the action isn't tied to one branch (e.g. an owner's gallery upload).
    await pool.query("ALTER TABLE audit_log ALTER COLUMN branch_id DROP NOT NULL")
    await pool.query("CREATE INDEX IF NOT EXISTS audit_log_branch_created_idx ON audit_log (branch_id, created_at DESC)")
}
