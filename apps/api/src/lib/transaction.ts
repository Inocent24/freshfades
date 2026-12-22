import type { PoolClient } from "pg"
import { pool } from "../config/db"

/** Runs `work` in one transaction: commits when it returns, rolls back when it throws. */
export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        const result = await work(client)
        await client.query("COMMIT")
        return result
    } catch (error) {
        // A failed rollback (dropped connection) must not replace the error that caused it.
        await client.query("ROLLBACK").catch(() => undefined)
        throw error
    } finally {
        client.release()
    }
}
