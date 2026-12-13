import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import jwt from "jsonwebtoken"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { runMigrations } from "../src/migrations"
import { ApiError } from "../src/middleware/errorHandler"
import { defaultCommissionPeriod, resolveCommissionPeriod } from "../src/lib/commission-period"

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
const WEEK = "period=custom&from=2026-03-02&to=2026-03-08"
const AT = "2026-03-04T10:00:00+02:00"

async function pay(branchId: string, barberId: string | null, amount: number, type = "service", at = AT) {
    await pool.query(
        `INSERT INTO payments (branch_id, cashier, customer_name, type, service_name, product_name, barber_id,
            total_amount, payment_method, created_at)
         VALUES ($1, 'test', 'Customer', $2, $3, $4, $5, $6, 'cash', $7)`,
        [branchId, type, type === "service" ? "Haircut" : null, type === "product" ? "Pomade" : null, barberId, amount, at],
    )
}

async function seedPayments() {
    await pay("mulanje", "chisomo", 10000)
    await pay("mulanje", "chisomo", 20000)
    await pay("mulanje", "kondwani", 5000) // kondwani also worked at mulanje
    await pay("salima-kamuzu", "kondwani", 6000)
    await pay("salima-kamuzu", "kondwani", 4010) // 10010 * 35% = 3503.5 -> 3504
    await pay("salima-town", "takondwa", 20000)
}

const get = (url: string, user?: string) => {
    const req = request(app).get(url)
    return user ? req.set("Authorization", `Bearer ${tokenFor(user)}`) : req
}

const auditRows = async (action?: string) =>
    (
        await pool.query(
            `SELECT * FROM audit_log ${action ? "WHERE action = $1" : ""} ORDER BY id`,
            action ? [action] : [],
        )
    ).rows

beforeAll(async () => {
    await runMigrations()
    const db = await pool.query("SELECT current_database() AS name")
    if (db.rows[0].name !== "freshfades_test") {
        throw new Error(`Refusing to run against database ${db.rows[0].name}`)
    }
})

beforeEach(async () => {
    await pool.query("TRUNCATE payments, audit_log, barbers, users RESTART IDENTITY CASCADE")
    for (const user of USERS) {
        await pool.query(
            "INSERT INTO users (id, username, password_hash, role, branch_id) VALUES ($1, $2, 'x', $3, $4)",
            [user.id, user.username, user.role, user.branchId],
        )
    }
    await pool.query(
        `INSERT INTO barbers (id, branch_id, name, active) VALUES
            ('chisomo', 'mulanje', 'Chisomo Phiri', true),
            ('kondwani', 'salima-kamuzu', 'Kondwani Mwale', true),
            ('takondwa', 'salima-town', 'Takondwa Banda', true),
            ('retired', 'salima-kamuzu', 'Retired Rick', false)`,
    )
})

afterAll(async () => {
    await pool.end()
})

