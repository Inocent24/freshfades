import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { addDays } from "../src/lib/booking-date"
import { generateBranchSlots, nowInBlantyre } from "../src/modules/bookings/bookings.slots"
import { MAX_ACTIVE_BOOKINGS_PER_PHONE } from "../src/modules/bookings/bookings.service"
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
const slots = generateBranchSlots("mulanje")
const LIMIT_MESSAGE = "You already have 2 upcoming bookings. Please cancel one or call the shop to book more."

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

/** Inserts upcoming confirmed bookings for the test phone directly (the public limiter allows only 20 POSTs per file). */
async function seedUpcoming(count: number): Promise<number[]> {
    const ids: number[] = []
    for (let i = 0; i < count; i++) {
        const res = await pool.query<{ id: number }>(
            `INSERT INTO bookings (branch_id, services, barber, customer_name, customer_phone, booking_date, time_slot, price)
             VALUES ('mulanje', ARRAY['Haircut & Shave'], 'Chisomo Phiri', 'Customer', '+265999123456', $1::date, $2, 'MK1')
             RETURNING id`,
            [tomorrow(), slots[i]],
        )
        ids.push(res.rows[0].id)
    }
    return ids
}

describe("per-phone booking limit", () => {
    it("allows two upcoming bookings and rejects the third with a friendly message", async () => {
        expect(MAX_ACTIVE_BOOKINGS_PER_PHONE).toBe(2)
        expect((await book({ timeSlot: slots[0] })).status).toBe(201)
        expect((await book({ timeSlot: slots[1] })).status).toBe(201)
        const third = await book({ timeSlot: slots[2] })
        expect(third.status).toBe(409)
        expect(third.body.error).toBe(LIMIT_MESSAGE)
    })

    it("counts the same number written in a different format", async () => {
        expect((await book({ timeSlot: slots[0], customerPhone: "0999 123 456" })).status).toBe(201)
        expect((await book({ timeSlot: slots[1], customerPhone: "999123456" })).status).toBe(201)
        expect((await book({ timeSlot: slots[2], customerPhone: "+265 999 123 456" })).status).toBe(409)
    })

    it("does not limit a different phone number", async () => {
        await seedUpcoming(2)
        expect((await book({ timeSlot: slots[5], customerPhone: "+265888123456" })).status).toBe(201)
    })

    it("does not count cancelled, no-show, completed or past bookings", async () => {
        const ids = await seedUpcoming(2)
        await pool.query("UPDATE bookings SET status = 'cancelled' WHERE id = $1", [ids[0]])
        await pool.query("UPDATE bookings SET status = 'no_show' WHERE id = $1", [ids[1]])
        expect((await book({ timeSlot: slots[5] })).status).toBe(201)
        await pool.query("UPDATE bookings SET status = 'completed' WHERE id = $1", [ids[0]])
        await pool.query("UPDATE bookings SET status = 'confirmed', booking_date = CURRENT_DATE - 5 WHERE id = $1", [ids[1]])
        expect((await book({ timeSlot: slots[6] })).status).toBe(201)
        const blocked = await book({ timeSlot: slots[7] })
        expect(blocked.status).toBe(409)
    })

    it("counts bookings across branches", async () => {
        await seedUpcoming(2)
        const other = await request(app)
            .post("/api/bookings")
            .send(body({ branchId: "salima-town", barber: "Any Available", timeSlot: generateBranchSlots("salima-town")[0] }))
        expect(other.status).toBe(409)
        expect(other.body.error).toBe(LIMIT_MESSAGE)
    })

    it("lets only the cap through when requests arrive in parallel", async () => {
        const results = await Promise.all([0, 1, 2].map((i) => book({ timeSlot: slots[i] })))
        expect(results.filter((r) => r.status === 201)).toHaveLength(2)
        const rejected = results.filter((r) => r.status === 409)
        expect(rejected).toHaveLength(1)
        expect(rejected[0].body.error).toBe(LIMIT_MESSAGE)
    })

    it("does not limit staff-created bookings", async () => {
        await seedUpcoming(2)
        const res = await request(app)
            .post("/api/bookings")
            .set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
            .send(body({ timeSlot: slots[5] }))
        expect(res.status).toBe(201)
    })
})
