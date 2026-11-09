import { afterAll, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"

const server = app.listen(0)

afterAll(async () => {
    server.close()
    await pool.end()
})

function badLogin(forwardedFor: string) {
    return request(server)
        .post("/api/auth/login")
        .set("X-Forwarded-For", forwardedFor)
        .send({ username: "nobody", password: "wrong-password" })
}

describe("auth rate limit behind a proxy", () => {
    it("limits each real client separately", async () => {
        let status = 0
        for (let i = 0; i < 12 && status !== 429; i++) {
            status = (await badLogin("203.0.113.10")).status
        }
        expect(status).toBe(429)

        const other = await badLogin("203.0.113.20")
        expect(other.status).not.toBe(429)

        const first = await badLogin("203.0.113.10")
        expect(first.status).toBe(429)
    })
})
