import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
})

afterAll(async () => {
    await pool.end()
})

const asOwner = { Authorization: `Bearer ${tokenFor("owner")}` }

describe("query validation", () => {
    it("rejects an impossible date on the payments list", async () => {
        const res = await request(app).get("/api/payments?from=2026-02-30").set(asOwner)
        expect(res.status).toBe(400)
    })

    it("rejects an impossible since date on the revenue breakdown", async () => {
        const res = await request(app).get("/api/payments/revenue-breakdown?since=2026-02-30").set(asOwner)
        expect(res.status).toBe(400)
    })

    it("rejects an impossible date on the revenue export", async () => {
        const res = await request(app).get("/api/exports/revenue?from=2026-02-30").set(asOwner)
        expect(res.status).toBe(400)
    })

    it("rejects an unknown order status", async () => {
        const res = await request(app).get("/api/orders?status=foo").set(asOwner)
        expect(res.status).toBe(400)
    })

    it("accepts a valid date on the payments list", async () => {
        const res = await request(app).get("/api/payments?from=2026-02-28").set(asOwner)
        expect(res.status).toBe(200)
    })

    it("accepts a valid order status", async () => {
        const res = await request(app).get("/api/orders?status=pending").set(asOwner)
        expect(res.status).toBe(200)
    })
})
