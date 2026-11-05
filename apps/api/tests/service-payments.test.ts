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

const stored = async () => (await pool.query("SELECT service_name, total_amount, tip_amount FROM payments ORDER BY id")).rows

describe("service payment pricing", () => {
    it("ignores a tampered totalAmount and servicePrice for a fixed service", async () => {
        const res = await pay({ totalAmount: 1, servicePrice: 1, tip: 2000 })
        expect(res.status).toBe(201)
        expect(res.body.payment).toMatchObject({ totalAmount: 12000, tipAmount: 2000, serviceName: "Haircut & Shave" })
        expect(await stored()).toEqual([{ service_name: "Haircut & Shave", total_amount: 12000, tip_amount: 2000 }])
    })

    it("sums several services and joins the names", async () => {
        const res = await pay({ services: ["Haircut & Shave", "Beard Trim"] })
        expect(res.status).toBe(201)
        expect(res.body.payment).toMatchObject({ totalAmount: 15000, tipAmount: 0, serviceName: "Haircut & Shave + Beard Trim" })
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

    it("rejects a negative tip", async () => {
        const res = await pay({ tip: -1 })
        expect(res.status).toBe(400)
        expect(res.body.error).toBe("Tip cannot be negative")
        expect(await stored()).toEqual([])
    })

    it("requires a servicePrice inside the range for a ranged service", async () => {
        const missing = await pay({ services: [GREY] })
        expect(missing.status).toBe(400)
        expect(missing.body.error).toBe("Service price must be between MK10000 and MK20000")
        expect((await pay({ services: [GREY], servicePrice: 9999 })).status).toBe(400)
        expect((await pay({ services: [GREY], servicePrice: 20001 })).status).toBe(400)
        expect(await stored()).toEqual([])

        const ok = await pay({ services: [GREY], servicePrice: 15000, tip: 500 })
        expect(ok.status).toBe(201)
        expect(ok.body.payment).toMatchObject({ totalAmount: 15500, tipAmount: 500 })
    })

    it("treats a quoted service (Travel Fees) as at-least with no upper bound", async () => {
        const low = await pay({ services: ["Beard Trim (Mobile)", "Travel Fees"], servicePrice: 9999 })
        expect(low.status).toBe(400)
        expect(low.body.error).toBe("Service price must be at least MK10000")
        const ok = await pay({ services: ["Beard Trim (Mobile)", "Travel Fees"], servicePrice: 40000 })
        expect(ok.status).toBe(201)
        expect(ok.body.payment.totalAmount).toBe(40000)
    })
})

describe("tips never change a ranged or quoted service price", () => {
    it("stores price and tip separately and commissions on the price only", async () => {
        const res = await pay({ services: [GREY], servicePrice: 15000, tip: 3000 })
        expect(res.status).toBe(201)
        expect(res.body.payment).toMatchObject({ totalAmount: 18000, tipAmount: 3000 })
        expect(await stored()).toMatchObject([{ total_amount: 18000, tip_amount: 3000 }])

        const report = await request(app)
            .get(`/api/payments/commissions/report?${WEEK}&branchId=mulanje`)
            .set("Authorization", `Bearer ${tokenFor("owner")}`)
        expect(report.body.totals).toMatchObject({ revenue: 15000, tips: 3000 })
    })

    it("accepts the range maximum plus a tip (the tip does not count toward the max)", async () => {
        const res = await pay({ services: [GREY], servicePrice: 19000, tip: 3000 })
        expect(res.status).toBe(201)
        expect(res.body.payment).toMatchObject({ totalAmount: 22000, tipAmount: 3000 })
    })

    it("rejects a below-minimum price even when the tip would lift the total over it", async () => {
        const res = await pay({ services: [GREY], servicePrice: 9000, tip: 3000 })
        expect(res.status).toBe(400)
        expect(res.body.error).toBe("Service price must be between MK10000 and MK20000")
        expect(await stored()).toEqual([])
    })

    it("adds the tip on top of a quoted Travel Fees price", async () => {
        const res = await pay({ services: ["Travel Fees"], servicePrice: 7000, tip: 1000 })
        expect(res.status).toBe(201)
        expect(res.body.payment).toMatchObject({ totalAmount: 8000, tipAmount: 1000 })
    })
})

describe("commission excludes tips", () => {
    it("computes revenue and commission on service price only and reports tips", async () => {
        await pay({ tip: 2000 }) // 10000 service + 2000 tip
        await pay({ services: ["Beard Trim"], tip: 1000 })
        const res = await request(app)
            .get(`/api/payments/commissions/report?${WEEK}&branchId=mulanje`)
            .set("Authorization", `Bearer ${tokenFor("owner")}`)
        expect(res.status).toBe(200)
        const row = res.body.rows.find((r: { barberId: string }) => r.barberId === "chisomo")
        expect(row).toMatchObject({ services: 2, revenue: 15000, rate: 30, commission: 4500, tips: 3000 })
        expect(res.body.totals).toMatchObject({ revenue: 15000, commission: 4500, tips: 3000 })
        expect(res.body.branches[0]).toMatchObject({ tips: 3000 })
    })

    it("adds a Tips column to the CSV", async () => {
        await pay({ tip: 2000 })
        const res = await request(app)
            .get(`/api/exports/commissions?${WEEK}&branchId=mulanje`)
            .set("Authorization", `Bearer ${tokenFor("owner")}`)
        const lines = res.text.split("\r\n")
        expect(lines[0]).toBe('"Barber","Branch","Services","Revenue (MK)","Rate (%)","Commission (MK)","Tips (MK)"')
        expect(lines).toContain('"Chisomo Phiri","Mulanje","1","10000","30","3000","2000"')
        expect(lines[lines.length - 1]).toBe('"Total","","1","10000","","3000","2000"')
    })
})
