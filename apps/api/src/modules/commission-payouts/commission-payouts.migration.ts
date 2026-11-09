import { pool } from "../../config/db"

// Creates the commission_payouts table: one row per "Mark as paid" for a barber, branch and
// Monday-Sunday pay week. Voiding keeps the row (voided_at set); only one active row may exist.
// No foreign keys on purpose: payroll history must survive a barber being removed.
// Run via src/migrate.ts: npm run migrate

export async function migrateCommissionPayouts() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS commission_payouts (
            id SERIAL PRIMARY KEY,
            branch_id TEXT NOT NULL,
            barber_id TEXT NOT NULL,
            barber_name TEXT NOT NULL,
            week_start DATE NOT NULL CHECK (EXTRACT(ISODOW FROM week_start) = 1),
            services INTEGER NOT NULL CHECK (services >= 0),
            revenue INTEGER NOT NULL CHECK (revenue >= 0),
            rate INTEGER NOT NULL,
            amount INTEGER NOT NULL CHECK (amount > 0),
            paid_by TEXT NOT NULL,
            paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            voided_by TEXT,
            voided_at TIMESTAMPTZ
        );
        CREATE UNIQUE INDEX IF NOT EXISTS commission_payouts_active_idx
            ON commission_payouts (branch_id, barber_id, week_start) WHERE voided_at IS NULL;
        CREATE INDEX IF NOT EXISTS commission_payouts_week_idx
            ON commission_payouts (branch_id, week_start);
    `)
}
