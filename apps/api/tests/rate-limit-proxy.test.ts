import { afterAll, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"

const server = app.listen(0)

afterAll(async () => {
    server.close()
    await pool.end()
})

// A different username per attempt keeps the per-account limiters out of the way of this per-IP check.
function badLogin(forwardedFor: string, username = "nobody") {
    return request(server)
        .post("/api/auth/login")
        .set("X-Forwarded-For", forwardedFor)
        .send({ username, password: "wrong-password" })
}

describe("auth rate limit behind a proxy", () => {
    it("limits each real client separately", async () => {
        // 30 failed attempts per IP are allowed; the 31st is refused.
        for (let i = 0; i < 30; i++) {
            expect((await badLogin("203.0.113.10", `nobody-${i}`)).status).toBe(401)
        }
        expect((await badLogin("203.0.113.10", "nobody-30")).status).toBe(429)

        const other = await badLogin("203.0.113.20", "nobody-other")
        expect(other.status).not.toBe(429)

        const first = await badLogin("203.0.113.10", "nobody-again")
        expect(first.status).toBe(429)
    })
})
