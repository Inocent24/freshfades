import { afterAll, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { env } from "../src/config/env"
import { trustProxy } from "../src/lib/trust-proxy"

const server = app.listen(0)

afterAll(async () => {
    server.close()
    await pool.end()
})

// forgot-password counts every request (5 per client), so it shows which address a request counted as.
async function send(forwardedFor: string) {
    const res = await request(server)
        .post("/api/auth/forgot-password")
        .set("X-Forwarded-For", forwardedFor)
        .send({ email: "nobody@example.test" })
    return res.status
}

async function useUp(forwardedFor: string) {
    for (let i = 0; i < 5; i++) expect(await send(forwardedFor)).toBe(200)
}

const EDGE = "162.158.1.1"

describe("client address behind the live proxies", () => {
    it.each([
        ["client, edge, 10.x", "203.0.113.1", "203.0.113.2", `, ${EDGE}, 10.1.2.3`],
        ["client, edge, 10.x, 10.y", "203.0.113.3", "203.0.113.4", `, ${EDGE}, 10.1.2.3, 10.4.5.6`],
        ["client, 10.x", "203.0.113.5", "203.0.113.6", ", 10.1.2.3"],
        ["IPv6 edge and mapped IPv4", "203.0.113.7", "203.0.113.8", ", 2606:4700::1, ::ffff:10.1.2.3"],
    ])("counts each client separately: %s", async (_label, one, two, chain) => {
        await useUp(one + chain)
        expect(await send(one + chain)).toBe(429)
        expect(await send(two + chain)).toBe(200)
    })

    it.each([
        ["a public address", "198.51.100.200", "203.0.113.11"],
        ["a private address", "10.9.9.9", "203.0.113.12"],
        ["a Cloudflare address", "104.16.0.1", "203.0.113.13"],
        ["a non-address", "unknown", "203.0.113.14"],
    ])("ignores %s placed in front of the client's", async (_label, forged, client) => {
        await useUp(`${client}, ${EDGE}, 10.1.2.3`)
        expect(await send(`${forged}, ${client}, ${EDGE}, 10.1.2.3`)).toBe(429)
    })

    it.each([
        ["104.28.5.5", "198.51.100.201"],
        ["2a06:98c0:3600::5", "198.51.100.202"],
        ["100.64.1.1", "198.51.100.203"],
    ])("counts a visitor at %s as that address", async (visitor, forged) => {
        await useUp(`${visitor}, ${EDGE}, 10.1.2.3`)
        expect(await send(`${forged}, ${visitor}, ${EDGE}, 10.1.2.3`)).toBe(429)
    })

    it("ignores the header with 0 hops", async () => {
        app.set("trust proxy", trustProxy(0))
        try {
            await useUp("203.0.113.21")
            expect(await send("203.0.113.22")).toBe(429)
        } finally {
            app.set("trust proxy", trustProxy(env.TRUST_PROXY_HOPS))
        }
    })
})
