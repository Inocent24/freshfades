import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { errorHandler } from "../src/middleware/errorHandler"
import { resetDb, seedUsers, setupTestDb, tokenFor } from "./helpers"
import { escapeHtml, accountInviteEmailHtml } from "../src/lib/email-templates"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
})

afterAll(async () => {
    await pool.end()
})

describe("error handler", () => {
    it("answers malformed JSON with 400, not 500", async () => {
        const res = await request(app).post("/api/bookings").set("Content-Type", "application/json").send("{not json")
        expect(res.status).toBe(400)
        expect(res.body).toEqual({ error: "Bad request" })
    })

    it("answers an oversized body with 413", async () => {
        const res = await request(app).post("/api/bookings").send({ notes: "x".repeat(2 * 1024 * 1024) })
        expect(res.status).toBe(413)
        expect(res.body).toEqual({ error: "Request too large" })
    })
})

describe("bad input that Postgres rejects", () => {
    it("answers a NUL byte in a text field with 400, not 500", async () => {
        const res = await request(app)
            .post("/api/inventory")
            .set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
            .send({ name: "Bad\u0000Name", category: "Hair", stock: 1, price: 100 })
        expect(res.status).toBe(400)
        expect(res.body).toEqual({ error: "Bad request" })
    })

    it.each(["22021", "22P02", "22003"])("maps Postgres code %s to a plain 400 with no details", (code) => {
        vi.spyOn(console, "error").mockImplementation(() => {})
        const json = vi.fn()
        const res = { status: vi.fn().mockReturnValue({ json }) }
        const err = Object.assign(new Error('invalid input syntax for type integer: "secret detail"'), { code })
        errorHandler(err, {} as never, res as never, vi.fn())
        expect(res.status).toHaveBeenCalledWith(400)
        expect(json).toHaveBeenCalledWith({ error: "Bad request" })
    })

    it("still answers other database errors with a plain 500", () => {
        vi.spyOn(console, "error").mockImplementation(() => {})
        const json = vi.fn()
        const res = { status: vi.fn().mockReturnValue({ json }) }
        errorHandler(Object.assign(new Error("boom"), { code: "XX000" }), {} as never, res as never, vi.fn())
        expect(res.status).toHaveBeenCalledWith(500)
        expect(json).toHaveBeenCalledWith({ error: "Internal server error" })
    })
})

describe("email HTML escaping", () => {
    it("escapes markup in interpolated values", () => {
        expect(escapeHtml(`<a href="x">&'`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;")
        const html = accountInviteEmailHtml("<script>x</script>", "https://x.test/#/p&ss<")
        expect(html).not.toContain("<script>")
        expect(html).toContain("&lt;script&gt;x&lt;/script&gt;")
        expect(html).toContain("p&amp;ss&lt;")
    })
})
