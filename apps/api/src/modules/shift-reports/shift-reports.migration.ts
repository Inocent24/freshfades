import { pool } from "../../config/db"

// Creates the shift_reports table (the manager's end-of-day note to the owner).
// Run via src/migrate.ts: npm run migrate

export async function migrateShiftReports() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS shift_reports (
            id SERIAL PRIMARY KEY,
            branch_id TEXT NOT NULL,
            submitted_by TEXT NOT NULL,
            day DATE NOT NULL,
            revenue INTEGER NOT NULL,
            payments_count INTEGER NOT NULL,
            no_shows INTEGER NOT NULL,
            issues TEXT,
            inventory_requests TEXT,
            notes TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)
    await pool.query(
        "CREATE INDEX IF NOT EXISTS shift_reports_branch_created_idx ON shift_reports (branch_id, created_at DESC)",
    )
}
