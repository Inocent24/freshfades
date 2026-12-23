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
    await pool.query("TRUNCATE staff_clock_events RESTART IDENTITY")
    await seedUsers()
    await seedBarbers()
})

afterAll(async () => {
    await pool.end()
})

const as = (user: string) => ({ Authorization: `Bearer ${tokenFor(user)}` })
const entries = async (action?: string) =>
    (
        await pool.query(
            `SELECT branch_id, actor, action, description FROM audit_log
             WHERE ($1::text IS NULL OR action = $1) ORDER BY id`,
            [action ?? null],
        )
    ).rows

async function seedItem(name: string, stock: number, price = 15000, branch = "mulanje"): Promise<number> {
    const res = await pool.query(
        "INSERT INTO inventory_items (branch_id, name, category, stock, price) VALUES ($1, $2, 'Hair', $3, $4) RETURNING id",
        [branch, name, stock, price],
    )
    return res.rows[0].id
}

describe("payments are audited by the server", () => {
    it("writes payment_recorded for a service payment, with the web app's wording", async () => {
        const res = await request(app)
            .post("/api/payments")
            .set(as("mgr-mulanje"))
            .send({ type: "service", serviceName: "Haircut & Shave", barberId: "chisomo", customerName: "Tadala", method: "mpamba" })
        expect(res.status).toBe(201)
        expect(await entries()).toEqual([
            {
                branch_id: "mulanje",
                actor: "mgr-mulanje",
                action: "payment_recorded",
                description: "MK10,000 · Haircut & Shave · Chisomo Phiri · Mpamba — Tadala",
            },
        ])
    })

    it("writes product_sale_recorded and a low-stock entry when a sale drops stock to 3 or less", async () => {
        await seedItem("Pomade", 5)
        const res = await request(app)
            .post("/api/payments")
            .set(as("mgr-mulanje"))
            .send({ type: "product", productName: "Pomade", quantity: 2, customerName: "Walk-in", method: "cash" })
        expect(res.status).toBe(201)
        expect(await entries()).toEqual([
            {
                branch_id: "mulanje",
                actor: "mgr-mulanje",
                action: "product_sale_recorded",
                description: "MK30,000 · 2× Pomade · Cash — Walk-in",
            },
            { branch_id: "mulanje", actor: "mgr-mulanje", action: "inventory_low", description: "Pomade is low on stock (3 left)" },
        ])
    })

    it("writes no low-stock entry when stock stays above 3 or was already low", async () => {
        await seedItem("Pomade", 10)
        await seedItem("Beard Oil", 3)
        const sell = (productName: string) =>
            request(app)
                .post("/api/payments")
                .set(as("mgr-mulanje"))
                .send({ type: "product", productName, quantity: 1, customerName: "Walk-in", method: "cash" })
        expect((await sell("Pomade")).status).toBe(201)
        expect((await sell("Beard Oil")).status).toBe(201)
        expect(await entries("inventory_low")).toEqual([])
    })

    it("writes nothing when the sale fails", async () => {
        await seedItem("Pomade", 1)
        const res = await request(app)
            .post("/api/payments")
            .set(as("mgr-mulanje"))
            .send({ type: "product", productName: "Pomade", quantity: 5, customerName: "Walk-in", method: "cash" })
        expect(res.status).toBe(400)
        expect(await entries()).toEqual([])
    })
})

describe("inventory changes are audited by the server", () => {
    it("records add, edit, adjust and remove with the actor and the item's branch", async () => {
        const created = await request(app)
            .post("/api/inventory")
            .set(as("mgr-mulanje"))
            .send({ name: "Wax", category: "Hair", stock: 8, price: 5000 })
        expect(created.status).toBe(201)
        const id = created.body.item.id

        expect((await request(app).patch(`/api/inventory/${id}`).set(as("mgr-mulanje")).send({ price: 6000 })).status).toBe(200)
        expect((await request(app).patch(`/api/inventory/${id}`).set(as("mgr-mulanje")).send({ stock: 12, price: 6500 })).status).toBe(200)
        expect((await request(app).post(`/api/inventory/${id}/adjust`).set(as("mgr-mulanje")).send({ delta: -9 })).status).toBe(200)
        expect((await request(app).delete(`/api/inventory/${id}`).set(as("mgr-mulanje"))).status).toBe(200)

        expect(await entries()).toEqual([
            { branch_id: "mulanje", actor: "mgr-mulanje", action: "inventory_updated", description: "Item added: Wax (8 in stock @ MK5,000)" },
            { branch_id: "mulanje", actor: "mgr-mulanje", action: "inventory_updated", description: "Wax: price MK5,000 → MK6,000" },
            { branch_id: "mulanje", actor: "mgr-mulanje", action: "inventory_updated", description: "Wax: stock 8 → 12; price MK6,000 → MK6,500" },
            { branch_id: "mulanje", actor: "mgr-mulanje", action: "inventory_updated", description: "Wax: stock 12 → 3" },
            { branch_id: "mulanje", actor: "mgr-mulanje", action: "inventory_low", description: "Wax is low on stock (3 left)" },
            { branch_id: "mulanje", actor: "mgr-mulanje", action: "inventory_updated", description: "Item removed: Wax (3 in stock)" },
        ])
    })

    it("uses the item's branch when an owner makes the change", async () => {
        const id = await seedItem("Wax", 10, 5000, "salima-town")
        expect((await request(app).post(`/api/inventory/${id}/adjust`).set(as("owner")).send({ delta: 2 })).status).toBe(200)
        expect(await entries()).toEqual([
            { branch_id: "salima-town", actor: "owner", action: "inventory_updated", description: "Wax: stock 10 → 12" },
        ])
    })

    it("writes nothing when an edit or adjustment changes nothing", async () => {
        const id = await seedItem("Wax", 10, 5000)
        expect((await request(app).patch(`/api/inventory/${id}`).set(as("mgr-mulanje")).send({ price: 5000, stock: 10 })).status).toBe(200)
        expect((await request(app).post(`/api/inventory/${id}/adjust`).set(as("mgr-mulanje")).send({ delta: 0 })).status).toBe(200)
        expect(await entries()).toEqual([])
    })

    it("writes a low-stock entry for a new item added with 3 or fewer, and not for 4", async () => {
        await request(app).post("/api/inventory").set(as("mgr-mulanje")).send({ name: "A", category: "Hair", stock: 3, price: 100 })
        await request(app).post("/api/inventory").set(as("mgr-mulanje")).send({ name: "B", category: "Hair", stock: 4, price: 100 })
        expect(await entries("inventory_low")).toEqual([
            { branch_id: "mulanje", actor: "mgr-mulanje", action: "inventory_low", description: "A is low on stock (3 left)" },
        ])
    })

    it("writes the low-stock entry when a manual edit drops stock, but not on a duplicate-name failure", async () => {
        const id = await seedItem("Wax", 10, 5000)
        await seedItem("Gel", 10, 5000)
        expect((await request(app).patch(`/api/inventory/${id}`).set(as("mgr-mulanje")).send({ stock: 2 })).status).toBe(200)
        expect((await entries("inventory_low")).map((e) => e.description)).toEqual(["Wax is low on stock (2 left)"])

        const dup = await request(app).patch(`/api/inventory/${id}`).set(as("mgr-mulanje")).send({ name: "Gel" })
        expect(dup.status).toBe(409)
        expect(await entries()).toHaveLength(2)
    })
})

