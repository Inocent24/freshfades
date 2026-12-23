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

const as = (user: string) => ({ Authorization: `Bearer ${tokenFor(user)}` })
const send = (body: object, user = "mgr-mulanje") => request(app).post("/api/shift-reports").set(as(user)).send(body)

const addPayment = (branchId: string, amount: number, createdAt = "now()") =>
    pool.query(
        `INSERT INTO payments (branch_id, cashier, customer_name, type, service_name, barber_id, total_amount, payment_method, created_at)
         VALUES ($1, 'test', 'C', 'service', 'Haircut', $2, $3, 'cash', ${createdAt})`,
        [branchId, branchId === "mulanje" ? "chisomo" : "kondwani", amount],
    )
const addNoShow = (branchId: string, dayExpr: string) =>
    pool.query(
        `INSERT INTO bookings (branch_id, services, barber, customer_name, customer_phone, booking_date, time_slot, price, status)
         VALUES ($1, ARRAY['Haircut'], 'Any Available', 'C', '', ${dayExpr}, '10:00', 'MK1', 'no_show')`,
        [branchId],
    )

describe("sending a shift report", () => {
    it("computes today's totals on the server and ignores totals sent by the client", async () => {
        await addPayment("mulanje", 10000)
        await addPayment("mulanje", 5000)
        await addPayment("salima-kamuzu", 99999)
        await addPayment("mulanje", 777, "now() - interval '3 days'")
        await addNoShow("mulanje", "(now() AT TIME ZONE 'Africa/Blantyre')::date")
        await addNoShow("mulanje", "(now() AT TIME ZONE 'Africa/Blantyre')::date - 1")
        await addNoShow("salima-kamuzu", "(now() AT TIME ZONE 'Africa/Blantyre')::date")

        const res = await send({
            issues: "  Clipper broke  ",
            inventoryRequests: "",
            notes: "   ",
            revenue: 1,
            paymentsCount: 1,
            noShows: 50,
            branchId: "salima-town",
        })
        expect(res.status).toBe(201)
        const today = (await pool.query("SELECT to_char((now() AT TIME ZONE 'Africa/Blantyre')::date, 'YYYY-MM-DD') AS d")).rows[0].d
        expect(res.body.report).toEqual({
            id: expect.any(Number),
            branchId: "mulanje",
            submittedBy: "mgr-mulanje",
            day: today,
            revenue: 15000,
            paymentsCount: 2,
            noShows: 1,
            issues: "Clipper broke",
            inventoryRequests: null,
            notes: null,
            createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
        })
    })

    it("writes the audit entry in the same step, from the server's own numbers", async () => {
        await addPayment("mulanje", 10000)
        expect((await send({})).status).toBe(201)
        const audit = (await pool.query("SELECT branch_id, actor, action, description FROM audit_log")).rows
        expect(audit).toEqual([
            { branch_id: "mulanje", actor: "mgr-mulanje", action: "shift_report_sent", description: "Shift report sent: MK10,000 from 1 payments" },
        ])
    })

    it("works with an empty body and zero totals", async () => {
        const res = await send({})
        expect(res.status).toBe(201)
        expect(res.body.report).toMatchObject({ revenue: 0, paymentsCount: 0, noShows: 0, issues: null, inventoryRequests: null, notes: null })
    })

    it("refuses owners, anonymous callers and over-long text", async () => {
        expect((await send({}, "owner")).status).toBe(403)
        expect((await request(app).post("/api/shift-reports").send({})).status).toBe(401)
        expect((await send({ notes: "x".repeat(2001) })).status).toBe(400)
        expect((await send({ notes: "x".repeat(2000) })).status).toBe(201)
        expect((await send({ issues: 5 })).status).toBe(400)
    })

    it("stores nothing when the request is refused", async () => {
        await send({}, "owner")
        await send({ notes: "x".repeat(2001) })
        expect((await pool.query("SELECT count(*)::int AS n FROM shift_reports")).rows[0].n).toBe(0)
        expect((await pool.query("SELECT count(*)::int AS n FROM audit_log")).rows[0].n).toBe(0)
    })
})

describe("listing shift reports", () => {
    beforeEach(async () => {
        await send({ notes: "first" })
        await send({ notes: "second" })
        await send({ notes: "kamuzu" }, "mgr-kamuzu")
        await send({ notes: "town" }, "mgr-town")
    })

    const list = (user: string, query = "") => request(app).get(`/api/shift-reports${query}`).set(as(user))

    it("shows a manager only their own branch, newest first", async () => {
        const res = await list("mgr-mulanje")
        expect(res.status).toBe(200)
        expect(res.body.reports.map((r: { notes: string }) => r.notes)).toEqual(["second", "first"])
        expect((await list("mgr-mulanje", "?branchId=salima-kamuzu")).status).toBe(403)
        expect((await list("mgr-mulanje", "?branchId=mulanje")).status).toBe(200)
    })

    it("shows an owner everything, or one branch on request", async () => {
        const all = await list("owner")
        expect(all.body.reports).toHaveLength(4)
        expect(all.body.reports.map((r: { notes: string }) => r.notes)).toEqual(["town", "kamuzu", "second", "first"])
        const one = await list("owner", "?branchId=salima-kamuzu")
        expect(one.body.reports.map((r: { branchId: string }) => r.branchId)).toEqual(["salima-kamuzu"])
        expect((await list("owner", "?branchId=nowhere")).status).toBe(400)
    })

    it("needs a login and caps the list at 100", async () => {
        expect((await request(app).get("/api/shift-reports")).status).toBe(401)
        await pool.query(
            `INSERT INTO shift_reports (branch_id, submitted_by, day, revenue, payments_count, no_shows)
             SELECT 'mulanje', 'x', current_date, 0, 0, 0 FROM generate_series(1, 120)`,
        )
        expect((await list("mgr-mulanje")).body.reports).toHaveLength(100)
    })
})
