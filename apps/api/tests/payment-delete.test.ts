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
        `INSERT INTO inventory_items (branch_id, name, category, stock, price) VALUES
            ('mulanje', 'Pomade', 'Hair', 5, 15000),
            ('mulanje', 'Beard Oil', 'Beard', 3, 8000)`,
    )
})

afterAll(async () => {
    await pool.end()
})

const as = (user: string) => ({ Authorization: `Bearer ${tokenFor(user)}` })
const stockOf = async (name: string) =>
    (await pool.query("SELECT stock FROM inventory_items WHERE name = $1 AND branch_id = 'mulanje'", [name])).rows[0].stock

/** A 2-item order, collected through the API, so it has two linked payments. */
async function collectedOrder(): Promise<number> {
    const result = await pool.query(
        `INSERT INTO product_orders (branch_id, customer_name, customer_phone, items, total_amount, collection_time, status)
         VALUES ('mulanje', 'Customer', '+265999123456', $1, 38000, now() + interval '1 day', 'ready') RETURNING id`,
        [
            JSON.stringify([
                { productId: null, name: "Pomade", quantity: 2, unitPrice: 15000 },
                { productId: null, name: "Beard Oil", quantity: 1, unitPrice: 8000 },
            ]),
        ],
    )
    const id = result.rows[0].id
    const res = await request(app).patch(`/api/orders/${id}/status`).set(as("mgr-mulanje")).send({ status: "collected" })
    expect(res.status).toBe(200)
    return id
}

const sell = (productName: string, quantity: number, unitPrice: number) =>
    request(app)
        .post("/api/payments")
        .set(as("mgr-mulanje"))
        .send({
            type: "product",
            productName,
            quantity,
            unitPrice,
            totalAmount: unitPrice * quantity,
            customerName: "Walk-in",
            method: "cash",
        })

describe("deleting an order's payment", () => {
    it("previews, then reverses the whole order with a single audit entry", async () => {
        const orderId = await collectedOrder()
        expect(await stockOf("Pomade")).toBe(3)
        expect(await stockOf("Beard Oil")).toBe(2)
        const [first, second] = (await pool.query("SELECT id FROM payments ORDER BY id")).rows.map((r) => r.id)

        const preview = await request(app).get(`/api/payments/${first}/delete-preview`).set(as("mgr-mulanje"))
        expect(preview.status).toBe(200)
        expect(preview.body.orderId).toBe(orderId)
        expect(preview.body.payments.map((p: { id: number }) => p.id)).toEqual([first, second])
        expect(preview.body.payments[0]).toMatchObject({ productName: "Pomade", quantity: 2, totalAmount: 30000 })
        expect(preview.body.stock).toEqual([
            expect.objectContaining({ name: "Pomade", quantity: 2, restored: true }),
            expect.objectContaining({ name: "Beard Oil", quantity: 1, restored: true }),
        ])
        // Previewing changes nothing.
        expect((await pool.query("SELECT count(*)::int AS n FROM payments")).rows[0].n).toBe(2)

        const del = await request(app).delete(`/api/payments/${first}`).set(as("mgr-mulanje"))
        expect(del.status).toBe(200)

        expect((await pool.query("SELECT count(*)::int AS n FROM payments")).rows[0].n).toBe(0)
        expect(await stockOf("Pomade")).toBe(5)
        expect(await stockOf("Beard Oil")).toBe(3)
        expect((await pool.query("SELECT status FROM product_orders WHERE id = $1", [orderId])).rows[0].status).toBe("pending")

        const audit = await pool.query("SELECT * FROM audit_log")
        expect(audit.rows).toHaveLength(1)
        expect(audit.rows[0]).toMatchObject({
            branch_id: "mulanje",
            actor: "mgr-mulanje",
            action: "order_reverted",
            description: `Payment #${first} deleted; order #${orderId} set back to pending; reversed payments #${first}, #${second}; stock restored: 2× Pomade, 1× Beard Oil`,
        })
    })

    it("a plain product sale restores its stock and writes one payment_deleted entry", async () => {
        const sale = await sell("Pomade", 2, 15000)
        expect(sale.status).toBe(201)
        const id = sale.body.payment.id
        const preview = await request(app).get(`/api/payments/${id}/delete-preview`).set(as("mgr-mulanje"))
        expect(preview.body.orderId).toBeNull()
        expect(preview.body.payments).toHaveLength(1)

        expect((await request(app).delete(`/api/payments/${id}`).set(as("mgr-mulanje"))).status).toBe(200)
        expect(await stockOf("Pomade")).toBe(5)
        const audit = await pool.query("SELECT action, description FROM audit_log WHERE action LIKE '%deleted' OR action = 'order_reverted'")
        expect(audit.rows).toEqual([
            { action: "payment_deleted", description: `Payment #${id} deleted; stock restored: 2× Pomade` },
        ])
    })

    it("two concurrent deletes of one plain sale restore its stock once", async () => {
        const sale = await sell("Pomade", 2, 15000)
        expect(sale.status).toBe(201)
        expect(await stockOf("Pomade")).toBe(3)
        const id = sale.body.payment.id
        const results = await Promise.all([
            request(app).delete(`/api/payments/${id}`).set(as("mgr-mulanje")),
            request(app).delete(`/api/payments/${id}`).set(as("mgr-mulanje")),
        ])
        expect(results.map((res) => res.status).sort()).toEqual([200, 404])
        expect(await stockOf("Pomade")).toBe(5)
        const audit = await pool.query("SELECT 1 FROM audit_log WHERE action = 'payment_deleted'")
        expect(audit.rowCount).toBe(1)
    })

    it("applies the manager branch rule to the preview and the delete", async () => {
        await collectedOrder()
        const id = (await pool.query("SELECT id FROM payments LIMIT 1")).rows[0].id
        expect((await request(app).get(`/api/payments/${id}/delete-preview`).set(as("mgr-kamuzu"))).status).toBe(403)
        expect((await request(app).delete(`/api/payments/${id}`).set(as("mgr-kamuzu"))).status).toBe(403)
        expect((await request(app).get(`/api/payments/${id}/delete-preview`).set(as("owner"))).status).toBe(200)
    })
})

