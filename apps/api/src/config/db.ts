import { Pool } from "pg"
import { env } from "./env"

export const pool = new Pool({
    connectionString: env.DATABASE_URL,
    // Most hosted Postgres providers require SSL but present a self-signed/
    // provider chain cert, so full verification isn't practical here.
    ssl: env.NODE_ENV === "production" ? { rejectUnauthorized: false } : undefined,
})

/** Fails fast at startup if PostgreSQL is unreachable. */
export async function assertDbConnection(): Promise<void> {
    await pool.query("SELECT 1")
}
