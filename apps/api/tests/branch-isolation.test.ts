import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(async () => {
    await setupTestDb()
    await resetDb()
    await seedUsers()
    await seedBarbers()
})

afterAll(async () => {
    await pool.end()
})

// Every list/report endpoint that takes ?branchId=.
const ENDPOINTS = [
    "/api/payments",
    "/api/payments/summary",
    "/api/payments/commissions",
    "/api/payments/commissions/report",
    "/api/payments/revenue-breakdown",
    "/api/bookings",
    "/api/inventory",
    "/api/queue",
    "/api/restock",
    "/api/orders",
    "/api/audit",
    "/api/exports/summary",
    "/api/exports/revenue",
    "/api/exports/appointments",
    "/api/exports/inventory",
    "/api/exports/commissions",
]

const get = (path: string, user: string, branchId?: string) =>
    request(app)
        .get(path)
        .query(branchId ? { branchId } : {})
        .set("Authorization", `Bearer ${tokenFor(user)}`)

describe.each(ENDPOINTS)("branch isolation: GET %s", (path) => {
    it("manager naming another branch gets 403", async () => {
        expect((await get(path, "mgr-kamuzu", "mulanje")).status).toBe(403)
    })
    it("manager naming their own branch gets 200", async () => {
        expect((await get(path, "mgr-kamuzu", "salima-kamuzu")).status).toBe(200)
    })
    it("manager naming no branch gets 200", async () => {
        expect((await get(path, "mgr-kamuzu")).status).toBe(200)
    })
    it("owner can name any branch", async () => {
        expect((await get(path, "owner", "mulanje")).status).toBe(200)
    })
})

// Writes: a manager naming another branch is refused (403), never silently pinned to their own.
describe("branch isolation: write endpoints", () => {
    const send = (path: string, user: string, body: object) =>
        request(app)
            .post(path)
            .set("Authorization", `Bearer ${tokenFor(user)}`)
            .send(body)

    const countRows = async (table: string) => Number((await pool.query(`SELECT count(*) FROM ${table}`)).rows[0].count)

    beforeEach(async () => {
        await pool.query("TRUNCATE payments, audit_log, inventory_items, staff_clock_events, walkin_queue, commission_payouts RESTART IDENTITY CASCADE")
    })

    const payment = (branchId?: string) => ({
        type: "service",
        services: ["Haircut & Shave"],
        barberId: "chisomo",
        customerName: "Customer",
        method: "cash",
        ...(branchId ? { branchId } : {}),
    })

    it("payments", async () => {
        expect((await send("/api/payments", "mgr-kamuzu", { ...payment("mulanje"), barberId: "chisomo" })).status).toBe(403)
        expect(await countRows("payments")).toBe(0)
        expect((await send("/api/payments", "mgr-mulanje", payment("mulanje"))).status).toBe(201)
        expect((await send("/api/payments", "mgr-mulanje", payment())).status).toBe(201)
        expect((await send("/api/payments", "owner", payment("mulanje"))).status).toBe(201)
        expect((await send("/api/payments", "owner", { ...payment("salima-town"), barberId: "takondwa" })).status).toBe(201)
    })

    it("inventory create", async () => {
        const item = (name: string, branchId?: string) => ({ name, category: "Hair care", stock: 3, price: 1000, ...(branchId ? { branchId } : {}) })
        expect((await send("/api/inventory", "mgr-kamuzu", item("Pomade A", "mulanje"))).status).toBe(403)
        expect(await countRows("inventory_items")).toBe(0)
        expect((await send("/api/inventory", "mgr-kamuzu", item("Pomade B", "salima-kamuzu"))).status).toBe(201)
        expect((await send("/api/inventory", "mgr-kamuzu", item("Pomade C"))).status).toBe(201)
        const owner = await send("/api/inventory", "owner", item("Pomade D", "mulanje"))
        expect(owner.status).toBe(201)
        const rows = await pool.query("SELECT branch_id FROM inventory_items WHERE name = 'Pomade D'")
        expect(rows.rows[0].branch_id).toBe("mulanje")
    })

    it("barbers create", async () => {
        expect((await send("/api/staff", "mgr-kamuzu", { name: "New One", branchId: "mulanje" })).status).toBe(403)
        expect((await pool.query("SELECT 1 FROM barbers WHERE name = 'New One'")).rowCount).toBe(0)
        const own = await send("/api/staff", "mgr-kamuzu", { name: "New Two", branchId: "salima-kamuzu" })
        expect(own.status).toBe(201)
        expect(own.body.barber.branchId).toBe("salima-kamuzu")
        const owner = await send("/api/staff", "owner", { name: "New Three", branchId: "mulanje" })
        expect(owner.status).toBe(201)
        expect(owner.body.barber.branchId).toBe("mulanje")
        await pool.query("DELETE FROM barbers WHERE name IN ('New Two', 'New Three')")
    })

    it("staff clock", async () => {
        expect((await send("/api/staff/clock", "mgr-kamuzu", { barberId: "chisomo", action: "in", branchId: "mulanje" })).status).toBe(403)
        expect(await countRows("staff_clock_events")).toBe(0)
        expect((await send("/api/staff/clock", "mgr-mulanje", { barberId: "chisomo", action: "in", branchId: "mulanje" })).status).toBe(201)
        expect((await send("/api/staff/clock", "owner", { barberId: "kondwani", action: "in", branchId: "salima-kamuzu" })).status).toBe(201)
    })

    it("queue", async () => {
        const entry = (branchId?: string) => ({ service: "Haircut", barberId: branchId === "mulanje" ? "chisomo" : "kondwani", ...(branchId ? { branchId } : {}) })
        expect((await send("/api/queue", "mgr-kamuzu", entry("mulanje"))).status).toBe(403)
        expect(await countRows("walkin_queue")).toBe(0)
        expect((await send("/api/queue", "mgr-kamuzu", entry("salima-kamuzu"))).status).toBe(201)
        const owner = await send("/api/queue", "owner", entry("mulanje"))
        expect(owner.status).toBe(201)
        expect(owner.body.entry.branchId).toBe("mulanje")
    })

    it("audit POST", async () => {
        const entry = (branchId?: string) => ({ action: "clock_in", description: "Clocked in", ...(branchId ? { branchId } : {}) })
        expect((await send("/api/audit", "mgr-kamuzu", entry("mulanje"))).status).toBe(403)
        expect(await countRows("audit_log")).toBe(0)
        expect((await send("/api/audit", "mgr-kamuzu", entry("salima-kamuzu"))).status).toBe(201)
        expect((await send("/api/audit", "owner", entry("mulanje"))).status).toBe(201)
        const branches = (await pool.query("SELECT branch_id FROM audit_log ORDER BY id")).rows.map((r) => r.branch_id)
        expect(branches).toEqual(["salima-kamuzu", "mulanje"])
    })

    it("commission payouts", async () => {
        const body = (branchId: string) => ({ barberId: "chisomo", weekStart: "2026-11-02", expectedAmount: 1000, branchId })
        expect((await send("/api/commission-payouts", "mgr-kamuzu", body("mulanje"))).status).toBe(403)
        // Own branch passes the branch gate (there is simply nothing to pay for that week).
        expect((await send("/api/commission-payouts", "mgr-mulanje", body("mulanje"))).status).toBe(400)
        expect((await send("/api/commission-payouts", "owner", body("mulanje"))).status).toBe(400)
        expect(await countRows("commission_payouts")).toBe(0)
    })
})
