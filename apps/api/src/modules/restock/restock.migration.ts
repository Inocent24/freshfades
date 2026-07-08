import { pool } from "../../config/db"

// Creates the restock_requests table. Run via src/migrate.ts: npm run migrate

export async function migrateRestock() {
    await pool.query(`
        DO $$ BEGIN
            CREATE TYPE restock_status AS ENUM ('pending', 'approved', 'rejected');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    `)

    await pool.query(`
        CREATE TABLE IF NOT EXISTS restock_requests (
            id SERIAL PRIMARY KEY,
            branch_id TEXT NOT NULL,
            requested_by TEXT NOT NULL,
            product_name TEXT NOT NULL,
            current_stock INTEGER NOT NULL,
            requested_quantity INTEGER NOT NULL,
            reason TEXT,
            status restock_status NOT NULL DEFAULT 'pending',
            reviewed_by TEXT,
            reviewed_at TIMESTAMPTZ,
            review_note TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    await pool.query(
        "CREATE INDEX IF NOT EXISTS restock_requests_branch_status_idx ON restock_requests (branch_id, status)",
    )
}
