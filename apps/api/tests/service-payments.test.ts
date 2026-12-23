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

const GREY = "Grey Hair Coverage / Colour Touch-Up" // MK10000-20000
const WEEK = `period=custom&from=${new Date().toISOString().slice(0, 10)}&to=${new Date().toISOString().slice(0, 10)}`

const pay = (overrides: Record<string, unknown> = {}, user = "mgr-mulanje") =>
    request(app)
        .post("/api/payments")
        .set("Authorization", `Bearer ${tokenFor(user)}`)
        .send({ type: "service", services: ["Haircut & Shave"], barberId: "chisomo", customerName: "Customer", method: "cash", ...overrides })

const stored = async () => (await pool.query("SELECT service_name, total_amount FROM payments ORDER BY id")).rows

describe("service payment pricing", () => {
    it("ignores a tampered totalAmount and servicePrice for a fixed service", async () => {
        const res = await pay({ totalAmount: 1, servicePrice: 1 })
        expect(res.status).toBe(201)
        expect(res.body.payment).toMatchObject({ totalAmount: 10000, serviceName: "Haircut & Shave" })
        expect(await stored()).toEqual([{ service_name: "Haircut & Shave", total_amount: 10000 }])
    })

    it("sums several services and joins the names", async () => {
        const res = await pay({ services: ["Haircut & Shave", "Beard Trim"] })
        expect(res.status).toBe(201)
        expect(res.body.payment).toMatchObject({ totalAmount: 15000, serviceName: "Haircut & Shave + Beard Trim" })
    })

    it("still accepts the legacy serviceName string", async () => {
        const res = await pay({ services: undefined, serviceName: "Haircut & Shave + Beard Trim", totalAmount: 1 })
        expect(res.status).toBe(201)
        expect(res.body.payment.totalAmount).toBe(15000)
    })

    it("rejects an unknown service", async () => {
        const res = await pay({ services: ["Haircut & Shave", "Nonsense"] })
        expect(res.status).toBe(400)
        expect(res.body.error).toBe("Unknown service: Nonsense")
        expect(await stored()).toEqual([])
    })

    it("ignores a tip sent by an older client and does not store it", async () => {
        const res = await pay({ tip: 2000 })
        expect(res.status).toBe(201)
        expect(res.body.payment).toMatchObject({ totalAmount: 10000, serviceName: "Haircut & Shave" })
        expect(res.body.payment).not.toHaveProperty("tipAmount")
        expect(res.body.payment).not.toHaveProperty("tip")
        const rows = (await pool.query("SELECT total_amount, tip_amount FROM payments")).rows
        expect(rows).toEqual([{ total_amount: 10000, tip_amount: 0 }])
    })

    it("requires a servicePrice inside the range for a ranged service", async () => {
        const missing = await pay({ services: [GREY] })
        expect(missing.status).toBe(400)
        expect(missing.body.error).toBe("Service price must be between MK10,000 and MK20,000")
        expect((await pay({ services: [GREY], servicePrice: 9999 })).status).toBe(400)
        expect((await pay({ services: [GREY], servicePrice: 20001 })).status).toBe(400)
        expect(await stored()).toEqual([])

        const ok = await pay({ services: [GREY], servicePrice: 15000 })
        expect(ok.status).toBe(201)
        expect(ok.body.payment).toMatchObject({ totalAmount: 15000 })
    })

    it("treats a quoted service (Travel Fees) as at-least with no upper bound", async () => {
        const low = await pay({ services: ["Beard Trim (Mobile)", "Travel Fees"], servicePrice: 9999 })
        expect(low.status).toBe(400)
        expect(low.body.error).toBe("Service price must be at least MK10,000")
        const ok = await pay({ services: ["Beard Trim (Mobile)", "Travel Fees"], servicePrice: 40000 })
        expect(ok.status).toBe(201)
        expect(ok.body.payment.totalAmount).toBe(40000)
    })
})

describe("ranged and quoted service pricing", () => {
    it("stores the entered price and commissions on it", async () => {
        const res = await pay({ services: [GREY], servicePrice: 15000 })
        expect(res.status).toBe(201)
        expect(res.body.payment).toMatchObject({ totalAmount: 15000 })
        expect(await stored()).toMatchObject([{ total_amount: 15000 }])

        const report = await request(app)
            .get(`/api/payments/commissions/report?${WEEK}&branchId=mulanje`)
            .set("Authorization", `Bearer ${tokenFor("owner")}`)
        expect(report.body.totals).toMatchObject({ revenue: 15000 })
    })

    it("accepts the range maximum", async () => {
        const res = await pay({ services: [GREY], servicePrice: 20000 })
        expect(res.status).toBe(201)
        expect(res.body.payment).toMatchObject({ totalAmount: 20000 })
    })

    it("rejects a below-minimum price", async () => {
        const res = await pay({ services: [GREY], servicePrice: 9000 })
        expect(res.status).toBe(400)
        expect(res.body.error).toBe("Service price must be between MK10,000 and MK20,000")
        expect(await stored()).toEqual([])
    })

    it("stores a quoted Travel Fees price as entered", async () => {
        const res = await pay({ services: ["Travel Fees"], servicePrice: 7000 })
        expect(res.status).toBe(201)
        expect(res.body.payment).toMatchObject({ totalAmount: 7000 })
    })
})

describe("commission on service price", () => {
    it("computes revenue and commission on the service price", async () => {
        await pay()
        await pay({ services: ["Beard Trim"] })
        const res = await request(app)
            .get(`/api/payments/commissions/report?${WEEK}&branchId=mulanje`)
            .set("Authorization", `Bearer ${tokenFor("owner")}`)
        expect(res.status).toBe(200)
        const row = res.body.rows.find((r: { barberId: string }) => r.barberId === "chisomo")
        expect(row).toMatchObject({ services: 2, revenue: 15000, rate: 30, commission: 4500 })
        expect(row).not.toHaveProperty("tips")
        expect(res.body.totals).toEqual({ services: 2, revenue: 15000, commission: 4500 })
    })

    it("has no Tips column in the CSV", async () => {
        await pay()
        const res = await request(app)
            .get(`/api/exports/commissions?${WEEK}&branchId=mulanje`)
            .set("Authorization", `Bearer ${tokenFor("owner")}`)
        const lines = res.text.split("\r\n")
        expect(lines[0]).toBe('"Barber","Branch","Services","Revenue (MK)","Rate (%)","Commission (MK)"')
        expect(lines).toContain('"Chisomo Phiri","Mulanje","1","10000","30","3000"')
        expect(lines[lines.length - 1]).toBe('"Total","","1","10000","","3000"')
    })
})
