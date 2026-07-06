import { pool } from "../../config/db"

// Creates the staff_clock_events table. Run via src/migrate.ts: npm run migrate

export async function migrateStaff() {
    await pool.query(`
        DO $$ BEGIN
            CREATE TYPE clock_action AS ENUM ('in', 'out');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    `)

    await pool.query(`
        CREATE TABLE IF NOT EXISTS staff_clock_events (
            id SERIAL PRIMARY KEY,
            branch_id TEXT NOT NULL,
            barber_id TEXT NOT NULL,
            action clock_action NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    await pool.query(
        "CREATE INDEX IF NOT EXISTS staff_clock_branch_time_idx ON staff_clock_events (branch_id, barber_id, created_at)",
    )

    console.log("✓ staff_clock_events table ready")
}
