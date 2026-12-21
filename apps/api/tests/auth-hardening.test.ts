import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import request from "supertest"
import bcrypt from "bcryptjs"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { passwordProblem } from "../src/lib/password-rules"
import { createFirstOwner } from "../src/modules/users/users.service"
import { createResetToken } from "../src/modules/auth/auth.service"
import { resetDb, seedUsers, setupTestDb, tokenFor } from "./helpers"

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

const forgot = (email: string, ip: string) =>
    request(server).post("/api/auth/forgot-password").set("X-Forwarded-For", ip).send({ email })
const tokenCount = async () => (await pool.query("SELECT count(*)::int AS n FROM password_reset_tokens")).rows[0].n as number

describe("forgot password", () => {
    beforeEach(async () => {
        await pool.query("UPDATE users SET email = 'mgr@example.test' WHERE id = 2")
    })

    it("does nothing within five minutes of the last token and gives the same answer", async () => {
        const first = await forgot("mgr@example.test", "198.51.100.1")
        expect(first.status).toBe(200)
        await vi.waitFor(async () => expect(await tokenCount()).toBe(1))

        const second = await forgot("mgr@example.test", "198.51.100.1")
        expect(second.status).toBe(200)
        expect(second.body).toEqual(first.body)
        await new Promise((resolve) => setTimeout(resolve, 200)) // let any background work finish
        expect(await tokenCount()).toBe(1)
        expect((await pool.query("SELECT used_at FROM password_reset_tokens")).rows[0].used_at).toBeNull()

        await pool.query("UPDATE password_reset_tokens SET created_at = now() - interval '10 minutes'")
        expect((await forgot("mgr@example.test", "198.51.100.1")).status).toBe(200)
        await vi.waitFor(async () => expect(await tokenCount()).toBe(2))
    })

    it("allows 5 requests per hour per IP, counting every one", async () => {
        for (let i = 0; i < 5; i++) {
            expect((await forgot(`nobody${i}@example.test`, "198.51.100.50")).status).toBe(200)
        }
        expect((await forgot("nobody6@example.test", "198.51.100.50")).status).toBe(429)
        expect((await forgot("nobody@example.test", "198.51.100.51")).status).toBe(200)
    })
})

describe("login throttling and timing", () => {
    const login = (username: string, password: string, ip: string) =>
        request(server).post("/api/auth/login").set("X-Forwarded-For", ip).send({ username, password })

    const GOOD = "a-fine-passphrase-9"
    // Limiter counts outlive resetDb, so each test uses its own account id.
    const addStaff = async (id: number, username: string) => {
        await pool.query(
            "INSERT INTO users (id, username, password_hash, role, branch_id, email) VALUES ($1, $2, $3, 'manager', 'mulanje', $4)",
            [id, username, await bcrypt.hash(GOOD, 10), `${username}@example.test`],
        )
    }

    it("a stranger's 10 misses do not block the real user from another address", async () => {
        await addStaff(20, "victim")
        for (let i = 0; i < 10; i++) {
            const name = i % 2 === 0 ? "Victim" : " victim "
            expect((await login(name, "wrong-password", "192.0.2.1")).status).toBe(401)
        }
        const blocked = await login("VICTIM", "wrong-password", "192.0.2.1")
        expect(blocked.status).toBe(429)
        expect(blocked.body.error).toMatch(/Too many login attempts/)
        expect((await login("victim", GOOD, "192.0.2.2")).status).toBe(200)
        // Another account from the blocked address is untouched.
        expect((await login("someone-else", "wrong-password", "192.0.2.1")).status).toBe(401)
    })

    it("counts username and email of one account together", async () => {
        await addStaff(21, "both")
        for (let i = 0; i < 10; i++) {
            const name = i % 2 === 0 ? "both" : "Both@Example.test"
            expect((await login(name, "wrong-password", "192.0.2.10")).status).toBe(401)
        }
        expect((await login("both", "wrong-password", "192.0.2.10")).status).toBe(429)
        expect((await login("both@example.test", "wrong-password", "192.0.2.10")).status).toBe(429)
    })

    it.each([
        ["a known", "capped", "198.18.0"],
        ["an unknown", "no-such-person", "198.18.1"],
    ])("caps %s account at 50 misses across all addresses", async (_label, name, net) => {
        await addStaff(22, "capped")
        for (let i = 0; i < 50; i++) {
            expect((await login(name, "wrong-password", `${net}.${Math.floor(i / 10) + 1}`)).status).toBe(401)
        }
        expect((await login(name, GOOD, `${net}.200`)).status).toBe(429)
    })

    it("compares against a dummy hash when the user does not exist", async () => {
        const compare = vi.spyOn(bcrypt, "compare")
        try {
            const res = await login("ghost-user", "whatever-pass", "192.0.2.200")
            expect(res.status).toBe(401)
            expect(res.body.error).toBe("Incorrect email/username or password")
            expect(compare).toHaveBeenCalledTimes(1)
            expect(compare.mock.calls[0][1]).toMatch(/^\$2[aby]\$10\$/)
        } finally {
            compare.mockRestore()
        }
    })
})

