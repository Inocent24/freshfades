import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import bcrypt from "bcryptjs"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { createResetToken } from "../src/modules/auth/auth.service"
import { resetDb, seedUsers, setupTestDb, warmPool } from "./helpers"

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
