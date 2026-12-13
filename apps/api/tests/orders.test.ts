import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor, warmPool } from "./helpers"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
    await seedBarbers()
})

afterAll(async () => {
    await pool.end()
})

// One shared listening server, so concurrent requests really overlap (supertest's per-request servers stagger them).
const server = app.listen(0)
afterAll(() => {
    server.close()
})

const patch = (id: number, status: string) =>
    request(server)
        .patch(`/api/orders/${id}/status`)
        .set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
        .send({ status })

async function seedOrder(): Promise<number> {
    await pool.query(
        "INSERT INTO inventory_items (branch_id, name, category, stock, price) VALUES ('mulanje', 'Pomade', 'Hair', 5, 15000)",
    )
    const result = await pool.query(
        `INSERT INTO product_orders (branch_id, customer_name, customer_phone, items, total_amount, collection_time, status)
         VALUES ('mulanje', 'Customer', '+265999123456', $1, 30000, now() + interval '1 day', 'ready') RETURNING id`,
        [JSON.stringify([{ productId: null, name: "Pomade", quantity: 2, unitPrice: 15000 }])],
    )
    return result.rows[0].id
}

describe("order status", () => {
    it("two concurrent 'collected' requests charge exactly once", async () => {
        const id = await seedOrder()
        await warmPool()
        const [a, b] = await Promise.all([patch(id, "collected"), patch(id, "collected")])
        expect([a.status, b.status].sort()).toEqual([200, 400])
        const stock = await pool.query("SELECT stock FROM inventory_items WHERE name = 'Pomade'")
        expect(stock.rows[0].stock).toBe(3)
        const payments = await pool.query("SELECT * FROM payments")
        expect(payments.rowCount).toBe(1)
    })

    it("a finalized order cannot be moved by a non-collected update", async () => {
        const id = await seedOrder()
        await pool.query("UPDATE product_orders SET status = 'cancelled' WHERE id = $1", [id])
        const res = await patch(id, "ready")
        expect(res.status).toBe(400)
    })
})

describe("public ordering is removed", () => {
    const orderBody = {
        branchId: "mulanje",
        customerName: "Customer",
        customerPhone: "+265999123456",
        items: [{ name: "Pomade", quantity: 1 }],
        collectionTime: new Date(Date.now() + 86_400_000).toISOString(),
    }

    it("rejects unauthenticated and manager POST /api/orders and creates no row", async () => {
        const anon = await request(app).post("/api/orders").send(orderBody)
        expect(anon.status).toBe(404)
        const manager = await request(app)
            .post("/api/orders")
            .set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
            .send(orderBody)
        expect(manager.status).toBe(404)
        const count = await pool.query("SELECT count(*)::int AS n FROM product_orders")
        expect(count.rows[0].n).toBe(0)
    })
})
