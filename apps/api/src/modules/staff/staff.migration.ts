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
}

const DEFAULT_BARBERS: { id: string; branchId: string; name: string }[] = [
    { id: "chisomo", branchId: "mulanje", name: "Chisomo Phiri" },
    { id: "kondwani", branchId: "salima-kamuzu", name: "Kondwani Mwale" },
    { id: "takondwa", branchId: "salima-town", name: "Takondwa Banda" },
]

// Creates the barbers table and seeds the 3 existing barbers. This is separate from
// staff_clock_events — clock events, booking, and the walk-in queue still accept any of the
// hardcoded BARBER_NAMES regardless of branch; this table exists only to list barbers by
// branch (GET below). Commission is a branch policy (BRANCH_COMMISSION_RATES in
// constants/directory.ts), not a per-barber column — dropped below since an earlier version
// stored the rate per barber, which let a barber's rate diverge from their branch's policy.
export async function migrateBarbers() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS barbers (
            id TEXT PRIMARY KEY,
            branch_id TEXT NOT NULL,
            name TEXT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    await pool.query("ALTER TABLE barbers DROP COLUMN IF EXISTS commission_rate")

    await pool.query("ALTER TABLE barbers ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT true")

    // One active barber of a given name per branch (case-insensitive) — a soft-deleted
    // barber's name frees up immediately since only active=true rows are checked.
    await pool.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS barbers_branch_name_active_idx
        ON barbers (branch_id, lower(name)) WHERE active = true
    `)

    for (const barber of DEFAULT_BARBERS) {
        await pool.query(
            `INSERT INTO barbers (id, branch_id, name)
             VALUES ($1, $2, $3)
             ON CONFLICT (id) DO NOTHING`,
            [barber.id, barber.branchId, barber.name],
        )
    }
}
