import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { addDays } from "../src/lib/booking-date"
import { formatDay } from "../src/lib/dates"
import { generateBranchSlots, nowInBlantyre } from "../src/modules/bookings/bookings.slots"
import { nextPhone, resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
    await seedBarbers()
})

afterEach(() => {
    vi.useRealTimers()
})

afterAll(async () => {
    await pool.end()
})

const as = (user: string) => ({ Authorization: `Bearer ${tokenFor(user)}` })
const today = () => nowInBlantyre().date
const tomorrow = () => addDays(today(), 1)
const slots = generateBranchSlots("mulanje")
const SLOT = slots[0]

const book = (overrides: Record<string, unknown> = {}) =>
    request(app)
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

const insert = async (
    barber: string,
    { date = tomorrow(), slot = SLOT, branchId = "mulanje", status = "confirmed", name = "Mary", phone = "+265991234567" } = {},
) =>
    (
        await pool.query<{ id: number }>(
            `INSERT INTO bookings (branch_id, services, barber, customer_name, customer_phone, booking_date, time_slot, price, status)
             VALUES ($1, ARRAY['Haircut & Shave'], $2, $3, $4, $5::date, $6, 'MK1', $7) RETURNING id`,
            [branchId, barber, name, phone, date, slot, status],
        )
    ).rows[0].id

const addBarber = (id: string, name: string, branchId = "mulanje", active = true) =>
    pool.query("INSERT INTO barbers (id, branch_id, name, active) VALUES ($1, $2, $3, $4)", [id, branchId, name, active])

const remove = (id = "chisomo", user = "owner") => request(app).delete(`/api/staff/${id}`).set(as(user))
const patch = (body: Record<string, unknown>, user = "owner") =>
    request(app).patch("/api/staff/chisomo").set(as(user)).send(body)

const bookedAt = (id: number, time: string) => pool.query("UPDATE bookings SET created_at = $2 WHERE id = $1", [id, time])
const pause = () => new Promise((resolve) => setTimeout(resolve, 300))
const callIds = (res: request.Response) => (res.body.bookings.toCall as { id: number }[]).map((c) => c.id)

const barbersOfBookings = async () =>
    (await pool.query<{ barber: string }>("SELECT barber FROM bookings ORDER BY id")).rows.map((r) => r.barber)
const auditRows = async () =>
    (await pool.query("SELECT branch_id, actor, action, description FROM audit_log WHERE action LIKE 'barber_%' ORDER BY id")).rows

