import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { pool } from "../src/config/db"
import { runMigrations } from "../src/migrations"
import { resetDb, setupTestDb } from "./helpers"

const count = async (table: "services" | "inventory_items") =>
    Number((await pool.query(`SELECT count(*) AS count FROM ${table}`)).rows[0].count)

/** Back to an empty, never-seeded state (services is not part of resetDb). */
async function forgetDefaults() {
    await resetDb()
    await pool.query("DELETE FROM services")
}

beforeAll(async () => {
    await setupTestDb()
})

afterAll(async () => {
    await forgetDefaults()
    await runMigrations()
    await pool.end()
})

describe("default services and products", () => {
    it("are seeded into a fresh database", async () => {
        await forgetDefaults()
        await runMigrations()
        expect(await count("services")).toBeGreaterThan(0)
        expect(await count("inventory_items")).toBeGreaterThan(0)
    })

    it("do not come back after a rename or a delete", async () => {
        await forgetDefaults()
        await runMigrations()
        const services = await count("services")
        const items = await count("inventory_items")
        await pool.query("UPDATE services SET name = 'Renamed Trim' WHERE name = 'Beard Trim'")
        await pool.query("DELETE FROM inventory_items WHERE name = 'Styling Clay Wax' AND branch_id = 'mulanje'")
        await runMigrations()
        expect(await count("services")).toBe(services)
        expect(await count("inventory_items")).toBe(items - 1)
    })

    it("stay gone when every product has been deleted", async () => {
        await pool.query("DELETE FROM inventory_items")
        await runMigrations()
        expect(await count("inventory_items")).toBe(0)
    })

    it("only mark an existing database that has rows but no marker", async () => {
        await forgetDefaults()
        await pool.query("INSERT INTO services (name, price) VALUES ('Only Service', 1000)")
        await pool.query(
            "INSERT INTO inventory_items (branch_id, name, category, stock, price) VALUES ('mulanje', 'Only Item', 'Hair', 1, 1000)",
        )
        await runMigrations()
        expect(await count("services")).toBe(1)
        expect(await count("inventory_items")).toBe(1)
        const markers = await pool.query("SELECT name FROM seed_markers ORDER BY name")
        expect(markers.rows.map((row) => row.name)).toEqual(["inventory_items", "services"])
    })
})
