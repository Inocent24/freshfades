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
    connectionTimeoutMillis: 10_000,
})

// A dropped connection emits "error"; with no listener that ends the process. The pool reports idle
// clients, and each client needs its own listener for while it is checked out. The pool replaces it.
pool.on("error", (error) => console.error("Database pool error:", error.message))
pool.on("connect", (client) => {
    client.on("error", (error) => console.error("Database connection error:", error.message))
})

/** Fails fast at startup if PostgreSQL is unreachable. */
export async function assertDbConnection(): Promise<void> {
    await pool.query("SELECT 1")
}
