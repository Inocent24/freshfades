import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import jwt from "jsonwebtoken"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { addDays } from "../src/lib/booking-date"
import { generateBranchSlots, nowInBlantyre } from "../src/modules/bookings/bookings.slots"
import { resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor, nextPhone } from "./helpers"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
    await seedBarbers()
})

afterAll(async () => {
    await pool.end()
})

const tomorrow = () => addDays(nowInBlantyre().date, 1)

function book(overrides: Record<string, unknown> = {}, bearer?: string) {
    const req = request(app).post("/api/bookings")
    if (bearer) req.set("Authorization", `Bearer ${bearer}`)
    return req.send({
        branchId: "mulanje",
        services: ["Haircut & Shave"],
        barber: "Chisomo Phiri",
        customerName: "Customer",
        customerPhone: nextPhone(),
        bookingDate: tomorrow(),
        timeSlot: generateBranchSlots("mulanje")[0],
        ...overrides,
    })
}

const count = async () => Number((await pool.query("SELECT count(*) FROM bookings")).rows[0].count)

describe("public bookings and barbers", () => {
    it("rejects another branch's barber with 403 and stores nothing", async () => {
        const res = await book({ barber: "Kondwani Mwale" })
        expect(res.status).toBe(403)
        expect(res.body.error).toBe("This barber belongs to another branch")
        expect(await count()).toBe(0)
    })

    it("accepts the branch's own barber and Any Available", async () => {
        expect((await book()).status).toBe(201)
        expect((await book({ barber: "Any Available", timeSlot: generateBranchSlots("mulanje")[1] })).status).toBe(201)
    })

    it("keeps unknown and inactive barbers at 400", async () => {
        expect((await book({ barber: "Nobody Here" })).status).toBe(400)
        expect((await book({ branchId: "salima-kamuzu", barber: "Retired Rick", timeSlot: generateBranchSlots("salima-kamuzu")[0] })).status).toBe(400)
        expect(await count()).toBe(0)
    })

    it("still books for a customer with a stale or garbage token", async () => {
        const stale = jwt.sign({ sub: 999, username: "gone", role: "manager", branchId: "mulanje" }, process.env.JWT_SECRET!, { algorithm: "HS256" })
        expect((await book({}, stale)).status).toBe(201)
        expect((await book({ timeSlot: generateBranchSlots("mulanje")[1] }, "not-a-jwt")).status).toBe(201)
    })
})

describe("staff bookings", () => {
    it("refuses a manager naming another branch, even with that branch's barber", async () => {
        const res = await book({ branchId: "salima-kamuzu", barber: "Kondwani Mwale", timeSlot: generateBranchSlots("salima-kamuzu")[0] }, tokenFor("mgr-mulanje"))
        expect(res.status).toBe(403)
        expect(res.body.error).toBe("Cannot access another branch")
        expect(await count()).toBe(0)
    })

    it("lets a manager book their own branch but not with another branch's barber", async () => {
        expect((await book({}, tokenFor("mgr-mulanje"))).status).toBe(201)
        const res = await book({ barber: "Kondwani Mwale", timeSlot: generateBranchSlots("mulanje")[1] }, tokenFor("mgr-mulanje"))
        expect(res.status).toBe(403)
        expect(await count()).toBe(1)
    })

    it("lets an owner book any branch with that branch's barber, but not a barber from elsewhere", async () => {
        const slot = generateBranchSlots("salima-kamuzu")[0]
        const ok = await book({ branchId: "salima-kamuzu", barber: "Kondwani Mwale", timeSlot: slot }, tokenFor("owner"))
        expect(ok.status).toBe(201)
        expect(ok.body.booking.branchId).toBe("salima-kamuzu")
        const wrong = await book({ branchId: "salima-kamuzu", barber: "Chisomo Phiri", timeSlot: generateBranchSlots("salima-kamuzu")[1] }, tokenFor("owner"))
        expect(wrong.status).toBe(403)
        expect(await count()).toBe(1)
    })
})
