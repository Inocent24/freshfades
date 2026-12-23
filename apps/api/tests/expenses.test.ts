import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await pool.query("TRUNCATE expenses RESTART IDENTITY")
    await seedUsers()
})

afterAll(async () => {
    await pool.end()
})

const as = (user: string) => ({ Authorization: `Bearer ${tokenFor(user)}` })
const create = (expenseDate: string) =>
    request(app)
        .post("/api/expenses")
        .set(as("owner"))
        .send({ branchId: "mulanje", category: "Rent", expenseDate, amount: 50000 })
const countRows = async (table: "expenses" | "audit_log") =>
    (await pool.query(`SELECT COUNT(*)::int AS count FROM ${table}`)).rows[0].count

describe("expense dates", () => {
    it("rejects a date that doesn't exist and records nothing", async () => {
        const res = await create("2026-02-30")
        expect(res.status).toBe(400)
        expect(await countRows("expenses")).toBe(0)
        expect(await countRows("audit_log")).toBe(0)
    })

    it("accepts 29 February in a leap year", async () => {
        const res = await create("2028-02-29")
        expect(res.status).toBe(201)
        expect(res.body.expense.expenseDate).toBe("2028-02-29")
    })

    it("rejects a list filter that doesn't exist", async () => {
        const res = await request(app).get("/api/expenses?from=2026-02-30").set(as("owner"))
        expect(res.status).toBe(400)
        expect(res.body.error).toBe("Choose a real date")
    })
})
