import bcrypt from "bcryptjs"
import { pool } from "../../config/db"

// Creates the users table and seeds the demo accounts.
// Run with: npm run migrate

const DEMO_ACCOUNTS = [
    { username: "owner", password: "owner123", role: "owner", branchId: null },
    { username: "mgr-mulanje", password: "mgr123", role: "manager", branchId: "mulanje" },
    { username: "mgr-kamuzu", password: "mgr123", role: "manager", branchId: "salima-kamuzu" },
    { username: "mgr-town", password: "mgr123", role: "manager", branchId: "salima-town" },
] as const

async function migrate() {
    await pool.query(`
        DO $$ BEGIN
            CREATE TYPE user_role AS ENUM ('owner', 'manager');
        EXCEPTION WHEN duplicate_object THEN NULL;
        END $$;
    `)

    await pool.query(`
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            username TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            role user_role NOT NULL,
            branch_id TEXT,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    for (const account of DEMO_ACCOUNTS) {
        const passwordHash = await bcrypt.hash(account.password, 10)
        await pool.query(
            `INSERT INTO users (username, password_hash, role, branch_id)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (username) DO NOTHING`,
            [account.username, passwordHash, account.role, account.branchId],
        )
    }

    const { rows } = await pool.query<{ count: string }>("SELECT count(*) FROM users")
    console.log(`✓ users table ready — ${rows[0].count} accounts`)
    await pool.end()
}

migrate().catch((error) => {
    console.error("Migration failed:", error)
    process.exit(1)
})
