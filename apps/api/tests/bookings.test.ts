import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { addDays } from "../src/lib/booking-date"
import { generateBranchSlots, nowInBlantyre } from "../src/modules/bookings/bookings.slots"
import { resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor, nextPhone } from "./helpers"

// Pin every connection's session time zone to one whose calendar date differs from Blantyre's right now,
// so the "default date" test is meaningful at any time of day (Blantyre is UTC+2, hour >= 12 -> UTC+14).
const blantyreHour = Number(nowInBlantyre().time.slice(0, 2))
const ZONE = blantyreHour >= 12 ? "Etc/GMT-14" : "Etc/GMT+12"
pool.on("connect", (client) => {
    void client.query(`SET timezone TO '${ZONE}'`)
})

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

describe("booking creation", () => {
    it("accepts a real slot", async () => {
        const res = await book()
        expect(res.status).toBe(201)
    })

    it("rejects a time that is not one of the branch's slots", async () => {
        for (const timeSlot of ["03:17", "23:30", "banana"]) {
            const res = await book({ timeSlot })
            expect(res.status, `timeSlot ${timeSlot}`).toBe(400)
        }
        expect((await pool.query("SELECT 1 FROM bookings")).rowCount).toBe(0)
    })

    it("rejects an inactive barber", async () => {
        const res = await book({
            branchId: "salima-kamuzu",
            barber: "Retired Rick",
            timeSlot: generateBranchSlots("salima-kamuzu")[0],
        })
        expect(res.status).toBe(400)
    })

    it("defaults the date to today in Blantyre, not the database time zone", async () => {
        // Via the service: the route would reject a slot that has already passed today.
        const { createBooking } = await import("../src/modules/bookings/bookings.service")
        const created = await createBooking({
            branchId: "mulanje",
            services: ["Haircut & Shave"],
            barber: "Chisomo Phiri",
            customerName: "Customer",
            customerPhone: "+265999123456",
            timeSlot: slots[0],
        })
        const stored = await pool.query("SELECT to_char(booking_date, 'YYYY-MM-DD') AS d FROM bookings WHERE id = $1", [
            created.id,
        ])
        expect(stored.rows[0].d).toBe(nowInBlantyre().date)
    })
})

describe("booking status", () => {
    it("reconfirming into a slot another booking now holds returns 409", async () => {
        const first = await book()
        expect(first.status).toBe(201)
        expect((await setStatus(first.body.booking.id, "cancelled")).status).toBe(200)
        expect((await book()).status).toBe(201)

        const res = await setStatus(first.body.booking.id, "confirmed")
        expect(res.status).toBe(409)
    })
})

describe("booking list", () => {
    it("rejects an invalid ?date= with 400", async () => {
        const res = await request(app)
            .get("/api/bookings?date=2026-02-30")
            .set("Authorization", `Bearer ${tokenFor("owner")}`)
        expect(res.status).toBe(400)
    })
})

describe("booking price", () => {
    it("ignores the client price and derives it from the services table", async () => {
        const res = await book({ services: ["Haircut & Shave", "Beard Trim"], price: "MK1" })
        expect(res.status).toBe(201)
        expect(res.body.booking.price).toBe("MK15,000")
    })

    it("prefixes From for ranges and unpriced services", async () => {
        const range = await book({ services: ["Grey Hair Coverage / Colour Touch-Up"], price: "MK1" })
        expect(range.body.booking.price).toBe("From MK10,000")
        const free = await book({ services: ["Beard Trim", "Travel Fees"], timeSlot: slots[1], price: "MK1" })
        expect(free.body.booking.price).toBe("From MK5,000")
    })

    it("prices in-shop and (Mobile) names from the table", async () => {
        const res = await book({ services: ["Haircut & Shave (Mobile)", "Beard Trim (Mobile)"], timeSlot: slots[2] })
        expect(res.status).toBe(201)
        expect(res.body.booking.price).toBe("MK35,000")
    })

    it("prices the legacy single service field", async () => {
        const res = await book({ services: undefined, service: "Facial Steaming", timeSlot: slots[3], price: "MK1" })
        expect(res.body.booking.price).toBe("MK15,000")
    })
})

describe("booking unknown services", () => {
    it("rejects an unknown service name with 400 and stores nothing", async () => {
        const res = await book({ services: ["Haircut & Shave", "Kid's Haircut"] })
        expect(res.status).toBe(400)
        expect(res.body.error).toBe("Unknown service: Kid's Haircut. Please choose from the price list.")
        expect((await pool.query("SELECT 1 FROM bookings")).rowCount).toBe(0)
    })

    it("rejects an unknown legacy single service", async () => {
        const res = await book({ services: undefined, service: "Nonsense" })
        expect(res.status).toBe(400)
        expect((await pool.query("SELECT 1 FROM bookings")).rowCount).toBe(0)
    })

    it("rejects an inactive service", async () => {
        await pool.query("UPDATE services SET active = false WHERE name = 'Beard Trim'")
        try {
            const res = await book({ services: ["Beard Trim"] })
            expect(res.status).toBe(400)
        } finally {
            await pool.query("UPDATE services SET active = true WHERE name = 'Beard Trim'")
        }
    })
})
