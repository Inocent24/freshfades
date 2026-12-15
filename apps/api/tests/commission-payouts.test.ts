import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import request from "supertest"
import jwt from "jsonwebtoken"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { runMigrations } from "../src/migrations"

const SECRET = process.env.JWT_SECRET!

const USERS = [
    { id: 1, username: "owner", role: "owner", branchId: null },
    { id: 2, username: "mgr-mulanje", role: "manager", branchId: "mulanje" },
    { id: 3, username: "mgr-kamuzu", role: "manager", branchId: "salima-kamuzu" },
    { id: 4, username: "mgr-town", role: "manager", branchId: "salima-town" },
    { id: 5, username: "owner2", role: "owner", branchId: null },
] as const

function tokenFor(username: string): string {
    const user = USERS.find((u) => u.username === username)!
    return jwt.sign({ sub: user.id, username: user.username, role: user.role, branchId: user.branchId }, SECRET, {
        algorithm: "HS256",
    })
}

// Everything is seeded inside this Mon-Sun pay week (Blantyre) and queried via a custom range.
const WEEK = "2026-11-09"
const REPORT = `/api/payments/commissions/report?period=custom&from=${WEEK}&to=2026-11-15`
const NOW = "2026-11-16T10:00:00+02:00"

async function pay(branchId: string, barberId: string, amount: number, at = "2026-11-11T10:00:00+02:00") {
    const result = await pool.query(
        `INSERT INTO payments (branch_id, cashier, customer_name, type, service_name, barber_id,
            total_amount, payment_method, created_at)
         VALUES ($1, 'test', 'Customer', 'service', 'Haircut', $2, $3, 'cash', $4) RETURNING id`,
        [branchId, barberId, amount, at],
    )
    return result.rows[0].id as number
}

const auth = (req: request.Test, user: string) => req.set("Authorization", `Bearer ${tokenFor(user)}`)
const getReport = (user = "owner", url = REPORT) => auth(request(app).get(url), user)
// Chisomo earns 30% of one MK10,000 service; the amount shown to staff is sent back as expectedAmount.
const post = (body: object, user = "owner") =>
    auth(request(app).post("/api/commission-payouts"), user).send({ expectedAmount: 3000, ...body })
const voidIt = (id: number, user = "owner") => auth(request(app).post(`/api/commission-payouts/${id}/void`), user)

async function chisomoPayout(user = "owner") {
    const res = await getReport(user)
    return res.body.rows.find((r: { barberId: string }) => r.barberId === "chisomo").payout
}

const auditRows = async (action: string) =>
    (await pool.query("SELECT * FROM audit_log WHERE action = $1 ORDER BY id", [action])).rows

beforeAll(async () => {
    await runMigrations()
    const db = await pool.query("SELECT current_database() AS name")
    if (db.rows[0].name !== "freshfades_test") {
        throw new Error(`Refusing to run against database ${db.rows[0].name}`)
    }
})

beforeEach(async () => {
    await pool.query("TRUNCATE payments, audit_log, barbers, users, commission_payouts RESTART IDENTITY CASCADE")
    for (const user of USERS) {
        await pool.query(
            "INSERT INTO users (id, username, password_hash, role, branch_id) VALUES ($1, $2, 'x', $3, $4)",
            [user.id, user.username, user.role, user.branchId],
        )
    }
    await pool.query(
        `INSERT INTO barbers (id, branch_id, name, active) VALUES
            ('chisomo', 'mulanje', 'Chisomo Phiri', true),
            ('kondwani', 'salima-kamuzu', 'Kondwani Mwale', true)`,
    )
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date(NOW))
})

afterEach(() => {
    vi.useRealTimers()
})

afterAll(async () => {
    await pool.end()
})

