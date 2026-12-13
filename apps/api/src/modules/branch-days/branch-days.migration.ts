import { pool } from "../../config/db"

// Creates the branch_days table (explicit open / closed record per branch per day,
// used by the forecast service to tell "no sales" from "shop closed").
// Run via src/migrate.ts: npm run migrate

export async function migrateBranchDays() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS branch_days (
            branch_id TEXT NOT NULL,
            day DATE NOT NULL,
            status TEXT NOT NULL CHECK (status IN ('open', 'closed')),
            opened_at TIMESTAMPTZ,
            closed_at TIMESTAMPTZ,
            updated_by TEXT,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            PRIMARY KEY (branch_id, day)
        );
    `)
}
