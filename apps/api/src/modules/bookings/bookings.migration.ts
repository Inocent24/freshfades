import { pool } from "../../config/db"

// Creates the bookings table. Run via src/migrate.ts: npm run migrate

export async function migrateBookings() {
    await pool.query(`
        DO $$ BEGIN
            CREATE TYPE booking_status AS ENUM ('confirmed', 'in_progress', 'completed', 'no_show', 'cancelled');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    `)

    await pool.query(`
        CREATE TABLE IF NOT EXISTS bookings (
            id SERIAL PRIMARY KEY,
            branch_id TEXT NOT NULL,
            services TEXT[] NOT NULL,
            barber TEXT NOT NULL,
            customer_name TEXT NOT NULL,
            customer_phone TEXT NOT NULL DEFAULT '',
            booking_date DATE NOT NULL DEFAULT CURRENT_DATE,
            time_slot TEXT NOT NULL,
            price TEXT NOT NULL DEFAULT '',
            status booking_status NOT NULL DEFAULT 'confirmed',
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    await pool.query(
        "CREATE INDEX IF NOT EXISTS bookings_branch_date_idx ON bookings (branch_id, booking_date)",
    )

    await pool.query("ALTER TABLE bookings ADD COLUMN IF NOT EXISTS notes TEXT")

    // Legacy conversion: pre-existing installs have a single `service TEXT` column —
    // rename it to `services` and widen it to TEXT[] (existing rows become 1-element arrays).
    // Idempotent: once renamed, the `service` column no longer exists and this is a no-op.
    const legacy = await pool.query(
        "SELECT 1 FROM information_schema.columns WHERE table_name = 'bookings' AND column_name = 'service'",
    )
    if (legacy.rows.length > 0) {
        await pool.query("ALTER TABLE bookings RENAME COLUMN service TO services")
        await pool.query("ALTER TABLE bookings ALTER COLUMN services TYPE TEXT[] USING ARRAY[services]")
    }

    // Named barbers are guarded by this index: two customers submitting the same
    // branch+barber+date+time can't both succeed. "Any Available" is limited by the
    // branch's barber capacity in the service, under an advisory lock. Cancelled
    // bookings are excluded so their slot can be rebooked.
    await pool.query(`
        CREATE UNIQUE INDEX IF NOT EXISTS bookings_no_named_double_booking_idx
        ON bookings (branch_id, barber, booking_date, time_slot)
        WHERE status != 'cancelled' AND barber != 'Any Available'
    `)
    await pool.query("DROP INDEX IF EXISTS bookings_no_double_booking_idx")
}
