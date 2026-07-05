import { Pool } from "pg"
import { env } from "./env"

export const pool = new Pool({ connectionString: env.DATABASE_URL })

/** Fails fast at startup if PostgreSQL is unreachable. */
export async function assertDbConnection(): Promise<void> {
    await pool.query("SELECT 1")
}