describe("commission payouts", () => {
    it("shows unpaid, marks paid with the server-computed amount and audits once", async () => {
        await pay("mulanje", "chisomo", 10000)
        const before = await getReport()
        expect(before.body.payoutWeek).toEqual({ weekStart: WEEK, weekEnd: "2026-11-15" })
        expect(await chisomoPayout()).toEqual({ status: "unpaid" })

        const res = await post({ barberId: "chisomo", weekStart: WEEK, branchId: "mulanje", amount: 999999 })
        expect(res.status).toBe(201)
        expect(res.body).toMatchObject({ amount: 3000, revenue: 10000, rate: 30, services: 1, paidBy: "owner", weekStart: WEEK })

        expect(await chisomoPayout()).toMatchObject({ status: "paid", id: res.body.id, amount: 3000, difference: 0 })
        const audit = await auditRows("commission_paid")
        expect(audit).toHaveLength(1)
        expect(audit[0].description).toContain("Chisomo Phiri")
    })

    it("reports before_tracking, not_finished and nothing_to_pay and rejects marking them", async () => {
        await pay("mulanje", "chisomo", 10000, "2026-11-04T10:00:00+02:00")
        const old = await getReport("owner", "/api/payments/commissions/report?period=custom&from=2026-11-02&to=2026-11-08")
        expect(old.body.rows.find((r: { barberId: string }) => r.barberId === "chisomo").payout).toEqual({ status: "before_tracking" })
        expect((await post({ barberId: "chisomo", weekStart: "2026-11-02", branchId: "mulanje" })).status).toBe(400)

        await pay("mulanje", "chisomo", 10000)
        vi.setSystemTime(new Date("2026-11-15T23:00:00+02:00"))
        expect(await chisomoPayout()).toEqual({ status: "not_finished" })
        const early = await post({ barberId: "chisomo", weekStart: WEEK, branchId: "mulanje" })
        expect(early.status).toBe(400)
        expect(early.body.error).toBe("This pay week hasn't finished yet")

        vi.setSystemTime(new Date("2026-11-16T00:01:00+02:00"))
        expect(await chisomoPayout()).toEqual({ status: "unpaid" })
        expect((await post({ barberId: "chisomo", weekStart: WEEK, branchId: "mulanje" })).status).toBe(201)

        expect((await getReport()).body.rows.find((r: { barberId: string }) => r.barberId === "kondwani").payout).toEqual({
            status: "nothing_to_pay",
        })
        const none = await post({ barberId: "kondwani", weekStart: WEEK, branchId: "salima-kamuzu" })
        expect(none.status).toBe(400)
        expect(none.body.error).toBe("Nothing to pay for this week")
    })

    it("rejects a non-Monday and an impossible weekStart", async () => {
        expect((await post({ barberId: "chisomo", weekStart: "2026-11-10", branchId: "mulanje" })).status).toBe(400)
        expect((await post({ barberId: "chisomo", weekStart: "2026-02-30", branchId: "mulanje" })).status).toBe(400)
    })

    it("lets exactly one of two concurrent requests win", async () => {
        await pay("mulanje", "chisomo", 10000)
        const body = { barberId: "chisomo", weekStart: WEEK, branchId: "mulanje" }
        const results = await Promise.all([post(body), post(body)])
        const statuses = results.map((r) => r.status).sort()
        expect(statuses[0]).toBe(201)
        expect(statuses[1]).toBe(409)
        const rows = await pool.query("SELECT * FROM commission_payouts WHERE voided_at IS NULL")
        expect(rows.rows).toHaveLength(1)
    })

    it("scopes managers to their own branch and lets owners pick any", async () => {
        await pay("mulanje", "chisomo", 10000)
        await pay("salima-kamuzu", "kondwani", 10000)

        // A manager naming another branch is refused outright: nothing is marked at kamuzu.
        const forced = await post({ barberId: "kondwani", weekStart: WEEK, branchId: "salima-kamuzu" }, "mgr-mulanje")
        expect(forced.status).toBe(403)

        const own = await post({ barberId: "chisomo", weekStart: WEEK }, "mgr-mulanje")
        expect(own.status).toBe(201)
        expect(own.body.branchId).toBe("mulanje")

        const other = await post({ barberId: "kondwani", weekStart: WEEK, branchId: "salima-kamuzu", expectedAmount: 3500 })
        expect(other.status).toBe(201)
        expect((await voidIt(other.body.id, "mgr-mulanje")).status).toBe(403)
        expect((await voidIt(own.body.id, "mgr-mulanje")).status).toBe(200)
        expect((await voidIt(other.body.id, "owner")).status).toBe(200)
        expect((await voidIt(99999)).status).toBe(404)
        expect((await voidIt("abc" as unknown as number)).status).toBe(400)
    })

    it("only pays a barber at their home branch, owners included", async () => {
        // Kondwani (home: kamuzu) earned nothing at mulanje this week, so mulanje has nothing to pay him.
        await pay("salima-kamuzu", "kondwani", 10000)

        // Manager's own branch is resolved (mulanje), but the barber lives elsewhere.
        const manager = await post({ barberId: "kondwani", weekStart: WEEK }, "mgr-mulanje")
        expect(manager.status).toBe(403)
        expect(manager.body.error).toBe("This barber belongs to another branch")

        // Checked before the amount comparison, so a wrong expectedAmount is still a 403.
        const owner = await post({ barberId: "kondwani", weekStart: WEEK, branchId: "mulanje", expectedAmount: 1 })
        expect(owner.status).toBe(403)
        expect((await pool.query("SELECT 1 FROM commission_payouts")).rowCount).toBe(0)

        // Home branch works for the manager and the owner.
        expect((await post({ barberId: "kondwani", weekStart: WEEK, expectedAmount: 3500 }, "mgr-kamuzu")).status).toBe(201)
        await pool.query("DELETE FROM commission_payouts")
        expect((await post({ barberId: "kondwani", weekStart: WEEK, branchId: "salima-kamuzu", expectedAmount: 3500 })).status).toBe(201)

        // A barber missing from the table still gets "Nothing to pay".
        const missing = await post({ barberId: "ghost", weekStart: WEEK, branchId: "mulanje" })
        expect(missing.status).toBe(400)
        expect(missing.body.error).toBe("Nothing to pay for this week")
    })

    it("still pays the commission a barber earned at their old branch after moving", async () => {
        // Kondwani (home: kamuzu now) was credited a service at mulanje this week, before the move.
        await pay("mulanje", "kondwani", 10000)
        await pay("salima-kamuzu", "kondwani", 10000)

        // Mulanje's commission is payable, but only at the amount mulanje's report shows (30%).
        const wrong = await post({ barberId: "kondwani", weekStart: WEEK, branchId: "mulanje", expectedAmount: 3500 })
        expect(wrong.status).toBe(409)
        const owner = await post({ barberId: "kondwani", weekStart: WEEK, branchId: "mulanje", expectedAmount: 3000 })
        expect(owner.status).toBe(201)
        expect(owner.body.branchId).toBe("mulanje")
        expect(owner.body.amount).toBe(3000)

        // The home branch can still be paid separately.
        const home = await post({ barberId: "kondwani", weekStart: WEEK, branchId: "salima-kamuzu", expectedAmount: 3500 })
        expect(home.status).toBe(201)

        // A manager can pay the old branch's commission only for their own branch, never another's.
        await pool.query("DELETE FROM commission_payouts")
        expect((await post({ barberId: "kondwani", weekStart: WEEK, expectedAmount: 3000 }, "mgr-mulanje")).status).toBe(201)
        expect((await post({ barberId: "kondwani", weekStart: WEEK, branchId: "mulanje", expectedAmount: 3000 }, "mgr-town")).status).toBe(403)

        // No commission at a branch he never worked at: still the 403.
        const none = await post({ barberId: "kondwani", weekStart: WEEK, branchId: "salima-town", expectedAmount: 1 })
        expect(none.status).toBe(403)
        expect(none.body.error).toBe("This barber belongs to another branch")
    })

    it("voids without deleting, allows paying again, and audits", async () => {
        await pay("mulanje", "chisomo", 10000)
        const body = { barberId: "chisomo", weekStart: WEEK, branchId: "mulanje" }
        const first = await post(body)
        const voided = await voidIt(first.body.id)
        expect(voided.status).toBe(200)
        expect(await chisomoPayout()).toEqual({ status: "unpaid" })

        const row = await pool.query("SELECT voided_by, voided_at FROM commission_payouts WHERE id = $1", [first.body.id])
        expect(row.rows[0].voided_by).toBe("owner")
        expect(row.rows[0].voided_at).not.toBeNull()
        expect((await voidIt(first.body.id)).status).toBe(409)
        expect(await auditRows("commission_payout_voided")).toHaveLength(1)

        const second = await post(body)
        expect(second.status).toBe(201)
        expect(second.body.id).not.toBe(first.body.id)
        expect((await pool.query("SELECT id FROM commission_payouts")).rows).toHaveLength(2)
    })

    it("freezes the paid amount and shows the difference when payments change later", async () => {
        const first = await pay("mulanje", "chisomo", 10000)
        const paid = await post({ barberId: "chisomo", weekStart: WEEK, branchId: "mulanje" })
        expect(paid.body.amount).toBe(3000)

        const extra = await pay("mulanje", "chisomo", 10000)
        expect(await chisomoPayout()).toMatchObject({ status: "paid", amount: 3000, difference: 3000 })

        await pool.query("DELETE FROM payments WHERE id IN ($1, $2)", [first, extra])
        await pay("mulanje", "chisomo", 5000)
        expect(await chisomoPayout()).toMatchObject({ status: "paid", amount: 3000, difference: -1500 })
    })

    it("returns payoutWeek null unless the range is exactly one Monday-Sunday week", async () => {
        await pay("mulanje", "chisomo", 10000)
        for (const range of ["from=2026-11-10&to=2026-11-16", "from=2026-11-09&to=2026-11-14", "from=2026-11-09&to=2026-11-22"]) {
            const res = await getReport("owner", `/api/payments/commissions/report?period=custom&${range}`)
            expect(res.status).toBe(200)
            expect(res.body.payoutWeek).toBeNull()
            expect(res.body.rows[0].payout).toBeUndefined()
        }
    })

    it("refuses when the commission changed since the staff member looked, and stores nothing", async () => {
        await pay("mulanje", "chisomo", 10000)
        const missing = await auth(request(app).post("/api/commission-payouts"), "owner").send({
            barberId: "chisomo",
            weekStart: WEEK,
            branchId: "mulanje",
        })
        expect(missing.status).toBe(400)

        await pay("mulanje", "chisomo", 10000)
        const stale = await post({ barberId: "chisomo", weekStart: WEEK, branchId: "mulanje", expectedAmount: 3000 })
        expect(stale.status).toBe(409)
        expect(stale.body.error).toBe("The commission for this week changed to MK6,000. Please review it and try again.")
        expect((await pool.query("SELECT 1 FROM commission_payouts")).rows).toHaveLength(0)
        expect(await auditRows("commission_paid")).toHaveLength(0)

        const fresh = await post({ barberId: "chisomo", weekStart: WEEK, branchId: "mulanje", expectedAmount: 6000 })
        expect(fresh.status).toBe(201)
    })

    it("keeps a payout visible and voidable after its payments are deleted and the barber is deactivated", async () => {
        const id = await pay("mulanje", "chisomo", 10000)
        await pay("salima-kamuzu", "kondwani", 10000)
        const paid = await post({ barberId: "chisomo", weekStart: WEEK, branchId: "mulanje" })
        expect(paid.status).toBe(201)
        await pool.query("DELETE FROM payments WHERE id = $1", [id])
        await pool.query("UPDATE barbers SET active = false WHERE id = 'chisomo'")

        const res = await getReport()
        const row = res.body.rows.find((r: { barberId: string }) => r.barberId === "chisomo")
        expect(row).toMatchObject({
            barberName: "Chisomo Phiri",
            branchId: "mulanje",
            branchName: "Mulanje",
            services: 0,
            revenue: 0,
            commission: 0,
            rate: 30,
            payout: { status: "paid", id: paid.body.id, amount: 3000, difference: -3000 },
        })
        expect(res.body.totals).toEqual({ services: 1, revenue: 10000, commission: 3500 })
        const branches = res.body.rows.map((r: { branchName: string }) => r.branchName)
        expect(branches).toEqual([...branches].sort((a, b) => a.localeCompare(b)))

        // A manager at another branch does not get this branch's synthetic row.
        const other = await getReport("mgr-kamuzu")
        expect(other.body.rows.some((r: { barberId: string }) => r.barberId === "chisomo")).toBe(false)
        const own = await getReport("mgr-mulanje")
        expect(own.body.rows.some((r: { barberId: string }) => r.barberId === "chisomo")).toBe(true)

        expect((await voidIt(paid.body.id)).status).toBe(200)
        const after = await getReport()
        expect(after.body.rows.some((r: { barberId: string }) => r.barberId === "chisomo")).toBe(false)
    })
})

