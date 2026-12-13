import { pool } from "../../config/db"

// Creates the walkin_queue table. Run via src/migrate.ts: npm run migrate

export async function migrateQueue() {
    await pool.query(`
        DO $$ BEGIN
            CREATE TYPE queue_status AS ENUM ('waiting', 'seated', 'removed');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    `)

    await pool.query(`
        CREATE TABLE IF NOT EXISTS walkin_queue (
            id SERIAL PRIMARY KEY,
            branch_id TEXT NOT NULL,
            customer_name TEXT NOT NULL DEFAULT 'Walk-in',
            service TEXT NOT NULL,
            barber TEXT NOT NULL,
            status queue_status NOT NULL DEFAULT 'waiting',
            added_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            resolved_at TIMESTAMPTZ
        );
    `)

    // The barber's id; older rows only have the free-text `barber` name, so this stays nullable.
    await pool.query("ALTER TABLE walkin_queue ADD COLUMN IF NOT EXISTS barber_id TEXT")

    await pool.query(
        "CREATE INDEX IF NOT EXISTS walkin_queue_branch_status_idx ON walkin_queue (branch_id, status)",
    )
}
