import request from "supertest"
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedUsers, setupTestDb, tokenFor } from "./helpers"

beforeAll(async () => {
    await setupTestDb()
})

beforeEach(async () => {
    await resetDb()
    await seedUsers()
})

afterAll(async () => {
    await pool.end()
})

const me = (token: string) => request(app).get("/api/auth/me").set("Authorization", `Bearer ${token}`)

/** Ends one of this pool's own server connections from another of its connections. */
const terminate = (pid: number) => pool.query("SELECT pg_terminate_backend($1)", [pid])
const backendPid = async (db: Pick<typeof pool, "query">) => (await db.query("SELECT pg_backend_pid() AS pid")).rows[0].pid as number
const settle = () => new Promise((resolve) => setTimeout(resolve, 200))

describe("database hiccups", () => {
    it("answers 503, not 401, when the database fails during sign-in checks", async () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {})
        const query = vi.spyOn(pool, "query").mockRejectedValueOnce(new Error("connection lost") as never)
        const res = await me(tokenFor("owner"))
        query.mockRestore()
        log.mockRestore()
        expect(res.status).toBe(503)
        expect(res.body.error).toBe("We could not reach the database. Please try again in a moment.")
    })

    it("still answers 401 for a bad token", async () => {
        expect((await me("not-a-token")).status).toBe(401)
    })

    it("survives a dropped idle connection", async () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {})
        const idle = await pool.connect()
        const other = await pool.connect()
        const pid = await backendPid(idle)
        idle.release()
        await other.query("SELECT pg_terminate_backend($1)", [pid])
        other.release()
        await settle()
        expect((await pool.query("SELECT 1 AS ok")).rows[0].ok).toBe(1)
        expect(log).toHaveBeenCalled()
        log.mockRestore()
    })

    it("survives a dropped connection that is checked out between queries", async () => {
        const log = vi.spyOn(console, "error").mockImplementation(() => {})
        const busy = await pool.connect()
        await terminate(await backendPid(busy))
        await settle()
        busy.release(true)
        expect((await pool.query("SELECT 1 AS ok")).rows[0].ok).toBe(1)
        expect(log).toHaveBeenCalled()
        log.mockRestore()
    })
})