describe("branch scope", () => {
    it("manager sees only rows for their own branch", async () => {
        await seedPayments()
        const res = await get(`/api/payments/commissions/report?${WEEK}`, "mgr-kamuzu")
        expect(res.status).toBe(200)
        expect(res.body.branchId).toBe("salima-kamuzu")
        expect(res.body.rows).toHaveLength(1)
        expect(res.body.rows[0]).toMatchObject({ barberId: "kondwani", branchId: "salima-kamuzu", revenue: 10010 })
    })

    it("manager naming another branch gets 403 on report and CSV, with no audit row; own branch is 200", async () => {
        await seedPayments()
        const report = await get(`/api/payments/commissions/report?${WEEK}&branchId=mulanje&logView=1`, "mgr-kamuzu")
        const csv = await get(`/api/exports/commissions?${WEEK}&branchId=mulanje`, "mgr-kamuzu")
        expect(report.status).toBe(403)
        expect(csv.status).toBe(403)
        expect(await auditRows()).toHaveLength(0)

        const own = await get(`/api/payments/commissions/report?${WEEK}&branchId=salima-kamuzu`, "mgr-kamuzu")
        expect(own.status).toBe(200)
    })

    it("owner sees all three branches, can filter, and gets 400 for an unknown branch", async () => {
        await seedPayments()
        const all = await get(`/api/payments/commissions/report?${WEEK}`, "owner")
        expect(all.status).toBe(200)
        expect(all.body.branchId).toBeNull()
        expect(all.body.branches.map((b: { branchId: string }) => b.branchId)).toEqual([
            "mulanje",
            "salima-kamuzu",
            "salima-town",
        ])

        const one = await get(`/api/payments/commissions/report?${WEEK}&branchId=salima-town`, "owner")
        expect(one.body.rows.map((r: { branchId: string }) => r.branchId)).toEqual(["salima-town"])

        const bad = await get(`/api/payments/commissions/report?${WEEK}&branchId=nowhere`, "owner")
        expect(bad.status).toBe(400)
    })

    it("rejects missing and invalid tokens with 401 on both endpoints", async () => {
        for (const url of [`/api/payments/commissions/report?${WEEK}`, `/api/exports/commissions?${WEEK}`]) {
            expect((await get(url)).status).toBe(401)
            const bad = await request(app).get(url).set("Authorization", "Bearer not-a-token")
            expect(bad.status).toBe(401)
        }
    })
})

describe("commission maths", () => {
    it("uses 35% at the Salima branches and 30% at Mulanje, with exact amounts", async () => {
        await seedPayments()
        const res = await get(`/api/payments/commissions/report?${WEEK}`, "owner")
        const find = (barberId: string, branchId: string) =>
            res.body.rows.find((r: { barberId: string; branchId: string }) => r.barberId === barberId && r.branchId === branchId)
        expect(find("chisomo", "mulanje")).toMatchObject({ services: 2, revenue: 30000, rate: 30, commission: 9000 })
        expect(find("kondwani", "mulanje")).toMatchObject({ services: 1, revenue: 5000, rate: 30, commission: 1500 })
        expect(find("kondwani", "salima-kamuzu")).toMatchObject({ services: 2, revenue: 10010, rate: 35, commission: 3504 })
        expect(find("takondwa", "salima-town")).toMatchObject({ services: 1, revenue: 20000, rate: 35, commission: 7000 })
        expect(find("takondwa", "salima-town").barberName).toBe("Takondwa Banda")
        expect(find("takondwa", "salima-town").branchName).toBe("Salima – Town")
    })

    it("totals and branch subtotals equal the sum of the rows, rounding included", async () => {
        await seedPayments()
        const { body } = await get(`/api/payments/commissions/report?${WEEK}`, "owner")
        type Row = { branchId: string; services: number; revenue: number; commission: number }
        const sum = (rows: Row[]) => ({
            services: rows.reduce((a, r) => a + r.services, 0),
            revenue: rows.reduce((a, r) => a + r.revenue, 0),
            commission: rows.reduce((a, r) => a + r.commission, 0),
        })
        expect(body.totals).toEqual(sum(body.rows))
        expect(body.totals).toEqual({ services: 6, revenue: 65010, commission: 21004 })
        for (const branch of body.branches) {
            const { branchId, branchName, ...totals } = branch
            expect(branchName).toBeTruthy()
            expect(totals).toEqual(sum(body.rows.filter((r: Row) => r.branchId === branchId)))
        }
    })

    it("excludes product payments", async () => {
        await seedPayments()
        await pay("mulanje", "chisomo", 99999, "product")
        const { body } = await get(`/api/payments/commissions/report?${WEEK}`, "owner")
        expect(body.totals.revenue).toBe(65010)
    })

    it("lists active barbers with zeros, hides idle inactive ones, keeps inactive ones with payments", async () => {
        await pool.query("INSERT INTO barbers (id, branch_id, name, active) VALUES ('newbie', 'salima-town', 'New Barber', true)")
        const empty = await get(`/api/payments/commissions/report?${WEEK}&branchId=salima-town`, "owner")
        expect(empty.body.rows).toEqual(
            expect.arrayContaining([
                expect.objectContaining({ barberId: "newbie", services: 0, revenue: 0, rate: 35, commission: 0 }),
                expect.objectContaining({ barberId: "takondwa", services: 0, rate: 35, commission: 0 }),
            ]),
        )
        const kamuzu = await get(`/api/payments/commissions/report?${WEEK}&branchId=salima-kamuzu`, "owner")
        expect(kamuzu.body.rows.map((r: { barberId: string }) => r.barberId)).not.toContain("retired")

        await pay("salima-kamuzu", "retired", 1000)
        const after = await get(`/api/payments/commissions/report?${WEEK}&branchId=salima-kamuzu`, "owner")
        expect(after.body.rows.find((r: { barberId: string }) => r.barberId === "retired")).toMatchObject({
            barberName: "Retired Rick",
            services: 1,
            commission: 350,
        })
    })

    it("splits pay weeks at Blantyre midnight regardless of the database time zone", async () => {
        const tz = await pool.query("SHOW timezone")
        expect(tz.rows[0].TimeZone).toBe("UTC")
        await pay("mulanje", "chisomo", 1000, "service", "2026-03-08T23:59:30+02:00") // Sunday
        await pay("mulanje", "chisomo", 2000, "service", "2026-03-09T00:00:00+02:00") // Monday
        const row = async (range: string) =>
            (await get(`/api/payments/commissions/report?${range}&branchId=mulanje`, "owner")).body.rows.find(
                (r: { barberId: string }) => r.barberId === "chisomo",
            )
        expect(await row("period=custom&from=2026-03-02&to=2026-03-08")).toMatchObject({ services: 1, revenue: 1000 })
        expect(await row("period=custom&from=2026-03-09&to=2026-03-15")).toMatchObject({ services: 1, revenue: 2000 })
    })
})

