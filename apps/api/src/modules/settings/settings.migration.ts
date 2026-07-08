import { pool } from "../../config/db"

// Creates the branch_settings table. Run via src/migrate.ts: npm run migrate

export async function migrateSettings() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS branch_settings (
            id SERIAL PRIMARY KEY,
            branch_id TEXT NOT NULL UNIQUE,
            daily_revenue_target INTEGER,
            updated_by TEXT,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)
}
