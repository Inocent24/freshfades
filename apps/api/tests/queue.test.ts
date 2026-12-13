import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await pool.query("TRUNCATE walkin_queue RESTART IDENTITY")
    await seedUsers()
    await seedBarbers()
})

afterAll(async () => {
    await pool.end()
})

const add = (body: Record<string, unknown>, user = "mgr-mulanje") =>
    request(app)
        .post("/api/queue")
        .set("Authorization", `Bearer ${tokenFor(user)}`)
        .send({ service: "Haircut", ...body })

const stored = async () => (await pool.query("SELECT branch_id, barber, barber_id FROM walkin_queue ORDER BY id")).rows

describe("walk-in queue barbers", () => {
    it("requires a barberId", async () => {
        expect((await add({})).status).toBe(400)
        expect((await add({ barber: "Chisomo Phiri" })).status).toBe(400)
    })

    it("rejects an unknown barber", async () => {
        const res = await add({ barberId: "ghost" })
        expect(res.status).toBe(400)
        expect(res.body.error).toBe("Unknown barber")
        expect(await stored()).toEqual([])
    })

    it("rejects an inactive barber", async () => {
        expect((await add({ barberId: "retired" }, "mgr-kamuzu")).status).toBe(400)
        expect(await stored()).toEqual([])
    })

    it("rejects a barber from another branch and stores nothing", async () => {
        const res = await add({ barberId: "kondwani" })
        expect(res.status).toBe(403)
        expect(res.body.error).toBe("This barber belongs to another branch")
        expect(await stored()).toEqual([])
    })

    it("stores the barber id and current name for the manager's own barber", async () => {
        const res = await add({ barberId: "chisomo", customer: "Tadala" })
        expect(res.status).toBe(201)
        expect(res.body.entry).toMatchObject({ barberId: "chisomo", barber: "Chisomo Phiri", customer: "Tadala", branchId: "mulanje" })
        expect(await stored()).toEqual([{ branch_id: "mulanje", barber: "Chisomo Phiri", barber_id: "chisomo" }])
    })

    it("lets an owner pick a branch and that branch's barber", async () => {
        const res = await add({ barberId: "kondwani", branchId: "salima-kamuzu" }, "owner")
        expect(res.status).toBe(201)
        expect(res.body.entry).toMatchObject({ barberId: "kondwani", barber: "Kondwani Mwale", branchId: "salima-kamuzu" })
        expect((await add({ barberId: "chisomo", branchId: "salima-kamuzu" }, "owner")).status).toBe(403)
        expect(await stored()).toHaveLength(1)
    })

    it("still lists old rows that only have a text barber name", async () => {
        await pool.query("INSERT INTO walkin_queue (branch_id, service, barber) VALUES ('mulanje', 'Haircut', 'Old Barber')")
        const res = await request(app).get("/api/queue").set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
        expect(res.status).toBe(200)
        expect(res.body.entries).toHaveLength(1)
        expect(res.body.entries[0]).toMatchObject({ barber: "Old Barber", barberId: null })
    })
})