describe("logout", () => {
    it("invalidates the token that was used", async () => {
        const token = tokenFor("mgr-mulanje")
        const auth = { Authorization: `Bearer ${token}` }
        expect((await request(app).get("/api/auth/me").set(auth)).status).toBe(200)

        const out = await request(app).post("/api/auth/logout").set(auth)
        expect(out.status).toBe(200)
        expect(out.body).toEqual({ ok: true })

        expect((await request(app).get("/api/auth/me").set(auth)).status).toBe(401)
        expect((await request(app).post("/api/auth/logout")).status).toBe(401)
    })
})

describe("password rules", () => {
    it("allows at most 72 bytes, counting multi-byte characters in bytes", () => {
        expect(passwordProblem("a".repeat(72))).toBeNull()
        expect(passwordProblem("a".repeat(73))).toBe("Password is too long. Use 72 characters or fewer")
        expect(passwordProblem("\u00e9".repeat(36))).toBeNull()
        expect(passwordProblem("\u00e9".repeat(37))).toMatch(/too long/)
    })

    it("refuses a 73-byte password on a reset link and accepts 72", async () => {
        const token = await createResetToken(2)
        const send = (password: string) => request(app).post(`/api/auth/reset-password/${token}`).send({ password })
        expect((await send("a".repeat(73))).status).toBe(400)
        expect((await send("a".repeat(72))).status).toBe(200)
    })

    it("requires 8 characters and rejects common passwords in any case", () => {
        expect(passwordProblem("short")).toMatch(/at least 8/)
        for (const bad of ["password", "PASSWORD", "12345678", "Qwerty123", "FreshFades", "owner123", "MGR123456".slice(0, 6)]) {
            expect(passwordProblem(bad), bad).not.toBeNull()
        }
        expect(passwordProblem("correct-horse-1")).toBeNull()
    })

    it("applies to change-password and email reset", async () => {
        const hash = await bcrypt.hash("old-password-1", 10)
        await pool.query("UPDATE users SET password_hash = $1 WHERE id = 2", [hash])
        const change = await request(app)
            .patch("/api/auth/change-password")
            .set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
            .send({ currentPassword: "old-password-1", newPassword: "Freshfades" })
        expect(change.status).toBe(400)

        const token = await createResetToken(2)
        const reset = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "12345678" })
        expect(reset.status).toBe(400)
        // The rejected attempt did not burn the link.
        const good = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "a-fine-passphrase-9" })
        expect(good.status).toBe(200)
    })

    it("applies to the first owner", async () => {
        await expect(createFirstOwner({ username: "boss", password: "owner123" })).rejects.toThrow(/too common/)
        expect((await pool.query("SELECT 1 FROM users WHERE username = 'boss'")).rows).toHaveLength(0)
    })
})
