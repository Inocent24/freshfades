import type { PoolClient } from "pg"
import { pool } from "../config/db"

/**
 * Inserts default rows one time only. Migrations run on every production start, so without the
 * marker a renamed or deleted default would come back. A table that already has rows but no
 * marker is an existing database: it is only marked. `table` must be a constant, never user input.
 */
export async function seedOnce(name: string, table: string, seed: (client: PoolClient) => Promise<void>): Promise<void> {
    const client = await pool.connect()
    try {
        await client.query("BEGIN")
        // Held until the transaction ends, so two servers starting together can't both seed.
        await client.query("SELECT pg_advisory_xact_lock(hashtext('seed_once'))")
        await client.query(
            "CREATE TABLE IF NOT EXISTS seed_markers (name TEXT PRIMARY KEY, created_at TIMESTAMPTZ NOT NULL DEFAULT now())",
        )
        const marker = await client.query("SELECT 1 FROM seed_markers WHERE name = $1", [name])
        if (marker.rows.length === 0) {
            const existing = await client.query(`SELECT 1 FROM ${table} LIMIT 1`)
            if (existing.rows.length === 0) await seed(client)
            await client.query("INSERT INTO seed_markers (name) VALUES ($1)", [name])
        }
        await client.query("COMMIT")
    } catch (error) {
        await client.query("ROLLBACK")
        throw error
    } finally {
        client.release()
    }
}