describe("staff clock events are audited by the server", () => {
    const clock = (action: "in" | "out", barberId = "chisomo", user = "mgr-mulanje") =>
        request(app).post("/api/staff/clock").set(as(user)).send({ barberId, action })

    it("records clock_in and clock_out with the barber's name", async () => {
        expect((await clock("in")).status).toBe(201)
        expect((await clock("out")).status).toBe(201)
        expect(await entries()).toEqual([
            { branch_id: "mulanje", actor: "mgr-mulanje", action: "clock_in", description: "Chisomo Phiri clocked in" },
            { branch_id: "mulanje", actor: "mgr-mulanje", action: "clock_out", description: "Chisomo Phiri clocked out" },
        ])
    })

    it("writes no entry for a refused clock event", async () => {
        expect((await clock("out")).status).toBe(409)
        expect((await clock("in", "kondwani")).status).toBe(403)
        expect(await entries()).toEqual([])
    })

    it("lets exactly one of several simultaneous clock-ins through", async () => {
        for (let round = 0; round < 4; round++) {
            await pool.query("TRUNCATE staff_clock_events, audit_log RESTART IDENTITY")
            const results = await Promise.all([clock("in"), clock("in"), clock("in"), clock("in")])
            expect(results.map((r) => r.status).sort(), `round ${round}`).toEqual([201, 409, 409, 409])
            expect((await pool.query("SELECT count(*)::int AS n FROM staff_clock_events")).rows[0].n).toBe(1)
            expect(await entries("clock_in")).toHaveLength(1)
        }
    })

    it("counts today on Blantyre's calendar, not the database's", async () => {
        // Just after midnight Blantyre time today (still the previous day in UTC).
        await pool.query(
            `INSERT INTO staff_clock_events (branch_id, barber_id, action, created_at)
             VALUES ('mulanje', 'chisomo', 'in',
                ((now() AT TIME ZONE 'Africa/Blantyre')::date)::timestamp AT TIME ZONE 'Africa/Blantyre' + interval '1 minute')`,
        )
        const res = await request(app).get("/api/staff/clock").set(as("mgr-mulanje"))
        expect(res.status).toBe(200)
        expect(res.body.statuses).toEqual([expect.objectContaining({ barberId: "chisomo", clockedIn: true })])

        // Yesterday's clock-in (late evening Blantyre) must not count for today.
        await pool.query("TRUNCATE staff_clock_events RESTART IDENTITY")
        await pool.query(
            `INSERT INTO staff_clock_events (branch_id, barber_id, action, created_at)
             VALUES ('mulanje', 'chisomo', 'in',
                ((now() AT TIME ZONE 'Africa/Blantyre')::date)::timestamp AT TIME ZONE 'Africa/Blantyre' - interval '1 minute')`,
        )
        const yesterday = await request(app).get("/api/staff/clock").set(as("mgr-mulanje"))
        expect(yesterday.body.statuses).toEqual([])
    })
})

describe("clients can no longer write audit entries", () => {
    it("POST /api/audit is gone, GET still works", async () => {
        const post = await request(app)
            .post("/api/audit")
            .set(as("mgr-mulanje"))
            .send({ action: "payment_recorded", description: "forged" })
        expect(post.status).toBe(404)
        expect(await entries()).toEqual([])
        expect((await request(app).get("/api/audit").set(as("mgr-mulanje"))).status).toBe(200)
    })
})
