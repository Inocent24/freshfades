import { pool } from "../../config/db"

// Creates the events table — append-only event log for server-side product analytics.
// Never deleted from; only ever inserted into and read from. Run via src/migrate.ts: npm run migrate

export async function migrateAnalytics() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS events (
            id SERIAL PRIMARY KEY,
            user_id TEXT,
            event_type VARCHAR(50) NOT NULL,
            event_data JSONB,
            user_agent TEXT,
            ip_address TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)
    await pool.query("CREATE INDEX IF NOT EXISTS events_user_created_idx ON events (user_id, created_at)")
    await pool.query("CREATE INDEX IF NOT EXISTS events_type_created_idx ON events (event_type, created_at)")
}