describe("stock restoration follows the inventory item id", () => {
    it("restores the item even after it was renamed", async () => {
        const sale = await sell("Pomade", 2, 15000)
        expect(sale.status).toBe(201)
        const itemId = (await pool.query("SELECT id FROM inventory_items WHERE name = 'Pomade'")).rows[0].id
        expect(sale.body.payment).toBeDefined()
        expect((await pool.query("SELECT inventory_item_id FROM payments")).rows[0].inventory_item_id).toBe(itemId)

        const rename = await request(app).patch(`/api/inventory/${itemId}`).set(as("mgr-mulanje")).send({ name: "Matte Pomade" })
        expect(rename.status).toBe(200)

        const del = await request(app).delete(`/api/payments/${sale.body.payment.id}`).set(as("mgr-mulanje"))
        expect(del.status).toBe(200)
        expect((await pool.query("SELECT stock FROM inventory_items WHERE id = $1", [itemId])).rows[0].stock).toBe(5)
    })

    it("an unlinked sale restores nothing: the preview and the single audit entry say so", async () => {
        const inserted = await pool.query(
            `INSERT INTO payments (branch_id, cashier, customer_name, type, product_name, quantity, unit_price, total_amount, payment_method)
             VALUES ('mulanje', 'mgr-mulanje', 'Old', 'product', 'Old Pomade name', 1, 9000, 9000, 'cash') RETURNING id`,
        )
        const id = inserted.rows[0].id
        const preview = await request(app).get(`/api/payments/${id}/delete-preview`).set(as("mgr-mulanje"))
        expect(preview.body.stock).toEqual([{ inventoryItemId: null, name: "Old Pomade name", quantity: 1, restored: false }])

        expect((await request(app).delete(`/api/payments/${id}`).set(as("mgr-mulanje"))).status).toBe(200)
        expect(await stockOf("Pomade")).toBe(5)
        const audit = await pool.query("SELECT action, description FROM audit_log")
        expect(audit.rows).toEqual([
            {
                action: "payment_deleted",
                description: `Payment #${id} deleted; stock NOT restored (no linked inventory item): 1× Old Pomade name — adjust manually`,
            },
        ])
    })
})
