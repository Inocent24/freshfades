import { pool } from "../../config/db"
import { seedOnce } from "../../lib/seed-once"
import { BRANCH_IDS } from "../../constants/directory"

// Creates the inventory_items table and seeds default stock per branch.
// Run via src/migrate.ts: npm run migrate

const DEFAULT_ITEMS: { name: string; category: string; stock: number; price: number }[] = [
    { name: "Signature Matte Pomade", category: "Hair", stock: 3, price: 15000 },
    { name: "Sandalwood Beard Elixir", category: "Beard", stock: 2, price: 18000 },
    { name: "Black Mask Treatment", category: "Skin", stock: 4, price: 12000 },
    { name: "Styling Clay Wax", category: "Styling", stock: 11, price: 9500 },
    { name: "Pro-Series Cordless Clipper", category: "Tools", stock: 7, price: 85000 },
    { name: "Precision Beard Trimmer", category: "Tools", stock: 5, price: 45000 },
]

export async function migrateInventory() {
    await pool.query(`
        CREATE TABLE IF NOT EXISTS inventory_items (
            id SERIAL PRIMARY KEY,
            branch_id TEXT NOT NULL,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
            price INTEGER NOT NULL DEFAULT 0,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            UNIQUE (branch_id, name)
        );
    `)

    await pool.query(`ALTER TABLE inventory_items ADD COLUMN IF NOT EXISTS image_url TEXT;`)

    // Once only (lib/seed-once.ts), so renamed or deleted default products stay gone.
    await seedOnce("inventory_items", "inventory_items", async (client) => {
        for (const branchId of BRANCH_IDS) {
            for (const item of DEFAULT_ITEMS) {
                await client.query(
                    `INSERT INTO inventory_items (branch_id, name, category, stock, price)
                     VALUES ($1, $2, $3, $4, $5)
                     ON CONFLICT (branch_id, name) DO NOTHING`,
                    [branchId, item.name, item.category, item.stock, item.price],
                )
            }
        }
    })
}
