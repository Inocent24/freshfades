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

const auth = () => ({ Authorization: `Bearer ${tokenFor("mgr-mulanje")}` })
const TODAY = new Date().toISOString().slice(0, 10)

// Haircut & Shave (10000) + 2000 tip paid by cash; Pomade (15000) paid by airtel.
async function seed() {
    const service = await request(app)
        .post("/api/payments")
        .set(auth())
        .send({ type: "service", services: ["Haircut & Shave"], barberId: "chisomo", customerName: "A", method: "cash", tip: 2000 })
    expect(service.status).toBe(201)
    const product = await request(app)
        .post("/api/payments")
        .set(auth())
        .send({ type: "product", productName: "Pomade", quantity: 1, customerName: "B", method: "airtel" })
    expect(product.status).toBe(201)
}

describe("tips are excluded from shop revenue", () => {
    it("summary excludes the tip and reports it separately", async () => {
        await seed()
        const res = await request(app).get("/api/payments/summary").set(auth())
        expect(res.status).toBe(200)
        const { totals } = res.body
        expect(totals).toMatchObject({
            today: 25000,
            week: 25000,
            month: 25000,
            product: { today: 15000, week: 15000, month: 15000 },
            tips: { today: 2000, week: 2000, month: 2000 },
        })
        expect(totals.methods.cash.amount).toBe(10000)
        expect(totals.methods.airtel.amount).toBe(15000)
        expect(res.body.branches[0].tips).toEqual({ today: 2000, week: 2000, month: 2000 })
        expect(res.body.topServices.today[0].revenue).toBe(10000)
    })

    it("revenue breakdown excludes the tip", async () => {
        await seed()
        const res = await request(app).get("/api/payments/revenue-breakdown").set(auth())
        expect(res.status).toBe(200)
        expect(res.body.services[0]).toMatchObject({ name: "Haircut & Shave", revenue: 10000, percentage: 100 })
    })

    it("revenue CSV has Amount without tip and a Tip column", async () => {
        await seed()
        const res = await request(app).get(`/api/exports/revenue?period=custom&from=${TODAY}&to=${TODAY}`).set(auth())
        expect(res.status).toBe(200)
        const [header, ...rows] = res.text.trim().split(/\r?\n/)
        const split = (line: string) => line.split(",").map((cell) => cell.replace(/^"|"$/g, ""))
        const cols = split(header)
        const amount = cols.indexOf("Amount (MK)")
        expect(cols[amount + 1]).toBe("Tip (MK)")
        const service = split(rows.find((row) => row.includes("Haircut & Shave"))!)
        expect([service[amount], service[amount + 1]]).toEqual(["10000", "2000"])
    })

    it("payments list still returns the charged total and the tip", async () => {
        await seed()
        const res = await request(app).get("/api/payments").set(auth())
        const service = res.body.payments.find((p: { type: string }) => p.type === "service")
        expect(service).toMatchObject({ totalAmount: 12000, tipAmount: 2000 })
    })
})