describe("period resolution", () => {
    it("treats Blantyre Monday as the start of a new pay week", () => {
        const monday = new Date("2026-11-08T22:30:00Z") // Monday 00:30 in Blantyre
        expect(defaultCommissionPeriod(monday)).toBe("last_week")
        expect(resolveCommissionPeriod({}, monday)).toEqual({ period: "last_week", from: "2026-11-02", to: "2026-11-08" })

        const sunday = new Date("2026-11-08T21:30:00Z") // still Sunday 23:30
        expect(defaultCommissionPeriod(sunday)).toBe("this_week")
        expect(resolveCommissionPeriod({}, sunday)).toEqual({ period: "this_week", from: "2026-11-02", to: "2026-11-08" })
    })

    it("resolves today, last_week and this_month (February)", () => {
        const now = new Date("2026-02-11T10:00:00Z")
        expect(resolveCommissionPeriod({ period: "today" }, now)).toEqual({ period: "today", from: "2026-02-11", to: "2026-02-11" })
        expect(resolveCommissionPeriod({ period: "last_week" }, now)).toEqual({ period: "last_week", from: "2026-02-02", to: "2026-02-08" })
        expect(resolveCommissionPeriod({ period: "this_month" }, now)).toEqual({ period: "this_month", from: "2026-02-01", to: "2026-02-28" })
    })

    it("rejects invalid input with a 400 ApiError", () => {
        const now = new Date("2026-02-11T10:00:00Z")
        const status = (query: object) => {
            try {
                resolveCommissionPeriod(query, now)
            } catch (error) {
                return error instanceof ApiError ? error.status : -1
            }
            return 0
        }
        expect(status({ period: "custom", from: "2026-02-30", to: "2026-03-01" })).toBe(400)
        expect(status({ period: "custom", from: "2026-03-05", to: "2026-03-01" })).toBe(400)
        expect(status({ period: "custom", from: "2026-03-01" })).toBe(400)
        expect(status({ period: "custom", from: "2026-3-1", to: "2026-03-02" })).toBe(400)
        expect(status({ from: "2026-03-01", to: "2026-03-02" })).toBe(400)
        expect(status({ period: "today", from: "2026-03-01", to: "2026-03-02" })).toBe(400)
        expect(status({ period: "yesterday" })).toBe(400)
        expect(status({ period: ["today"] })).toBe(400)
        expect(status({ period: "custom", from: "2026-03-01", to: "2026-03-02" })).toBe(0)
    })

    it("snaps any day to its Monday-Sunday week, across month and year ends", () => {
        const week = (iso: string) => resolveCommissionPeriod({ period: "this_week" }, new Date(`${iso}T10:00:00Z`))
        expect(week("2026-03-04")).toEqual({ period: "this_week", from: "2026-03-02", to: "2026-03-08" }) // Wednesday
        expect(week("2026-03-02")).toEqual({ period: "this_week", from: "2026-03-02", to: "2026-03-08" }) // Monday
        expect(week("2026-03-08")).toEqual({ period: "this_week", from: "2026-03-02", to: "2026-03-08" }) // Sunday
        expect(week("2026-03-31")).toEqual({ period: "this_week", from: "2026-03-30", to: "2026-04-05" }) // month end
        expect(week("2026-12-30")).toEqual({ period: "this_week", from: "2026-12-28", to: "2027-01-03" }) // year end
        expect(resolveCommissionPeriod({ period: "last_week" }, new Date("2026-01-01T10:00:00Z"))).toEqual({
            period: "last_week",
            from: "2025-12-22",
            to: "2025-12-28",
        })
    })

    it("accepts the leap day and rejects impossible or out-of-range dates with the same 400 message", () => {
        const custom = (from: string, to: string) => resolveCommissionPeriod({ period: "custom", from, to })
        expect(custom("2028-02-29", "2028-02-29")).toEqual({ period: "custom", from: "2028-02-29", to: "2028-02-29" })
        for (const bad of ["2026-02-29", "2026-02-31", "2026-13-01", "2026-00-10", "2026-01-00"]) {
            try {
                custom(bad, "2027-01-01")
                expect.unreachable(bad)
            } catch (error) {
                expect(error).toBeInstanceOf(ApiError)
                expect((error as ApiError).status).toBe(400)
                expect((error as ApiError).message).toBe("from/to must be valid YYYY-MM-DD dates")
            }
        }
    })

    it("returns 400 over HTTP for an out-of-range month", async () => {
        const res = await get("/api/payments/commissions/report?period=custom&from=2026-13-01&to=2026-12-01", "owner")
        expect(res.status).toBe(400)
        expect(res.body.message ?? res.body.error).toBe("from/to must be valid YYYY-MM-DD dates")
    })

    it("default period starts on a Monday and spans seven days", () => {
        const { from, to } = resolveCommissionPeriod({})
        expect(new Date(`${from}T00:00:00Z`).getUTCDay()).toBe(1)
        expect((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000).toBe(6)
    })
})

describe("audit trail", () => {
    const view = (user: string, extra = "") => get(`/api/payments/commissions/report?${WEEK}&logView=1${extra}`, user)

    it("writes one commission_viewed entry only when logView=1", async () => {
        await get(`/api/payments/commissions/report?${WEEK}`, "owner")
        expect(await auditRows()).toHaveLength(0)

        await view("owner")
        const rows = await auditRows("commission_viewed")
        expect(rows).toHaveLength(1)
        expect(rows[0]).toMatchObject({
            actor: "owner",
            branch_id: "all",
            description: "Viewed barber commission: All branches, 2026-03-02 to 2026-03-08",
        })
    })

    it("dedupes the same user and filters within 5 minutes, but not different filters, users or after the window", async () => {
        await view("owner")
        await view("owner")
        expect(await auditRows("commission_viewed")).toHaveLength(1)

        await view("owner", "&branchId=mulanje")
        expect(await auditRows("commission_viewed")).toHaveLength(2)

        await view("owner2")
        expect(await auditRows("commission_viewed")).toHaveLength(3)

        await pool.query("UPDATE audit_log SET created_at = now() - interval '6 minutes'")
        await view("owner")
        expect(await auditRows("commission_viewed")).toHaveLength(4)
    })

    it("writes a single row for two concurrent identical requests", async () => {
        const results = await Promise.all([view("owner"), view("owner")])
        expect(results.map((r) => r.status)).toEqual([200, 200])
        expect(await auditRows("commission_viewed")).toHaveLength(1)
    })

    it("records the right branch and keeps the all-branches entry away from managers", async () => {
        await view("owner")
        await view("owner", "&branchId=salima-town")
        await view("mgr-kamuzu")
        const byBranch = (await auditRows("commission_viewed")).map((r) => r.branch_id).sort()
        expect(byBranch).toEqual(["all", "salima-kamuzu", "salima-town"])

        const list = await get("/api/audit", "mgr-kamuzu")
        expect(list.status).toBe(200)
        const branches = list.body.entries.map((e: { branchId: string }) => e.branchId)
        expect(branches).toEqual(["salima-kamuzu"])
    })

    it("cannot be forged through POST /api/audit", async () => {
        const res = await request(app)
            .post("/api/audit")
            .set("Authorization", `Bearer ${tokenFor("owner")}`)
            .send({ branchId: "mulanje", action: "commission_viewed", description: "fake" })
        expect(res.status).toBe(400)
        expect(await auditRows()).toHaveLength(0)
    })
})

describe("CSV export", () => {
    const csvUrl = (extra = "") => `/api/exports/commissions?${WEEK}${extra}`

    it("scopes like the report for managers and totals correctly", async () => {
        await seedPayments()
        const res = await get(csvUrl(), "mgr-kamuzu")
        expect(res.status).toBe(200)
        expect(res.headers["content-disposition"]).toContain("freshfades-commission-2026-03-02-to-2026-03-08.csv")
        const lines = res.text.split("\r\n")
        expect(lines[0]).toBe('"Barber","Branch","Services","Revenue (MK)","Rate (%)","Commission (MK)"')
        expect(lines[1]).toBe('"Kondwani Mwale","Salima – Kamuzu Road","2","10010","35","3504"')
        expect(lines[2]).toBe('"Total","","2","10010","","3504"')
        expect(lines).toHaveLength(3)
    })

    it("gives the owner subtotal rows per branch and a final total", async () => {
        await seedPayments()
        const lines = (await get(csvUrl(), "owner")).text.split("\r\n")
        expect(lines.filter((l) => l.startsWith('"Subtotal"'))).toHaveLength(3)
        expect(lines).toContain('"Subtotal","Mulanje","3","35000","","10500"')
        expect(lines[lines.length - 1]).toBe('"Total","","6","65010","","21004"')

        const single = (await get(csvUrl("&branchId=mulanje"), "owner")).text.split("\r\n")
        expect(single.some((l) => l.startsWith('"Subtotal"'))).toBe(false)
    })

    it("logs commission_exported, dedupes it, and does not dedupe against a view", async () => {
        await get(csvUrl(), "owner")
        await get(csvUrl(), "owner")
        const exported = await auditRows("commission_exported")
        expect(exported).toHaveLength(1)
        expect(exported[0].description).toBe("Exported barber commission CSV: All branches, 2026-03-02 to 2026-03-08")

        await get(`/api/payments/commissions/report?${WEEK}&logView=1`, "owner")
        expect(await auditRows("commission_viewed")).toHaveLength(1)
        expect(await auditRows("commission_exported")).toHaveLength(1)
    })
})