describe("removing a barber", () => {
    it("changes tomorrow's booking to Any Available and keeps the customer's time", async () => {
        await addBarber("second", "Second One")
        expect((await book()).status).toBe(201)

        const res = await remove()

        expect(res.status).toBe(200)
        expect(res.body).toEqual({ ok: true, bookings: { moved: 1, toCall: [] } })
        const rows = (await pool.query("SELECT barber, booking_date::text AS d, time_slot, status FROM bookings")).rows
        expect(rows).toEqual([{ barber: "Any Available", d: tomorrow(), time_slot: SLOT, status: "confirmed" }])
    })

    it("leaves past, started, finished, other-branch and other-barber bookings alone", async () => {
        const date = today()
        vi.useFakeTimers({ toFake: ["Date"] })
        vi.setSystemTime(new Date(`${date}T12:00:00+02:00`))
        await insert("Chisomo Phiri", { date: addDays(date, -1), slot: "15:00" })
        await insert("Chisomo Phiri", { date, slot: "09:00" })
        await insert("Chisomo Phiri", { slot: slots[1], status: "completed" })
        await insert("Chisomo Phiri", { slot: slots[2], status: "in_progress" })
        await insert("Chisomo Phiri", { slot: slots[3], status: "no_show" })
        await insert("Chisomo Phiri", { branchId: "salima-kamuzu" })
        await insert("Second One", { slot: slots[4] })
        await insert("Chisomo Phiri", { date, slot: "12:00" })
        await insert("Chisomo Phiri", { date, slot: "15:00" })

        const res = await remove()

        expect(res.body.bookings.moved).toBe(2)
        expect(await barbersOfBookings()).toEqual([
            ...Array(6).fill("Chisomo Phiri"),
            "Second One",
            "Any Available",
            "Any Available",
        ])
    })

    it("lists the customer to call when a slot now has more bookings than barbers", async () => {
        await addBarber("second", "Second One")
        const id = await insert("Chisomo Phiri")
        await insert("Second One")
        await insert("Chisomo Phiri", { slot: slots[1] })

        const res = await remove()

        expect(res.body.bookings).toEqual({
            moved: 2,
            toCall: [{ id, customerName: "Mary", customerPhone: "+265991234567", bookingDate: tomorrow(), timeSlot: SLOT }],
        })
        expect(await auditRows()).toEqual([
            {
                branch_id: "mulanje",
                actor: "owner",
                action: "barber_removed",
                description: `Chisomo Phiri removed. 2 upcoming bookings changed to Any Available. 1 customer to call: ${formatDay(tomorrow())} ${SLOT}.`,
            },
        ])
    })

    it("lists every customer, in date and time order, when the last barber leaves", async () => {
        const later = await insert("Chisomo Phiri", { date: addDays(tomorrow(), 1) })
        const second = await insert("Chisomo Phiri", { slot: slots[1] })
        const first = await insert("Chisomo Phiri")

        const res = await remove()

        expect(res.body.bookings.moved).toBe(3)
        expect(res.body.bookings.toCall.map((c: { id: number }) => c.id)).toEqual([first, second, later])
    })

    it("lists an Any Available customer who loses the barber they were counting on", async () => {
        await addBarber("second", "Second One")
        const any = await insert("Any Available")
        await insert("Second One")

        const res = await remove()

        expect(res.body.bookings.moved).toBe(0)
        expect(callIds(res)).toEqual([any])
    })

    it("lists Any Available customers already booked when the last barber leaves", async () => {
        const later = await insert("Any Available", { slot: slots[1] })
        const first = await insert("Any Available")
        await insert("Any Available", { slot: slots[2], status: "cancelled" })

        const res = await remove()

        expect(res.body.bookings.moved).toBe(0)
        expect(callIds(res)).toEqual([first, later])
        expect(await auditRows()).toHaveLength(1)
    })

    it("lists only as many as the slot is over by, latest booking first, never a staying barber's", async () => {
        await addBarber("second", "Second One")
        await addBarber("third", "Third One")
        const newest = await insert("Any Available")
        const oldest = await insert("Any Available")
        const staying = await insert("Second One")
        await bookedAt(oldest, "2026-01-01T08:00:00Z")
        await bookedAt(newest, "2026-01-02T08:00:00Z")
        await bookedAt(staying, "2026-01-03T08:00:00Z")

        const res = await remove()

        expect(callIds(res)).toEqual([newest])
    })

    it("lists nobody when an already inactive barber is deleted, even from an over-full slot", async () => {
        await insert("Any Available")
        await insert("Any Available")

        await addBarber("old", "Old One", "mulanje", false)
        expect((await remove("old")).body.bookings).toEqual({ moved: 0, toCall: [] })
        expect(await auditRows()).toEqual([])
    })

    it("counts a removal still in progress when a second barber is removed", async () => {
        await addBarber("second", "Second One")
        const held = await insert("Chisomo Phiri", { slot: slots[1] })
        const any = await insert("Any Available")
        const blocker = await pool.connect()
        try {
            await blocker.query("BEGIN")
            // Holds the first removal between deactivating its barber and committing.
            await blocker.query("SELECT 1 FROM bookings WHERE id = $1 FOR UPDATE", [held])
            const first = remove().then((res) => res)
            await pause()
            const second = remove("second").then((res) => res)
            await pause()
            await blocker.query("COMMIT")

            expect((await first).status).toBe(200)
            expect(callIds(await second)).toEqual([any, held])
        } finally {
            blocker.release()
        }
    })

    it("leaves bookings with a re-hired namesake when the old inactive row is deleted", async () => {
        await addBarber("old-chisomo", "Chisomo Phiri", "mulanje", false)
        await insert("Chisomo Phiri")

        const res = await remove("old-chisomo")

        expect(res.body.bookings).toEqual({ moved: 0, toCall: [] })
        expect(await barbersOfBookings()).toEqual(["Chisomo Phiri"])
        expect(await auditRows()).toEqual([])
    })

    it("refuses a manager of another branch and changes nothing", async () => {
        await insert("Chisomo Phiri")

        expect((await remove("chisomo", "mgr-kamuzu")).status).toBe(403)

        expect(await barbersOfBookings()).toEqual(["Chisomo Phiri"])
        expect((await pool.query("SELECT active FROM barbers WHERE id = 'chisomo'")).rows[0].active).toBe(true)
        expect(await auditRows()).toEqual([])
    })

    it("lets a cancelled booking be reconfirmed later as Any Available", async () => {
        await addBarber("second", "Second One")
        const id = await insert("Chisomo Phiri", { status: "cancelled" })

        expect((await remove()).body.bookings).toEqual({ moved: 0, toCall: [] })
        const res = await request(app).patch(`/api/bookings/${id}/status`).set(as("owner")).send({ status: "confirmed" })

        expect(res.status).toBe(200)
        expect(res.body.booking.barber).toBe("Any Available")
    })

    it("refuses a booking made while the barber is being removed", async () => {
        const removal = await pool.connect()
        try {
            await removal.query("BEGIN")
            await removal.query("UPDATE barbers SET active = false WHERE id = 'chisomo'")
            const pending = book().then((res) => res)
            await new Promise((resolve) => setTimeout(resolve, 300))
            await removal.query("COMMIT")

            expect((await pending).status).toBe(400)
            expect(await barbersOfBookings()).toEqual([])
        } finally {
            removal.release()
        }
    })

    it("does not count a barber being removed towards an Any Available booking", async () => {
        const removal = await pool.connect()
        try {
            await removal.query("BEGIN")
            await removal.query("UPDATE barbers SET active = false WHERE id = 'chisomo'")
            const pending = book({ barber: "Any Available" }).then((res) => res)
            await pause()
            await removal.query("COMMIT")

            expect((await pending).status).toBe(409)
            expect(await barbersOfBookings()).toEqual([])
        } finally {
            removal.release()
        }
    })
})

