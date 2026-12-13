import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { addDays } from "../src/lib/booking-date"
import { generateBranchSlots, nowInBlantyre } from "../src/modules/bookings/bookings.slots"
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

const tomorrow = () => addDays(nowInBlantyre().date, 1)
/** The n-th day from tomorrow: the one-per-day rule needs each booking of a phone on its own day. */
const day = (n: number) => addDays(nowInBlantyre().date, 1 + n)
const slots = generateBranchSlots("mulanje")
const DAY_MESSAGE = "You already have a booking on this day. Please choose another day or call the shop."

function body(overrides: Record<string, unknown> = {}) {
    return {
        branchId: "mulanje",
        services: ["Haircut & Shave"],
        barber: "Chisomo Phiri",
        customerName: "Customer",
        customerPhone: "+265999123456",
        bookingDate: tomorrow(),
        timeSlot: slots[0],
        ...overrides,
    }
}

const book = (overrides: Record<string, unknown> = {}) => request(app).post("/api/bookings").send(body(overrides))


describe("one booking per phone per day", () => {
    it("rejects a second booking for the same phone on the same day", async () => {
        expect((await book({ timeSlot: slots[0] })).status).toBe(201)
        const second = await book({ timeSlot: slots[1] })
        expect(second.status).toBe(409)
        expect(second.body.error).toBe(DAY_MESSAGE)
    })

    it("matches the same number written in another format", async () => {
        expect((await book({ timeSlot: slots[0] })).status).toBe(201)
        const second = await book({ timeSlot: slots[1], customerPhone: "0999 123 456" })
        expect(second.status).toBe(409)
        expect(second.body.error).toBe(DAY_MESSAGE)
    })

    it("allows the same phone on a different day while under the upcoming cap", async () => {
        // Public bookings reach only today+2 up to the current time, so seed the later day directly.
        await pool.query(
            `INSERT INTO bookings (branch_id, services, barber, customer_name, customer_phone, booking_date, time_slot, price)
             VALUES ('mulanje', ARRAY['Haircut & Shave'], 'Chisomo Phiri', 'Customer', '+265999123456', $1::date, $2, 'MK1')`,
            [day(1), slots[0]],
        )
        expect((await book({ timeSlot: slots[0], bookingDate: day(0) })).status).toBe(201)
    })

    it("allows a different phone on the same day", async () => {
        expect((await book({ timeSlot: slots[0] })).status).toBe(201)
        expect((await book({ timeSlot: slots[1], customerPhone: "+265888123456" })).status).toBe(201)
    })

    it("allows the day again once the first booking is cancelled or a no-show", async () => {
        const first = await book({ timeSlot: slots[0] })
        expect(first.status).toBe(201)
        await pool.query("UPDATE bookings SET status = 'cancelled' WHERE id = $1", [first.body.booking.id])
        const second = await book({ timeSlot: slots[1] })
        expect(second.status).toBe(201)
        await pool.query("UPDATE bookings SET status = 'no_show' WHERE id = $1", [second.body.booking.id])
        expect((await book({ timeSlot: slots[2] })).status).toBe(201)
    })

    it("still counts a completed booking on that day", async () => {
        const first = await book({ timeSlot: slots[0] })
        await pool.query("UPDATE bookings SET status = 'completed' WHERE id = $1", [first.body.booking.id])
        const second = await book({ timeSlot: slots[1] })
        expect(second.status).toBe(409)
        expect(second.body.error).toBe(DAY_MESSAGE)
    })

    it("lets only one of several parallel same-day requests through", async () => {
        const results = await Promise.all([0, 1, 2].map((i) => book({ timeSlot: slots[i] })))
        expect(results.filter((r) => r.status === 201)).toHaveLength(1)
        expect(results.filter((r) => r.status === 409 && r.body.error === DAY_MESSAGE)).toHaveLength(2)
    })

    it("does not apply to staff-created bookings", async () => {
        expect((await book({ timeSlot: slots[0] })).status).toBe(201)
        const res = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
            .send(body({ timeSlot: slots[1] }))
        expect(res.status).toBe(201)
    })
})
