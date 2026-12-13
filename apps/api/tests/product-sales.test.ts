import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
    await seedBarbers()
    await pool.query(
        "INSERT INTO inventory_items (branch_id, name, category, stock, price) VALUES ('mulanje', 'Pomade', 'Hair', 5, 15000)",
    )
})

afterAll(async () => {
    await pool.end()
})

const sell = (overrides: Record<string, unknown>) =>
    request(app)
        .post("/api/payments")
        .set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
        .send({ type: "product", productName: "Pomade", quantity: 1, customerName: "Walk-in", method: "cash", ...overrides })

const stock = async () => (await pool.query("SELECT stock FROM inventory_items WHERE name = 'Pomade'")).rows[0].stock

describe("product sale amounts come from inventory", () => {
    it("ignores a tampered unitPrice and totalAmount", async () => {
        const res = await sell({ quantity: 2, unitPrice: 1, totalAmount: 1 })
        expect(res.status).toBe(201)
        expect(res.body.payment.unitPrice).toBe(15000)
        expect(res.body.payment.totalAmount).toBe(30000)
        expect((await pool.query("SELECT unit_price, total_amount FROM payments")).rows[0]).toEqual({
            unit_price: 15000,
            total_amount: 30000,
        })
        expect(await stock()).toBe(3)
    })

    it.each([undefined, "", "   "])("records a sale with no customer name (%s)", async (customerName) => {
        const res = await sell({ customerName })
        expect(res.status).toBe(201)
        expect(res.body.payment.customerName).toBe("")
    })

    it("works without client amounts", async () => {
        const res = await sell({ quantity: 1 })
        expect(res.status).toBe(201)
        expect(res.body.payment.totalAmount).toBe(15000)
    })

    it.each([0, -1])("rejects quantity %i", async (quantity) => {
        const res = await sell({ quantity, totalAmount: 15000, unitPrice: 15000 })
        expect(res.status).toBe(400)
        expect(await stock()).toBe(5)
    })

    it("rejects more than the stock and leaves it unchanged", async () => {
        const res = await sell({ quantity: 6 })
        expect(res.status).toBe(400)
        expect(res.body.error).toBe("Insufficient stock at this branch")
        expect(await stock()).toBe(5)
    })

    it("rejects an unknown product", async () => {
        const res = await sell({ productName: "Nonexistent" })
        expect(res.status).toBe(400)
        expect(res.body.error).toBe("Unknown product at this branch")
    })
})
