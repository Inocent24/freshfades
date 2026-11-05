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

    // Product sales point at the inventory item they sold (by id), so renaming an item no
    // longer breaks stock restoration on delete. Requires inventory_items (see migrations.ts order).
    await pool.query(
        "ALTER TABLE payments ADD COLUMN IF NOT EXISTS inventory_item_id INTEGER REFERENCES inventory_items(id) ON DELETE SET NULL",
    )
    // Exact branch + name match only; sales that don't match stay NULL (their stock is never auto-restored).
    await pool.query(`
        UPDATE payments p SET inventory_item_id = i.id
        FROM inventory_items i
        WHERE p.inventory_item_id IS NULL
          AND p.type = 'product'
          AND i.branch_id = p.branch_id
          AND i.name = p.product_name
    `)
    const unmatched = await pool.query<{ id: number; branch_id: string; product_name: string | null }>(
        "SELECT id, branch_id, product_name FROM payments WHERE type = 'product' AND inventory_item_id IS NULL ORDER BY id",
    )
    if (unmatched.rows.length > 0) {
        console.log(`payments: ${unmatched.rows.length} product sales could not be matched to an inventory item`)
        for (const row of unmatched.rows.slice(0, 20)) console.log(`${row.id} | ${row.branch_id} | ${row.product_name}`)
    }

    // Tips are stored apart from the service price: total_amount = price + tip, and commission
    // is computed on total_amount - tip_amount only.
    await pool.query("ALTER TABLE payments ADD COLUMN IF NOT EXISTS tip_amount INTEGER NOT NULL DEFAULT 0")
    await pool.query(`
        DO $$ BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'payments_tip_amount_check' AND conrelid = 'payments'::regclass) THEN
                ALTER TABLE payments ADD CONSTRAINT payments_tip_amount_check CHECK (tip_amount >= 0);
            END IF;
        END $$;
    `)
}
