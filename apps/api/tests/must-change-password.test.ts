import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import bcrypt from "bcryptjs"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedBarbers, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
    await seedBarbers()
    await pool.query("UPDATE users SET must_change_password = true, password_hash = $1", [
        await bcrypt.hash("temp-password-1", 10),
    ])
})

afterAll(async () => {
    await pool.end()
})

const auth = (token: string) => ({ Authorization: `Bearer ${token}` })

describe("temporary passwords are enforced server-side", () => {
    const blocked: [string, string, string][] = [
        ["get", "/api/payments", "mgr-mulanje"],
        ["get", "/api/bookings", "mgr-mulanje"],
        ["get", "/api/inventory", "mgr-mulanje"],
        ["get", "/api/queue", "mgr-mulanje"],
        ["get", "/api/audit", "mgr-mulanje"],
        ["get", "/api/users", "owner"],
        ["get", "/api/exports/summary", "mgr-mulanje"],
        ["get", "/api/auth/me", "mgr-mulanje"],
        ["post", "/api/payments", "mgr-mulanje"],
    ]

    it.each(blocked)("%s %s is 403 while the password is temporary", async (method, path, user) => {
        const res = await (request(app) as unknown as Record<string, (p: string) => request.Test>)
            [method](path)
            .set(auth(tokenFor(user)))
            .send({})
        expect(res.status).toBe(403)
        expect(res.body.error).toBe("You must change your temporary password before continuing.")
    })

    it("change-password works, and the returned token then reaches protected routes", async () => {
        const res = await request(app)
            .patch("/api/auth/change-password")
            .set(auth(tokenFor("mgr-mulanje")))
            .send({ currentPassword: "temp-password-1", newPassword: "permanent-pass-2" })
        expect(res.status).toBe(200)
        const payments = await request(app).get("/api/payments").set(auth(res.body.token))
        expect(payments.status).toBe(200)
    })
})