describe("deleting a payment in a paid week", () => {
    const del = (id: number, user: string) => auth(request(app).delete(`/api/payments/${id}`), user)

    it("refuses a manager, lets the owner, and lets the manager once the payout is voided", async () => {
        const first = await pay("mulanje", "chisomo", 10000)
        const second = await pay("mulanje", "chisomo", 10000)
        const third = await pay("mulanje", "chisomo", 10000)
        const paid = await post({ barberId: "chisomo", weekStart: WEEK, branchId: "mulanje", expectedAmount: 9000 })
        expect(paid.status).toBe(201)

        const refused = await del(first, "mgr-mulanje")
        expect(refused.status).toBe(403)
        expect(refused.body.error).toBe("This week has been marked paid. Ask the owner to delete this payment.")
        expect((await pool.query("SELECT 1 FROM payments WHERE id = $1", [first])).rows).toHaveLength(1)

        expect((await del(second, "owner")).status).toBe(200)
        expect(await chisomoPayout()).toMatchObject({ status: "paid", amount: 9000, difference: -3000 })

        expect((await voidIt(paid.body.id)).status).toBe(200)
        expect((await del(third, "mgr-mulanje")).status).toBe(200)
    })

    it("lets a manager delete a payment in an unpaid week", async () => {
        const id = await pay("mulanje", "chisomo", 10000)
        expect((await del(id, "mgr-mulanje")).status).toBe(200)
    })
})
