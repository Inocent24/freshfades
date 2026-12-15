import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { addDays } from "../src/lib/booking-date"
import { generateBranchSlots, nowInBlantyre } from "../src/modules/bookings/bookings.slots"
import { nextPhone, resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor } from "./helpers"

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
const today = () => nowInBlantyre().date
const tomorrow = () => addDays(today(), 1)
const slots = generateBranchSlots("mulanje")
const SLOT = slots[0]

const book = (overrides: Record<string, unknown> = {}, user?: string) => {
    const req = request(app)
        .post("/api/bookings")
        .send({
            branchId: "mulanje",
            services: ["Haircut & Shave"],
            barber: "Chisomo Phiri",
            customerName: "Customer",
            customerPhone: nextPhone(),
            bookingDate: tomorrow(),
            timeSlot: SLOT,
            ...overrides,
        })
    return user ? req.set(as(user)) : req
}
const freeSlots = async (barber: string, date = tomorrow()) =>
    (await request(app).get("/api/bookings/available-slots").query({ branchId: "mulanje", barber, date })).body.slots as string[]
const rename = (name: string, user = "owner") =>
    request(app).patch("/api/staff/chisomo").set(as(user)).send({ name })
const insertBooking = (barber: string, date: string, branchId = "mulanje", slot = slots[3]) =>
    pool.query(
        `INSERT INTO bookings (branch_id, services, barber, customer_name, customer_phone, booking_date, time_slot, price)
         VALUES ($1, ARRAY['Haircut & Shave'], $2, 'C', '', $3::date, $4, 'MK1')`,
        [branchId, barber, date, slot],
    )

describe("renaming a barber", () => {
    it("keeps today's and future bookings with the barber, so their slots stay taken", async () => {
        expect((await book()).status).toBe(201)
        expect(await freeSlots("Chisomo Phiri")).not.toContain(SLOT)

        const res = await rename("  Chisomo Banda  ")
        expect(res.status).toBe(200)
        expect(res.body.barber.name).toBe("Chisomo Banda")

        const row = (await pool.query("SELECT barber FROM bookings")).rows
        expect(row).toEqual([{ barber: "Chisomo Banda" }])
        expect(await freeSlots("Chisomo Banda")).not.toContain(SLOT)
        const again = await book({ barber: "Chisomo Banda" })
        expect(again.status).toBe(409)
    })

    it("leaves past bookings, other branches and other barbers alone", async () => {
        await insertBooking("Chisomo Phiri", addDays(today(), -1))
        await insertBooking("Chisomo Phiri", today(), "salima-kamuzu")
        await insertBooking("Kondwani Mwale", tomorrow(), "mulanje", slots[4])
        await insertBooking("Chisomo Phiri", today(), "mulanje", slots[5])

        expect((await rename("Chisomo Banda")).status).toBe(200)

        const rows = (await pool.query("SELECT branch_id, barber, booking_date::text AS d FROM bookings ORDER BY id")).rows
        expect(rows.map((r) => r.barber)).toEqual(["Chisomo Phiri", "Chisomo Phiri", "Kondwani Mwale", "Chisomo Banda"])
    })

    it("does nothing for a no-op rename, even with stray spaces", async () => {
        await insertBooking("Chisomo Phiri", tomorrow())
        const before = (await pool.query("SELECT updated_at FROM barbers WHERE id = 'chisomo'")).rows[0].updated_at
        const res = await rename("  Chisomo Phiri ")
        expect(res.status).toBe(200)
        expect(res.body.barber.name).toBe("Chisomo Phiri")
        expect((await pool.query("SELECT updated_at FROM barbers WHERE id = 'chisomo'")).rows[0].updated_at).toEqual(before)
        expect((await pool.query("SELECT barber FROM bookings")).rows).toEqual([{ barber: "Chisomo Phiri" }])
    })

    it("refuses a blank name and a clashing name without touching bookings", async () => {
        await insertBooking("Chisomo Phiri", tomorrow())
        expect((await rename("   ")).status).toBe(400)

        await pool.query("INSERT INTO barbers (id, branch_id, name) VALUES ('second', 'mulanje', 'Second One')")
        expect((await rename("Second One")).status).toBe(409)
        expect((await pool.query("SELECT barber FROM bookings")).rows).toEqual([{ barber: "Chisomo Phiri" }])
        expect((await pool.query("SELECT name FROM barbers WHERE id = 'chisomo'")).rows[0].name).toBe("Chisomo Phiri")
    })

    it("lets a manager rename their own branch's barber and carries the bookings over", async () => {
        expect((await book()).status).toBe(201)
        expect((await rename("Chisomo Banda", "mgr-mulanje")).status).toBe(200)
        expect((await pool.query("SELECT barber FROM bookings")).rows).toEqual([{ barber: "Chisomo Banda" }])
    })
})

describe("a shop marked closed for the day", () => {
    const setDay = (branchId: string, date: string, status: "open" | "closed", closedAt = false) =>
        pool.query(
            `INSERT INTO branch_days (branch_id, day, status, closed_at) VALUES ($1, $2::date, $3, $4)
             ON CONFLICT (branch_id, day) DO UPDATE SET status = EXCLUDED.status, closed_at = EXCLUDED.closed_at`,
            [branchId, date, status, closedAt ? new Date() : null],
        )

    it("shows no slots and refuses bookings, for the public and for staff", async () => {
        expect((await freeSlots("Any Available")).length).toBeGreaterThan(0)
        await setDay("mulanje", tomorrow(), "closed")

        expect(await freeSlots("Any Available")).toEqual([])
        expect(await freeSlots("Chisomo Phiri")).toEqual([])

        const publicBooking = await book()
        expect(publicBooking.status).toBe(409)
        expect(publicBooking.body.error).toBe("The shop is closed on this day. Please choose another day.")
        expect((await book({}, "mgr-mulanje")).status).toBe(409)
        expect((await book({}, "owner")).status).toBe(409)
        expect((await pool.query("SELECT count(*)::int AS n FROM bookings")).rows[0].n).toBe(0)
    })

    it("only closes that branch and that day", async () => {
        await setDay("mulanje", tomorrow(), "closed")
        expect((await book({ bookingDate: addDays(tomorrow(), 1) })).status).not.toBe(409)
        const other = await request(app)
            .get("/api/bookings/available-slots")
            .query({ branchId: "salima-kamuzu", barber: "Any Available", date: tomorrow() })
        expect(other.body.slots.length).toBeGreaterThan(0)
    })

    it("treats an open day, including an ended shift, like any other day", async () => {
        await setDay("mulanje", tomorrow(), "open", true)
        expect((await freeSlots("Any Available")).length).toBeGreaterThan(0)
        expect((await book()).status).toBe(201)
    })
})
