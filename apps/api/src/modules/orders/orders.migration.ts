import { pool } from "../../config/db"

// Creates the product_orders table. Run via src/migrate.ts: npm run migrate

export async function migrateOrders() {
    await pool.query(`
        DO $$ BEGIN
            CREATE TYPE order_status AS ENUM ('pending', 'ready', 'collected', 'cancelled');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    `)

    await pool.query(`
        CREATE TABLE IF NOT EXISTS product_orders (
            id SERIAL PRIMARY KEY,
            branch_id TEXT NOT NULL,
            customer_name TEXT NOT NULL,
            customer_phone TEXT NOT NULL,
            items JSONB NOT NULL,
            total_amount INTEGER NOT NULL,
            collection_time TIMESTAMPTZ NOT NULL,
            status order_status NOT NULL DEFAULT 'pending',
            notes TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    await pool.query(
        "CREATE INDEX IF NOT EXISTS product_orders_branch_status_idx ON product_orders (branch_id, status)",
    )
}
