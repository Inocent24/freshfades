import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await pool.query("TRUNCATE staff_clock_events RESTART IDENTITY")
    await seedUsers()
    await seedBarbers()
})

afterAll(async () => {
    await pool.end()
})

const clock = (barberId: string, user = "mgr-mulanje", action = "in") =>
    request(app)
        .post("/api/staff/clock")
        .set("Authorization", `Bearer ${tokenFor(user)}`)
        .send({ barberId, action })

const events = async () => (await pool.query("SELECT barber_id, branch_id, action FROM staff_clock_events")).rows

describe("clock-ins are checked against the barbers table", () => {
    it("rejects a barber that does not exist", async () => {
        const res = await clock("ghost")
        expect(res.status).toBe(400)
        expect(res.body.error).toBe("Unknown barber")
        expect(await events()).toEqual([])
    })

    it("rejects the Any Available placeholder", async () => {
        expect((await clock("any")).status).toBe(400)
    })

    it("rejects a barber at another branch and stores nothing", async () => {
        const res = await clock("kondwani")
        expect(res.status).toBe(403)
        expect(res.body.error).toBe("This barber belongs to another branch")
        expect(await events()).toEqual([])
    })

    it("rejects an inactive barber at the branch", async () => {
        const res = await clock("retired", "mgr-kamuzu")
        expect(res.status).toBe(400)
        expect(await events()).toEqual([])
    })

    it("accepts an active barber at the branch", async () => {
        const res = await clock("chisomo")
        expect(res.status).toBe(201)
        expect(await events()).toEqual([{ barber_id: "chisomo", branch_id: "mulanje", action: "in" }])
    })

    it("accepts a newly added barber that is not in the static list", async () => {
        await pool.query("INSERT INTO barbers (id, branch_id, name) VALUES ('new-barber', 'mulanje', 'New Barber')")
        expect((await clock("new-barber")).status).toBe(201)
        expect((await clock("new-barber", "mgr-mulanje", "out")).status).toBe(201)
    })
})
