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

const DEFAULT_BARBERS: { id: string; branchId: string; name: string; commissionRate: number }[] = [
    { id: "chisomo", branchId: "mulanje", name: "Chisomo Phiri", commissionRate: 30 },
    { id: "kondwani", branchId: "salima-kamuzu", name: "Kondwani Mwale", commissionRate: 35 },
    { id: "takondwa", branchId: "salima-town", name: "Takondwa Banda", commissionRate: 35 },
]

// Creates the barbers table (branch + commission rate) and seeds the 3 existing barbers.
// This is separate from staff_clock_events — clock events, booking, and the walk-in queue
// still accept any of the hardcoded BARBER_NAMES regardless of branch; this table exists
// only to back commission-rate management (GET/PATCH below) and the weekly commission calc.
export async function migrateBarbers() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS barbers (
            id TEXT PRIMARY KEY,
            branch_id TEXT NOT NULL,
            name TEXT NOT NULL,
            commission_rate INTEGER NOT NULL DEFAULT 30,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    for (const barber of DEFAULT_BARBERS) {
        await pool.query(
            `INSERT INTO barbers (id, branch_id, name, commission_rate)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (id) DO NOTHING`,
            [barber.id, barber.branchId, barber.name, barber.commissionRate],
        )
    }
}
