import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import bcrypt from "bcryptjs"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { createResetToken } from "../src/modules/auth/auth.service"
import { resetDb, seedUsers, setupTestDb, tokenFor, warmPool } from "./helpers"

// One shared listening server, so concurrent requests really overlap.
const server = app.listen(0)

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
})

afterAll(async () => {
    server.close()
    await pool.end()
})

describe("password reset", () => {
    it("a reset token works once even when two requests race", async () => {
        const token = await createResetToken(2)
        await warmPool()
        const [a, b] = await Promise.all([
            request(server).post(`/api/auth/reset-password/${token}`).send({ password: "first-password-1" }),
            request(server).post(`/api/auth/reset-password/${token}`).send({ password: "second-password-2" }),
        ])
        expect([a.status, b.status].sort()).toEqual([200, 400])

        const winner = a.status === 200 ? "first-password-1" : "second-password-2"
        const loser = a.status === 200 ? "second-password-2" : "first-password-1"
        const { rows } = await pool.query("SELECT password_hash FROM users WHERE id = 2")
        expect(await bcrypt.compare(winner, rows[0].password_hash)).toBe(true)
        expect(await bcrypt.compare(loser, rows[0].password_hash)).toBe(false)
    })
})

describe("token invalidation on password change", () => {
    const staleToken = () => tokenFor("mgr-mulanje")
    const me = (token: string) => request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)

    it("change-password rejects the old token and returns a working new one", async () => {
        const hash = await bcrypt.hash("old-password-1", 10)
        await pool.query("UPDATE users SET password_hash = $1 WHERE id = 2", [hash])
        const old = staleToken()
        expect((await me(old)).status).toBe(200)

        const res = await request(app)
            .patch("/api/auth/change-password")
            .set("Authorization", `Bearer ${old}`)
            .send({ currentPassword: "old-password-1", newPassword: "new-password-2" })
        expect(res.status).toBe(200)
        expect(typeof res.body.token).toBe("string")

        const stale = await me(old)
        expect(stale.status).toBe(401)
        expect(stale.body.error).toBe("Session expired — please sign in again")
        expect((await me(res.body.token)).status).toBe(200)
    })

    it("an email reset invalidates earlier tokens", async () => {
        const old = staleToken()
        const token = await createResetToken(2)
        const res = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "brand-new-pass-1" })
        expect(res.status).toBe(200)
        expect((await me(old)).status).toBe(401)
    })

    it("an owner reset invalidates the manager's earlier tokens", async () => {
        await pool.query("UPDATE users SET email = 'mgr@example.test' WHERE id = 2")
        const old = staleToken()
        const res = await request(app)
            .patch("/api/users/2/reset-password")
            .set("Authorization", `Bearer ${tokenFor("owner")}`)
        expect(res.status).toBe(200)
        expect((await me(old)).status).toBe(401)
    })
})
