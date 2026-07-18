import { Pool } from "pg"
import { env } from "./env"

export const pool = new Pool({
    connectionString: env.DATABASE_URL,
    // Most hosted Postgres providers require SSL but present a self-signed/
    // provider chain cert; set DATABASE_SSL_STRICT=true once a verifiable CA
    // chain is available to enforce full certificate verification.
    ssl:
        env.NODE_ENV === "production"
            ? { rejectUnauthorized: env.DATABASE_SSL_STRICT }
            : undefined,
})

/** Fails fast at startup if PostgreSQL is unreachable. */
export async function assertDbConnection(): Promise<void> {
    await pool.query("SELECT 1")
}
