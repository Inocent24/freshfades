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
})

afterAll(async () => {
    await pool.end()
})

const servicePayment = (barberId: string) =>
    request(app)
        .post("/api/payments")
        .set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
        .send({
            type: "service",
            services: ["Haircut & Shave"],
            barberId,
            totalAmount: 10000,
            customerName: "Customer",
            method: "cash",
        })

describe("service payments", () => {
    it("rejects an unknown barberId and stores nothing", async () => {
        const res = await servicePayment("ghost")
        expect(res.status).toBe(400)
        expect(res.body.error).toBe("Unknown barber")
        expect((await pool.query("SELECT 1 FROM payments")).rowCount).toBe(0)
    })

    it("accepts a barber sent by name and stores their id", async () => {
        await pool.query("INSERT INTO barbers (id, branch_id, name) VALUES ('new-barber', 'mulanje', 'New Barber')")
        const res = await servicePayment("New Barber")
        expect(res.status).toBe(201)
        expect(res.body.payment.barberId).toBe("new-barber")
        const stored = await pool.query("SELECT barber_id FROM payments")
        expect(stored.rows).toEqual([{ barber_id: "new-barber" }])
    })

    it("rejects another branch's barber for a manager and stores nothing", async () => {
        const res = await servicePayment("kondwani")
        expect(res.status).toBe(403)
        expect(res.body.error).toBe("This barber belongs to another branch")
        expect((await pool.query("SELECT 1 FROM payments")).rowCount).toBe(0)
    })

    it("rejects another branch's barber sent by name", async () => {
        expect((await servicePayment("Kondwani Mwale")).status).toBe(403)
        expect((await pool.query("SELECT 1 FROM payments")).rowCount).toBe(0)
    })

    it("accepts a manager's own branch barber", async () => {
        expect((await servicePayment("chisomo")).status).toBe(201)
    })

    it("lets an owner pay a branch with that branch's barber but not another's", async () => {
        const ownerPay = (barberId: string) =>
            request(app)
                .post("/api/payments")
                .set("Authorization", `Bearer ${tokenFor("owner")}`)
                .send({
                    type: "service",
                    services: ["Haircut & Shave"],
                    barberId,
                    customerName: "Customer",
                    method: "cash",
                    branchId: "salima-kamuzu",
                })
        expect((await ownerPay("kondwani")).status).toBe(201)
        const wrong = await ownerPay("chisomo")
        expect(wrong.status).toBe(403)
        expect(wrong.body.error).toBe("This barber belongs to another branch")
        expect((await pool.query("SELECT 1 FROM payments")).rowCount).toBe(1)
    })

    it("keeps accepting an inactive barber at the payment's branch", async () => {
        const res = await request(app)
            .post("/api/payments")
            .set("Authorization", `Bearer ${tokenFor("mgr-kamuzu")}`)
            .send({ type: "service", services: ["Haircut & Shave"], barberId: "retired", customerName: "C", method: "cash" })
        expect(res.status).toBe(201)
    })
})
