import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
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
const slots = generateBranchSlots("mulanje")

function body(overrides: Record<string, unknown> = {}) {
    return {
        branchId: "mulanje",
        services: ["Haircut & Shave"],
        barber: "Chisomo Phiri",
        customerName: "Customer",
        customerPhone: nextPhone(),
        bookingDate: tomorrow(),
        timeSlot: slots[0],
        ...overrides,
    }
}

const book = (overrides: Record<string, unknown> = {}) => request(app).post("/api/bookings").send(body(overrides))

const setStatus = (id: number, status: string) =>
    request(app)
        .patch(`/api/bookings/${id}/status`)
        .set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
        .send({ status })

// Separate from bookings.test.ts: the public booking limiter (20 POSTs per process) would otherwise 429 these.
describe("slot capacity", () => {
    const ANY = "Any Available"
    const addMphatso = () =>
        pool.query("INSERT INTO barbers (id, branch_id, name, active) VALUES ('mphatso', 'mulanje', 'Mphatso Banda', true)")
    const availableFor = async (barber: string) => {
        const res = await request(app).get("/api/bookings/available-slots").query({ branchId: "mulanje", barber, date: tomorrow() })
        expect(res.status).toBe(200)
        return res.body.slots as string[]
    }

    it("blocks a named barber after Any Available took the only seat", async () => {
        expect((await book({ barber: ANY })).status).toBe(201)
        expect((await book({ barber: "Chisomo Phiri" })).status).toBe(409)
    })

    it("blocks Any Available after the only barber is booked", async () => {
        expect((await book({ barber: "Chisomo Phiri" })).status).toBe(201)
        expect((await book({ barber: ANY })).status).toBe(409)
    })

    it("hides a slot taken by Any Available from the named barber's availability", async () => {
        expect((await availableFor("Chisomo Phiri")).includes(slots[0])).toBe(true)
        expect((await book({ barber: ANY })).status).toBe(201)
        expect((await availableFor("Chisomo Phiri")).includes(slots[0])).toBe(false)
    })

    it("takes two Any Available bookings with two barbers, then refuses a third", async () => {
        await addMphatso()
        expect((await book({ barber: ANY })).status).toBe(201)
        expect((await book({ barber: ANY })).status).toBe(201)
        expect((await book({ barber: ANY })).status).toBe(409)
    })

    it("lets a named barber and Any Available share a slot with two barbers", async () => {
        await addMphatso()
        expect((await book({ barber: "Chisomo Phiri" })).status).toBe(201)
        expect((await book({ barber: ANY })).status).toBe(201)
    })

    it("keeps a slot open for others after one named barber books it", async () => {
        await addMphatso()
        expect((await book({ barber: "Chisomo Phiri" })).status).toBe(201)
        expect(await availableFor(ANY)).toContain(slots[0])
        expect(await availableFor("Mphatso Banda")).toContain(slots[0])
        expect(await availableFor("Chisomo Phiri")).not.toContain(slots[0])
    })

    it("lets exactly two of three concurrent Any Available bookings through", async () => {
        await addMphatso()
        const results = await Promise.all([book({ barber: ANY }), book({ barber: ANY }), book({ barber: ANY })])
        expect(results.map((res) => res.status).sort()).toEqual([201, 201, 409])
    })

    it("refuses to reconfirm a cancelled booking whose slot was filled", async () => {
        const first = await book({ barber: ANY })
        expect(first.status).toBe(201)
        expect((await setStatus(first.body.booking.id, "cancelled")).status).toBe(200)
        expect((await book({ barber: ANY })).status).toBe(201)
        expect((await setStatus(first.body.booking.id, "confirmed")).status).toBe(409)
    })

    describe("with no active barbers", () => {
        const message = "This branch has no barbers available right now. Please choose another branch or call the shop."
        const removeBarbers = () => pool.query("UPDATE barbers SET active = false WHERE branch_id = 'mulanje'")
        // A separate client address, so these don't use up the public booking limit of the tests above.
        const post = (overrides: Record<string, unknown> = {}) => book({ barber: ANY, ...overrides }).set("X-Forwarded-For", "10.0.0.2")

        it("refuses Any Available from a customer and from signed-in staff, and offers no slots", async () => {
            await removeBarbers()
            const customer = await post()
            const staff = await post().set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
            for (const res of [customer, staff]) {
                expect(res.status).toBe(409)
                expect(res.body.error).toBe(message)
            }
            expect(await availableFor(ANY)).toEqual([])
        })

        it("refuses to reconfirm a cancelled booking", async () => {
            const first = await post()
            expect(first.status).toBe(201)
            expect((await setStatus(first.body.booking.id, "cancelled")).status).toBe(200)
            await removeBarbers()
            const res = await setStatus(first.body.booking.id, "confirmed")
            expect(res.status).toBe(409)
            expect(res.body.error).toBe(message)
        })

        it("leaves other branches bookable", async () => {
            await removeBarbers()
            const res = await post({ branchId: "salima-town", timeSlot: generateBranchSlots("salima-town")[0] })
            expect(res.status).toBe(201)
        })

        it("takes bookings again once a barber is added", async () => {
            await removeBarbers()
            expect((await post()).status).toBe(409)
            await addMphatso()
            expect(await availableFor(ANY)).toContain(slots[0])
            expect((await post()).status).toBe(201)
        })
    })
})
