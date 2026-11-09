import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import bcrypt from "bcryptjs"
import { pool } from "../src/config/db"
import { createFirstOwner } from "../src/modules/users/users.service"
import { resetDb, setupTestDb } from "./helpers"

beforeAll(setupTestDb)

beforeEach(resetDb)

afterAll(async () => {
    await pool.end()
})

describe("createFirstOwner", () => {
    it("creates an owner who must change a verifiable password", async () => {
        const owner = await createFirstOwner({ username: "boss", password: "correct-horse-1", email: "boss@example.test" })
        expect(owner.role).toBe("owner")

        const row = (await pool.query("SELECT * FROM users WHERE username = 'boss'")).rows[0]
        expect(row.must_change_password).toBe(true)
        expect(row.branch_id).toBeNull()
        expect(row.email).toBe("boss@example.test")
        expect(row.password_hash).not.toContain("correct-horse-1")
        expect(await bcrypt.compare("correct-horse-1", row.password_hash)).toBe(true)
    })

    it("stores the username trimmed and lowercased so the login lookup finds it", async () => {
        await createFirstOwner({ username: "  OWNER ", password: "correct-horse-1" })
        const found = await pool.query("SELECT username FROM users WHERE username = $1", ["owner"])
        expect(found.rows).toEqual([{ username: "owner" }])
    })

    it("refuses a second owner and creates nothing", async () => {
        await createFirstOwner({ username: "boss", password: "correct-horse-1" })
        await expect(createFirstOwner({ username: "second", password: "correct-horse-2" })).rejects.toThrow(
            /already exists/,
        )
        const count = await pool.query("SELECT count(*)::int AS n FROM users")
        expect(count.rows[0].n).toBe(1)
    })

    it("refuses a too-short password", async () => {
        await expect(createFirstOwner({ username: "boss", password: "short" })).rejects.toThrow(/at least 8/)
        const count = await pool.query("SELECT count(*)::int AS n FROM users")
        expect(count.rows[0].n).toBe(0)
    })
})
