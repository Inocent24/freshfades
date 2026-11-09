import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import request from "supertest"
import fs from "fs"
import path from "path"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { BRANCH_IDS } from "../src/constants/directory"
import { resetDb, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
    vi.spyOn(console, "error").mockImplementation(() => {})
})

afterEach(() => {
    vi.restoreAllMocks()
})

afterAll(async () => {
    await pool.end()
})

const getForecast = (path = "/api/forecast/mulanje") =>
    request(app).get(path).set("Authorization", `Bearer ${tokenFor("owner")}`)

function mockFetch(impl: () => Promise<Response>) {
    // Only the call to the forecast service is faked; supertest talks to the app in-process.
    return vi.spyOn(globalThis, "fetch").mockImplementation(impl)
}

describe("forecast proxy errors", () => {
    it("answers 504 when the forecast service times out", async () => {
        mockFetch(() => Promise.reject(new DOMException("The operation timed out.", "TimeoutError")))
        const res = await getForecast()
        expect(res.status).toBe(504)
        expect(res.body.error).toBe("Forecast timed out")
    })

    it("answers 503 when the forecast service is unreachable", async () => {
        mockFetch(() => Promise.reject(new TypeError("fetch failed")))
        const res = await getForecast()
        expect(res.status).toBe(503)
        expect(res.body.error).toBe("Forecast service is not running")
    })

    it("does not forward the service's own error text", async () => {
        mockFetch(async () => new Response(JSON.stringify({ error: "password authentication failed for 10.0.0.5" }), { status: 500 }))
        const res = await getForecast()
        expect(res.status).toBe(502)
        expect(res.body.error).toBe("Forecast service error")
        expect(JSON.stringify(res.body)).not.toContain("10.0.0.5")
    })

    it("passes a good forecast through", async () => {
        mockFetch(async () => new Response(JSON.stringify({ branchId: "mulanje", model: "naive", forecast: [] }), { status: 200 }))
        const res = await getForecast()
        expect(res.status).toBe(200)
        expect(res.body.model).toBe("naive")
    })

    it("treats inherited object keys as unknown branches", async () => {
        expect((await getForecast("/api/forecast/constructor")).status).toBe(404)
        expect((await getForecast("/api/forecast/__proto__")).status).toBe(404)
    })
})

describe("forecast service branch list", () => {
    it("matches the API's branch ids", () => {
        const source = fs.readFileSync(path.join(__dirname, "../../forecast/app/main.py"), "utf8")
        const match = source.match(/^BRANCHES\s*=\s*\{([^}]*)\}/m)
        expect(match, "BRANCHES set not found in apps/forecast/app/main.py").not.toBeNull()
        const ids = [...match![1].matchAll(/"([^"]+)"/g)].map((m) => m[1])
        expect([...ids].sort()).toEqual([...BRANCH_IDS].sort())
    })
})
