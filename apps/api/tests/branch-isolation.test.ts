import { afterAll, beforeAll, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(async () => {
    await setupTestDb()
    await resetDb()
    await seedUsers()
    await seedBarbers()
})

afterAll(async () => {
    await pool.end()
})

// Every list/report endpoint that takes ?branchId=.
const ENDPOINTS = [
    "/api/payments",
    "/api/payments/summary",
    "/api/payments/commissions",
    "/api/payments/commissions/report",
    "/api/payments/revenue-breakdown",
    "/api/bookings",
    "/api/inventory",
    "/api/queue",
    "/api/restock",
    "/api/orders",
    "/api/audit",
    "/api/exports/summary",
    "/api/exports/revenue",
    "/api/exports/appointments",
    "/api/exports/inventory",
    "/api/exports/commissions",
]

const get = (path: string, user: string, branchId?: string) =>
    request(app)
        .get(path)
        .query(branchId ? { branchId } : {})
        .set("Authorization", `Bearer ${tokenFor(user)}`)

describe.each(ENDPOINTS)("branch isolation: GET %s", (path) => {
    it("manager naming another branch gets 403", async () => {
        expect((await get(path, "mgr-kamuzu", "mulanje")).status).toBe(403)
    })
    it("manager naming their own branch gets 200", async () => {
        expect((await get(path, "mgr-kamuzu", "salima-kamuzu")).status).toBe(200)
    })
    it("manager naming no branch gets 200", async () => {
        expect((await get(path, "mgr-kamuzu")).status).toBe(200)
    })
    it("owner can name any branch", async () => {
        expect((await get(path, "owner", "mulanje")).status).toBe(200)
    })
})
