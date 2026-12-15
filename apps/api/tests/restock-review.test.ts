import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor, warmPool } from "./helpers"

beforeAll(async () => {
    await setupTestDb()
    await warmPool()
})

beforeEach(async () => {
    await resetDb()
    await pool.query("TRUNCATE restock_requests RESTART IDENTITY")
    await seedUsers()
    await seedBarbers()
    await pool.query("INSERT INTO inventory_items (branch_id, name, category, stock, price) VALUES ('mulanje', 'Pomade', 'Hair', 5, 15000)")
})

afterAll(async () => {
    await pool.end()
})

const as = (user: string) => ({ Authorization: `Bearer ${tokenFor(user)}` })
const stock = async () => (await pool.query("SELECT stock FROM inventory_items WHERE name = 'Pomade'")).rows[0].stock as number
const review = (id: number, status: "approved" | "rejected") =>
    request(app).patch(`/api/restock/${id}`).set(as("owner")).send({ status })

async function pending(quantity = 10): Promise<number> {
    const res = await request(app)
        .post("/api/restock")
        .set(as("mgr-mulanje"))
        .send({ productName: "Pomade", requestedQuantity: quantity })
    expect(res.status).toBe(201)
    return res.body.request.id
}

describe("restock review", () => {
    it("adds stock exactly once when two owners approve at the same moment", async () => {
        for (let round = 0; round < 6; round++) {
            const id = await pending(10)
            const before = await stock()
            const results = await Promise.all([review(id, "approved"), review(id, "approved"), review(id, "approved")])
            expect(results.map((r) => r.status).sort(), `round ${round}`).toEqual([200, 400, 400])
            expect(await stock(), `round ${round}`).toBe(before + 10)
        }
    })

    it("lets only one of a racing approve and reject win", async () => {
        for (let round = 0; round < 4; round++) {
            const id = await pending(10)
            const before = await stock()
            const [approve, reject] = await Promise.all([review(id, "approved"), review(id, "rejected")])
            expect([approve.status, reject.status].sort()).toEqual([200, 400])
            const final = (await pool.query("SELECT status FROM restock_requests WHERE id = $1", [id])).rows[0].status
            expect(final).toBe(approve.status === 200 ? "approved" : "rejected")
            expect(await stock()).toBe(approve.status === 200 ? before + 10 : before)
        }
    })

    it("answers 404 for an unknown request and 400 once it was already reviewed", async () => {
        expect((await review(99999, "approved")).status).toBe(404)
        expect((await review(99999, "rejected")).status).toBe(404)
        const id = await pending()
        expect((await review(id, "rejected")).status).toBe(200)
        const again = await review(id, "approved")
        expect(again.status).toBe(400)
        expect(again.body.error).toBe("This restock request has already been reviewed")
        expect(await stock()).toBe(5)
    })

    it("rolls everything back when the product no longer exists", async () => {
        const id = await pending()
        await pool.query("DELETE FROM inventory_items WHERE name = 'Pomade'")
        const res = await review(id, "approved")
        expect(res.status).toBe(400)
        const row = (await pool.query("SELECT status, reviewed_by FROM restock_requests WHERE id = $1", [id])).rows[0]
        expect(row).toEqual({ status: "pending", reviewed_by: null })
    })

    it("rejects an unknown ?status= filter with 400", async () => {
        await pending()
        const bad = await request(app).get("/api/restock?status=bogus").set(as("owner"))
        expect(bad.status).toBe(400)
        const ok = await request(app).get("/api/restock?status=pending").set(as("owner"))
        expect(ok.status).toBe(200)
        expect(ok.body.requests).toHaveLength(1)
    })
})
