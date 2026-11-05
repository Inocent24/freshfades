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

    // Payments created when an order is collected link back to it, so deleting one
    // can reverse the whole order. Requires product_orders (see src/migrations.ts order).
    await pool.query(
        "ALTER TABLE payments ADD COLUMN IF NOT EXISTS order_id INTEGER REFERENCES product_orders(id) ON DELETE SET NULL",
    )
    await pool.query("CREATE INDEX IF NOT EXISTS payments_order_idx ON payments (order_id) WHERE order_id IS NOT NULL")
    // Backfill from the legacy "Order #<id> — reserved for collection" note, only where that order still exists.
    const backfill = await pool.query(`
        UPDATE payments p SET order_id = o.id
        FROM product_orders o
        WHERE p.order_id IS NULL
          AND p.notes ~ '^Order #[0-9]{1,9}([^0-9]|$)'
          AND o.id = substring(p.notes from '^Order #([0-9]{1,9})')::int
    `)
    if (backfill.rowCount) console.log(`payments: linked ${backfill.rowCount} order payments to their orders`)
}
