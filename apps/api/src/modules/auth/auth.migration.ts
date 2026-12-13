import bcrypt from "bcryptjs"
import { pool } from "../../config/db"
import { env } from "../../config/env"

// Creates the users table and seeds the demo accounts.
// Run via src/migrate.ts: npm run migrate

const DEMO_ACCOUNTS = [
    { username: "owner", password: "owner123", role: "owner", branchId: null },
    { username: "mgr-mulanje", password: "mgr123", role: "manager", branchId: "mulanje" },
    { username: "mgr-kamuzu", password: "mgr123", role: "manager", branchId: "salima-kamuzu" },
    { username: "mgr-town", password: "mgr123", role: "manager", branchId: "salima-town" },
] as const

export async function migrateAuth() {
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

    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS email TEXT;`)
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS must_change_password BOOLEAN NOT NULL DEFAULT false;`)
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT true;`)
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;`)
    // Bumped on every password change/reset so tokens issued before it stop working.
    await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 0;`)
    await pool.query(
        `CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_idx ON users (lower(email)) WHERE email IS NOT NULL;`,
    )

    // Demo accounts use well-known passwords — never seed them into a production
    // database, and force a rotation on first login rather than leaving that
    // well-known password live indefinitely.
    if (env.NODE_ENV !== "production") {
        for (const account of DEMO_ACCOUNTS) {
            const passwordHash = await bcrypt.hash(account.password, 10)
            await pool.query(
                `INSERT INTO users (username, password_hash, role, branch_id, must_change_password)
                 VALUES ($1, $2, $3, $4, true)
                 ON CONFLICT (username) DO NOTHING`,
                [account.username, passwordHash, account.role, account.branchId],
            )
        }
    }

    await pool.query(`
        CREATE TABLE IF NOT EXISTS password_reset_tokens (
            id SERIAL PRIMARY KEY,
            user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            token_hash TEXT UNIQUE NOT NULL,
            expires_at TIMESTAMPTZ NOT NULL,
            used_at TIMESTAMPTZ,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
    `)

    // 'reset' = forgot-password / owner reset link, 'invite' = first-time account setup link.
    await pool.query(`ALTER TABLE password_reset_tokens ADD COLUMN IF NOT EXISTS purpose TEXT NOT NULL DEFAULT 'reset';`)

    if (env.NODE_ENV !== "production") {
        const DEMO_EMAILS: [string, string][] = [
            ["owner", "owner@freshfades.dev"],
            ["mgr-mulanje", "mgr-mulanje@freshfades.dev"],
            ["mgr-kamuzu", "mgr-kamuzu@freshfades.dev"],
            ["mgr-town", "mgr-town@freshfades.dev"],
        ]
        for (const [username, email] of DEMO_EMAILS) {
            await pool.query(`UPDATE users SET email = $1 WHERE username = $2 AND email IS NULL`, [email, username])
        }
    }
}
