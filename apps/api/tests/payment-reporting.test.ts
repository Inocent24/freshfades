import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { blantyreDate, resolveCommissionPeriod } from "../src/lib/commission-period"
import { resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
    await seedBarbers()
    await pool.query("INSERT INTO barbers (id, branch_id, name, active) VALUES ('mphatso-banda', 'mulanje', 'Mphatso Banda', true)")
})

afterAll(async () => {
    await pool.end()
})

const as = (user: string) => ({ Authorization: `Bearer ${tokenFor(user)}` })

/** Calendar-date arithmetic on a YYYY-MM-DD string, independent of the host clock and time zone. */
function addDays(date: string, days: number): string {
    return new Date(new Date(`${date}T00:00:00Z`).getTime() + days * 86_400_000).toISOString().slice(0, 10)
}

/** Inserts a service payment at a Blantyre wall-clock time (UTC+2, no DST). */
async function insertPayment(date: string, time: string, amount: number, barberId = "chisomo") {
    await pool.query(
        `INSERT INTO payments (branch_id, cashier, customer_name, type, service_name, barber_id, total_amount, payment_method, created_at)
         VALUES ('mulanje', 'mgr-mulanje', 'Customer', 'service', 'Haircut & Shave', $1, $2, 'cash', $3::timestamptz)`,
        [barberId, amount, `${date}T${time}+02:00`],
    )
}

const today = () => blantyreDate(new Date())
const summaryOf = async () => (await request(app).get("/api/payments/summary").set(as("owner"))).body.totals

describe("real barber names", () => {
    it("GET /api/payments returns the barber's name", async () => {
        await insertPayment(today(), "12:00:00", 12000, "mphatso-banda")
        const res = await request(app).get("/api/payments").set(as("owner"))
        expect(res.status).toBe(200)
        expect(res.body.payments[0]).toMatchObject({ barberId: "mphatso-banda", barberName: "Mphatso Banda" })
    })

    it("POST /api/payments returns the barber's name", async () => {
        const res = await request(app)
            .post("/api/payments")
            .set(as("mgr-mulanje"))
            .send({ type: "service", services: ["Haircut & Shave"], barberId: "mphatso-banda", customerName: "Customer", method: "cash" })
        expect(res.status).toBe(201)
        expect(res.body.payment).toMatchObject({ barberId: "mphatso-banda", barberName: "Mphatso Banda" })
    })

    it("GET /api/payments/commissions returns the barber's name", async () => {
        await insertPayment(today(), "12:00:00", 12000, "mphatso-banda")
        const res = await request(app).get("/api/payments/commissions").set(as("owner"))
        expect(res.status).toBe(200)
        expect(res.body.commissions).toEqual([expect.objectContaining({ barberId: "mphatso-banda", barberName: "Mphatso Banda" })])
    })

    it("the revenue CSV shows the name, not the id", async () => {
        await insertPayment(today(), "12:00:00", 12000, "mphatso-banda")
        const res = await request(app).get("/api/exports/revenue").set(as("owner"))
        expect(res.status).toBe(200)
        expect(res.text).toContain("Mphatso Banda")
        expect(res.text).not.toContain("mphatso-banda")
    })
})

describe("totals on Blantyre's calendar (database session time zone is UTC)", () => {
    it("today starts at Blantyre midnight", async () => {
        await insertPayment(today(), "00:05:00", 11111)
        await insertPayment(addDays(today(), -1), "23:55:00", 22222)
        expect((await summaryOf()).today).toBe(11111)
    })

    it("the week starts at Blantyre's Monday midnight", async () => {
        const monday = resolveCommissionPeriod({ period: "this_week" }).from
        await insertPayment(monday, "00:05:00", 33333)
        await insertPayment(addDays(monday, -1), "23:55:00", 44444)
        expect((await summaryOf()).week).toBe(33333)
    })

    it("the month starts at Blantyre's first-of-month midnight", async () => {
        const first = resolveCommissionPeriod({ period: "this_month" }).from
        await insertPayment(first, "00:05:00", 55555)
        await insertPayment(addDays(first, -1), "23:55:00", 66666)
        expect((await summaryOf()).month).toBe(55555)
    })

    it("GET /api/payments from/to cover whole Blantyre days", async () => {
        await insertPayment(today(), "00:05:00", 77777)
        await insertPayment(addDays(today(), -1), "23:55:00", 88888)
        const res = await request(app).get(`/api/payments?from=${today()}&to=${today()}`).set(as("owner"))
        expect(res.status).toBe(200)
        expect(res.body.payments.map((p: { totalAmount: number }) => p.totalAmount)).toEqual([77777])
    })
})

describe("revenue CSV time zone", () => {
    it("exports Blantyre date and time whatever the server's TZ", async () => {
        await insertPayment("2026-03-04", "01:00:00", 12000)
        const previous = process.env.TZ
        process.env.TZ = "America/New_York"
        try {
            const res = await request(app).get("/api/exports/revenue").set(as("owner"))
            expect(res.status).toBe(200)
            expect(res.text).toContain('"04/03/2026","01:00"')
        } finally {
            if (previous === undefined) delete process.env.TZ
            else process.env.TZ = previous
        }
    })
})

describe("revenue figures for services and product sales", () => {
    // Haircut & Shave (10000) paid by cash; Pomade (15000) paid by airtel.
    async function seedSales() {
        await pool.query(
            "INSERT INTO inventory_items (branch_id, name, category, stock, price) VALUES ('mulanje', 'Pomade', 'Hair', 5, 15000)",
        )
        const service = await request(app)
            .post("/api/payments")
            .set(as("mgr-mulanje"))
            .send({ type: "service", services: ["Haircut & Shave"], barberId: "chisomo", customerName: "A", method: "cash" })
        expect(service.status).toBe(201)
        const product = await request(app)
            .post("/api/payments")
            .set(as("mgr-mulanje"))
            .send({ type: "product", productName: "Pomade", quantity: 1, customerName: "B", method: "airtel" })
        expect(product.status).toBe(201)
    }

    it("summary totals, product sales and method breakdown add up", async () => {
        await seedSales()
        const res = await request(app).get("/api/payments/summary").set(as("mgr-mulanje"))
        expect(res.status).toBe(200)
        const { totals } = res.body
        expect(totals).toMatchObject({
            today: 25000,
            week: 25000,
            month: 25000,
            product: { today: 15000, week: 15000, month: 15000 },
        })
        expect(totals.methods.cash.amount).toBe(10000)
        expect(totals.methods.airtel.amount).toBe(15000)
        expect(res.body.topServices.today[0].revenue).toBe(10000)
    })

    it("revenue breakdown lists the service revenue", async () => {
        await seedSales()
        const res = await request(app).get("/api/payments/revenue-breakdown").set(as("mgr-mulanje"))
        expect(res.status).toBe(200)
        expect(res.body.services[0]).toMatchObject({ name: "Haircut & Shave", revenue: 10000, percentage: 100 })
    })

    it("revenue CSV Amount is the charged total", async () => {
        await seedSales()
        const day = today()
        const res = await request(app).get(`/api/exports/revenue?period=custom&from=${day}&to=${day}`).set(as("mgr-mulanje"))
        expect(res.status).toBe(200)
        const [header, ...rows] = res.text.trim().split(/\r?\n/)
        const split = (line: string) => line.split(",").map((cell) => cell.replace(/^"|"$/g, ""))
        const cols = split(header)
        const amount = cols.indexOf("Amount (MK)")
        expect(cols).not.toContain("Tip (MK)")
        expect(split(rows.find((row) => row.includes("Haircut & Shave"))!)[amount]).toBe("10000")
    })
})
