import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import fs from "fs/promises"
import path from "path"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { addDays } from "../src/lib/booking-date"
import { csvCell } from "../src/modules/exports/exports.controller"
import { generateBranchSlots, nowInBlantyre } from "../src/modules/bookings/bookings.slots"
import { resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
    await seedBarbers()
    await pool.query("TRUNCATE events, gallery_photos RESTART IDENTITY")
})

afterAll(async () => {
    await pool.end()
})

const as = (user: string) => ({ Authorization: `Bearer ${tokenFor(user)}` })

describe("bookings", () => {
    it("rejects over-long free text and too many services", async () => {
        const valid = {
            branchId: "mulanje",
            services: ["Haircut & Shave"],
            barber: "Chisomo Phiri",
            customerName: "Customer",
            customerPhone: "+265999123456",
            bookingDate: addDays(nowInBlantyre().date, 1),
            timeSlot: generateBranchSlots("mulanje")[0],
        }
        const long = await request(app).post("/api/bookings").send({ ...valid, customerName: "x".repeat(101) })
        expect(long.status).toBe(400)
        expect(long.body.error).toContain("customerName")
        expect((await request(app).post("/api/bookings").send({ ...valid, notes: "x".repeat(501) })).status).toBe(400)
        expect((await request(app).post("/api/bookings").send({ ...valid, services: Array(11).fill("Beard Trim") })).status).toBe(400)
        expect((await pool.query("SELECT 1 FROM bookings")).rows).toHaveLength(0)
    })
})

describe("service payment price", () => {
    const pay = (servicePrice: number) =>
        request(app)
            .post("/api/payments")
            .set(as("mgr-mulanje"))
            .send({ type: "service", services: ["Haircut & Shave"], barberId: "chisomo", method: "cash", servicePrice })

    it("rejects zero, negative and absurd prices", async () => {
        for (const price of [0, -500, 1_000_001]) {
            const res = await pay(price)
            expect(res.status, String(price)).toBe(400)
            expect(res.body.error).toContain("servicePrice")
        }
    })

    it("limits payment text fields", async () => {
        const res = await request(app)
            .post("/api/payments")
            .set(as("mgr-mulanje"))
            .send({ type: "service", services: ["Haircut & Shave"], barberId: "chisomo", method: "cash", notes: "x".repeat(501) })
        expect(res.status).toBe(400)
    })
})

describe("csv cells", () => {
    it("neutralises formulas, tabs and carriage returns in strings only", () => {
        expect(csvCell("=SUM(A1)")).toBe(`"'=SUM(A1)"`)
        expect(csvCell("\t=1+1")).toBe(`"'\t=1+1"`)
        expect(csvCell("\r=1+1")).toBe(`"'\r=1+1"`)
        expect(csvCell("-5 off")).toBe(`"'-5 off"`)
        expect(csvCell(-1500)).toBe('"-1500"')
        expect(csvCell('say "hi"')).toBe('"say ""hi"""')
    })
})

describe("audit and analytics input", () => {
    it("has no route for clients to post audit entries, whatever the action", async () => {
        for (const action of ["payment_deleted", "booking_created", "shift_opened", "shift_closed", "shop_closed", "clock_in"]) {
            const res = await request(app).post("/api/audit").set(as("mgr-mulanje")).send({ action, description: "forged" })
            expect(res.status, action).toBe(404)
        }
    })

    it("never stores a reset or invite link's secret, at any depth or as a plain string", async () => {
        const log = (eventData: unknown) => request(app).post("/api/analytics/log").send({ eventType: "error", eventData })
        const token = "a".repeat(64)
        expect((await log({ message: `failed at http://x.test/#/reset-password/${token}`, page: `/reset-password/${token}` })).status).toBe(201)
        expect((await log({ a: { b: [{ c: `https://x.test/#/reset-password/${token}?x=1` }] } })).status).toBe(201)
        expect((await log(`#/reset-password/${token}`)).status).toBe(201)
        const stored = (await pool.query("SELECT event_data FROM events ORDER BY id")).rows.map((r) => JSON.stringify(r.event_data))
        expect(stored).toHaveLength(3)
        for (const value of stored) {
            expect(value).not.toContain(token)
            expect(value).toContain("reset-password/[redacted]")
        }
        expect(JSON.parse(stored[0])).toEqual({
            message: "failed at http://x.test/#/reset-password/[redacted]",
            page: "/reset-password/[redacted]",
        })
    })

    it("accepts known event types and rejects unknown types and big payloads", async () => {
        const log = (body: object) => request(app).post("/api/analytics/log").send(body)
        expect((await log({ eventType: "page_view", eventData: { page: "home" } })).status).toBe(201)
        expect((await log({ eventType: "booking_time_completed" })).status).toBe(201)
        expect((await log({ eventType: "made_up_event" })).status).toBe(400)
        const big = await log({ eventType: "error", eventData: { message: "x".repeat(5000) } })
        expect(big.status).toBe(400)
        expect((await pool.query("SELECT count(*)::int AS n FROM events")).rows[0].n).toBe(2)
    })
})

describe("gallery", () => {
    it("does not expose uploadedBy on the public list", async () => {
        await pool.query("INSERT INTO gallery_photos (url, category, uploaded_by) VALUES ('/uploads/gallery/a.png', 'fades', 1)")
        const res = await request(app).get("/api/gallery")
        expect(res.status).toBe(200)
        expect(res.body.photos).toHaveLength(1)
        expect(res.body.photos[0]).not.toHaveProperty("uploadedBy")
        expect(res.body.photos[0].url).toBe("/uploads/gallery/a.png")
    })
})

describe("inventory imageUrl and uploads", () => {
    let n = 0
    const item = (imageUrl?: string) =>
        request(app)
            .post("/api/inventory")
            .set(as("mgr-mulanje"))
            .send({ name: `Pomade ${n++}`, category: "Hair", stock: 1, price: 1000, ...(imageUrl === undefined ? {} : { imageUrl }) })

    it("accepts only an empty value or an /uploads/ path", async () => {
        expect((await item("https://evil.example/x.png")).status).toBe(400)
        expect((await item("javascript:alert(1)")).status).toBe(400)
        expect((await item("/uploads/products/a.png")).status).toBe(201)
        expect((await item("")).status).toBe(201)
        expect((await item()).status).toBe(201)
    })

    it("rejects a non-image product upload and leaves no file", async () => {
        const dir = path.join(__dirname, "../uploads/products")
        const before = await fs.readdir(dir)
        const res = await request(app)
            .post("/api/inventory/upload-image")
            .set(as("mgr-mulanje"))
            .attach("image", Buffer.from("just text"), { filename: "p.png", contentType: "image/png" })
        expect(res.status).toBe(400)
        expect(res.body.error).toBe("That file isn't a valid image")
        expect(await fs.readdir(dir)).toEqual(before)
    })

    it("rejects a non-image service photo and leaves no file", async () => {
        const dir = path.join(__dirname, "../uploads/service-photos")
        const before = await fs.readdir(dir)
        const res = await request(app)
            .post("/api/service-photos")
            .set(as("owner"))
            .field("serviceName", "Haircut")
            .attach("image", Buffer.from("just text"), { filename: "p.jpg", contentType: "image/jpeg" })
        expect(res.status).toBe(400)
        expect(await fs.readdir(dir)).toEqual(before)
    })
})