describe("moving a barber to another branch", () => {
    it("releases the bookings at the old branch and records the move there", async () => {
        await insert("Chisomo Phiri")

        const res = await patch({ branchId: "salima-town" })

        expect(res.status).toBe(200)
        expect(res.body.barber.branchId).toBe("salima-town")
        expect(res.body.bookings.moved).toBe(1)
        expect(res.body.bookings.toCall).toHaveLength(1)
        expect(await barbersOfBookings()).toEqual(["Any Available"])
        const [entry] = await auditRows()
        expect(entry).toMatchObject({ branch_id: "mulanje", actor: "owner", action: "barber_moved" })
        expect(entry.description).not.toContain("Mary")
        expect(entry.description).not.toContain("+265991234567")
    })

    it("releases the old name when renamed at the same time", async () => {
        await insert("Chisomo Phiri")

        const res = await patch({ name: "Chisomo Banda", branchId: "salima-town" })

        expect(res.body.barber.name).toBe("Chisomo Banda")
        expect(res.body.bookings.moved).toBe(1)
        expect(await barbersOfBookings()).toEqual(["Any Available"])
    })

    it("lists an Any Available customer at the old branch", async () => {
        const any = await insert("Any Available")

        const res = await patch({ branchId: "salima-town" })

        expect(res.body.bookings.moved).toBe(0)
        expect(callIds(res)).toEqual([any])
    })

    it("keeps a namesake's bookings when an inactive barber is renamed", async () => {
        await addBarber("old-chisomo", "Chisomo Phiri", "mulanje", false)
        await insert("Chisomo Phiri")

        const res = await request(app).patch("/api/staff/old-chisomo").set(as("owner")).send({ name: "Old Chisomo" })

        expect(res.status).toBe(200)
        expect(await barbersOfBookings()).toEqual(["Chisomo Phiri"])
    })

    it("keeps a rename without a move as it was", async () => {
        await insert("Chisomo Phiri")

        const res = await patch({ name: "Chisomo Banda", branchId: "mulanje" })

        expect(res.body.bookings).toEqual({ moved: 0, toCall: [] })
        expect(await barbersOfBookings()).toEqual(["Chisomo Banda"])
        expect(await auditRows()).toEqual([])
    })
})
