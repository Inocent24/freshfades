import { afterAll, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { escapeHtml, accountInviteEmailHtml } from "../src/lib/email-templates"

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

describe("email HTML escaping", () => {
    it("escapes markup in interpolated values", () => {
        expect(escapeHtml(`<a href="x">&'`)).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&#39;")
        const html = accountInviteEmailHtml("<script>x</script>", "https://x.test/#/p&ss<")
        expect(html).not.toContain("<script>")
        expect(html).toContain("&lt;script&gt;x&lt;/script&gt;")
        expect(html).toContain("p&amp;ss&lt;")
    })
})
