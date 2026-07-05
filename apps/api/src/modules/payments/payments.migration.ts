import { pool } from "../../config/db"

// Creates the payments table. Run via src/migrate.ts: npm run migrate

export async function migratePayments() {
    await pool.query(`
        DO $$ BEGIN
            CREATE TYPE payment_type AS ENUM ('service', 'product');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    `)

    await pool.query(`
        DO $$ BEGIN
            CREATE TYPE payment_method AS ENUM ('mpamba', 'airtel', 'bank', 'cash');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    `)

    await pool.query(`
        CREATE TABLE IF NOT EXISTS payments (
            id SERIAL PRIMARY KEY,
            branch_id TEXT NOT NULL,
            cashier TEXT NOT NULL,
            customer_name TEXT NOT NULL,
            type payment_type NOT NULL,
            service_name TEXT,
            product_name TEXT,
            barber_id TEXT,
            quantity INTEGER,
            unit_price INTEGER,
            total_amount INTEGER NOT NULL,
            payment_method payment_method NOT NULL,
            reference_number TEXT,
            notes TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    await pool.query(
        "CREATE INDEX IF NOT EXISTS payments_branch_created_idx ON payments (branch_id, created_at)",
    )

    console.log("✓ payments table ready")
}
