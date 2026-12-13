import { pool } from "../../config/db"

// Creates the expenses table (owner-recorded business costs, incl. product purchases that feed inventory).
// Run via src/migrate.ts: npm run migrate

export async function migrateExpenses() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS expenses (
            id SERIAL PRIMARY KEY,
            branch_id TEXT NOT NULL,
            category TEXT NOT NULL,
            description TEXT,
            amount INTEGER NOT NULL CHECK (amount > 0),
            expense_date DATE NOT NULL,
            inventory_item_id INTEGER NULL REFERENCES inventory_items(id) ON DELETE SET NULL,
            product_name TEXT,
            quantity INTEGER CHECK (quantity IS NULL OR quantity > 0),
            unit_cost INTEGER CHECK (unit_cost IS NULL OR unit_cost >= 0),
            created_by TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)
    await pool.query(`CREATE INDEX IF NOT EXISTS expenses_branch_date_idx ON expenses (branch_id, expense_date);`)
}
