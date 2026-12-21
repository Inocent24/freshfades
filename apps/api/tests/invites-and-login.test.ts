import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest"
import request from "supertest"
import bcrypt from "bcryptjs"
import nodemailer from "nodemailer"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { createResetToken } from "../src/modules/auth/auth.service"
import { resetDb, seedUsers, setupTestDb, tokenFor } from "./helpers"

const server = app.listen(0)

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
    // seedUsers inserts explicit ids, so move the sequence past them before the API creates users.
    await pool.query("SELECT setval(pg_get_serial_sequence('users', 'id'), 100)")
})

afterEach(() => {
    vi.restoreAllMocks()
})

afterAll(async () => {
    server.close()
    await pool.end()
})

interface Sent {
    to: string
    subject: string
    html: string
}

/** Replaces the mail transport so nothing is sent; `fail` makes every send throw. */
function captureMail(fail = false): Sent[] {
    const sent: Sent[] = []
    vi.spyOn(nodemailer, "createTransport").mockReturnValue({
        sendMail: async (message: Sent) => {
            if (fail) throw new Error("SMTP down")
            sent.push(message)
            return { message: "ok" }
        },
    } as unknown as ReturnType<typeof nodemailer.createTransport>)
    return sent
}

const owner = () => ({ Authorization: `Bearer ${tokenFor("owner")}` })
const invite = (body: object) => request(server).post("/api/users").set(owner()).send(body)
const tokenFromHtml = (html: string) => /reset-password\/([0-9a-f]{64})/.exec(html)![1]
const login = (username: string, password: string, ip = "203.0.113.9") =>
    request(server).post("/api/auth/login").set("X-Forwarded-For", ip).send({ username, password })

describe("login by email or username", () => {
    beforeEach(async () => {
        const hash = await bcrypt.hash("a-fine-passphrase-9", 10)
        await pool.query("UPDATE users SET email = 'Mgr@Example.test', password_hash = $1 WHERE id = 2", [hash])
    })

    it("accepts the email in any case and the username", async () => {
        const byEmail = await login("  MGR@example.TEST ", "a-fine-passphrase-9")
        expect(byEmail.status).toBe(200)
        expect(byEmail.body.user.username).toBe("mgr-mulanje")
        expect((await login("mgr-mulanje", "a-fine-passphrase-9")).status).toBe(200)
    })

    it("rejects a wrong password with the same message for email and username", async () => {
        const byEmail = await login("mgr@example.test", "wrong-password-1")
        const byName = await login("mgr-mulanje", "wrong-password-1")
        expect(byEmail.status).toBe(401)
        expect(byEmail.body.error).toBe("Incorrect email/username or password")
        expect(byName.body.error).toBe(byEmail.body.error)
        expect((await login("nobody@example.test", "whatever-pass-1")).body.error).toBe(byEmail.body.error)
    })

    it("rejects an inactive user signing in by email", async () => {
        await pool.query("UPDATE users SET is_active = false WHERE id = 2")
        const res = await login("mgr@example.test", "a-fine-passphrase-9")
        expect(res.status).toBe(401)
        expect(res.body.error).toBe("Incorrect email/username or password")
    })
})

describe("inviting users", () => {
    it("requires an email", async () => {
        const res = await invite({ username: "lecturer", role: "manager", branchId: "mulanje" })
        expect(res.status).toBe(400)
        expect(res.body.error).toMatch(/email/)
    })

    it("emails an invite link, stores a 48h invite token, and returns no password or link", async () => {
        const sent = captureMail()
        const res = await invite({ username: "Lecturer", email: "lect@example.test", role: "manager", branchId: "mulanje" })
        expect(res.status).toBe(201)
        expect(res.body).toEqual({ user: expect.objectContaining({ username: "lecturer", role: "manager" }), emailSent: true })
        expect(JSON.stringify(res.body)).not.toMatch(/tempPassword|inviteUrl/)

        expect(sent).toHaveLength(1)
        expect(sent[0].to).toBe("lect@example.test")
        expect(sent[0].subject).toBe("Set up your FreshFades account")
        expect(sent[0].html).toContain("lecturer")

        const { rows } = await pool.query(
            "SELECT purpose, expires_at - now() AS left FROM password_reset_tokens WHERE user_id = $1",
            [res.body.user.id],
        )
        expect(rows).toHaveLength(1)
        expect(rows[0].purpose).toBe("invite")
        const hoursLeft = rows[0].left.days * 24 + rows[0].left.hours
        expect(hoursLeft).toBeGreaterThanOrEqual(47)
        expect(hoursLeft).toBeLessThanOrEqual(48)

        const row = (await pool.query("SELECT must_change_password FROM users WHERE id = $1", [res.body.user.id])).rows[0]
        expect(row.must_change_password).toBe(false)
    })

    it("returns the link only when the email could not be sent", async () => {
        captureMail(true)
        vi.spyOn(console, "error").mockImplementation(() => {})
        const res = await invite({ username: "lecturer", email: "lect@example.test", role: "manager", branchId: "mulanje" })
        expect(res.status).toBe(201)
        expect(res.body.emailSent).toBe(false)
        expect(res.body.inviteUrl).toMatch(/#\/reset-password\/[0-9a-f]{64}$/)
        expect(res.body.tempPassword).toBeUndefined()
    })

    it("lets the owner invite another owner (no branch) and requires a branch for managers", async () => {
        captureMail()
        const boss = await invite({ username: "boss2", email: "boss2@example.test", role: "owner" })
        expect(boss.status).toBe(201)
        expect(boss.body.user).toEqual(expect.objectContaining({ role: "owner", branchId: null }))

        const withBranch = await invite({ username: "boss3", email: "boss3@example.test", role: "owner", branchId: "mulanje" })
        expect(withBranch.status).toBe(400)

        const noBranch = await invite({ username: "mgr-x", email: "x@example.test", role: "manager" })
        expect(noBranch.status).toBe(400)
        const badBranch = await invite({ username: "mgr-y", email: "y@example.test", role: "manager", branchId: "nowhere" })
        expect(badBranch.status).toBe(400)
    })

    it("lets the invited person set a password, then sign in with email or username", async () => {
        const sent = captureMail()
        await invite({ username: "lecturer", email: "lect@example.test", role: "manager", branchId: "mulanje" })
        const token = tokenFromHtml(sent[0].html)

        // Nobody can sign in before the link is used.
        expect((await login("lecturer", "anything-at-all-1")).status).toBe(401)

        const check = await request(server).get(`/api/auth/reset-password/${token}`)
        expect(check.body).toEqual({ valid: true, purpose: "invite" })

        const set = await request(server).post(`/api/auth/reset-password/${token}`).send({ password: "my-chosen-pass-77" })
        expect(set.status).toBe(200)
        expect(sent).toHaveLength(2)
        expect(sent[1].subject).toBe("Your FreshFades password was set")
        expect(sent[1].html).not.toContain("my-chosen-pass-77")

        expect((await login("lecturer", "my-chosen-pass-77")).status).toBe(200)
        expect((await login("lect@example.test", "my-chosen-pass-77")).status).toBe(200)
        // The link is single use.
        expect((await request(server).post(`/api/auth/reset-password/${token}`).send({ password: "another-pass-88" })).status).toBe(400)
    })

    it("a failing confirmation email does not undo the password change", async () => {
        const token = await createResetToken(2, { purpose: "invite" })
        await pool.query("UPDATE users SET email = 'mgr@example.test' WHERE id = 2")
        captureMail(true)
        vi.spyOn(console, "error").mockImplementation(() => {})
        const res = await request(server).post(`/api/auth/reset-password/${token}`).send({ password: "my-chosen-pass-77" })
        expect(res.status).toBe(200)
    })
})

describe("token replacement", () => {
    it("only the newest link works", async () => {
        const first = await createResetToken(2, { purpose: "invite" })
        const second = await createResetToken(2)
        expect((await request(server).get(`/api/auth/reset-password/${first}`)).status).toBe(400)
        const ok = await request(server).get(`/api/auth/reset-password/${second}`)
        expect(ok.body).toEqual({ valid: true, purpose: "reset" })
    })
})

describe("owner reset", () => {
    beforeEach(async () => {
        await pool.query("UPDATE users SET email = 'mgr@example.test' WHERE id = 2")
    })

    it("emails a reset link and never returns or sends a password", async () => {
        const sent = captureMail()
        const hash = (await pool.query("SELECT password_hash FROM users WHERE id = 2")).rows[0].password_hash
        const res = await request(server).patch("/api/users/2/reset-password").set(owner())
        expect(res.status).toBe(200)
        expect(res.body).toEqual({ user: expect.objectContaining({ id: 2 }), emailSent: true })
        expect(sent[0].subject).toBe("Reset your FreshFades password")
        // The old password is gone at once (replaced by a hash of random bytes), not left working until the link is used.
        expect((await pool.query("SELECT password_hash FROM users WHERE id = 2")).rows[0].password_hash).not.toBe(hash)
        const purpose = (await pool.query("SELECT purpose FROM password_reset_tokens WHERE user_id = 2")).rows[0].purpose
        expect(purpose).toBe("reset")
    })

    it("makes the old password stop working at once, before the link is used", async () => {
        captureMail()
        await pool.query("UPDATE users SET password_hash = $1 WHERE id = 2", [await bcrypt.hash("a-fine-passphrase-9", 10)])
        expect((await login("mgr-mulanje", "a-fine-passphrase-9")).status).toBe(200)
        const version = (await pool.query("SELECT token_version FROM users WHERE id = 2")).rows[0].token_version

        expect((await request(server).patch("/api/users/2/reset-password").set(owner())).status).toBe(200)

        expect((await login("mgr-mulanje", "a-fine-passphrase-9")).status).toBe(401)
        const after = (await pool.query("SELECT token_version FROM users WHERE id = 2")).rows[0].token_version
        expect(after).toBe(version + 1)
    })

    it("answers 404 for an unknown user and 400 for one without an email, changing nothing", async () => {
        captureMail()
        expect((await request(server).patch("/api/users/9999/reset-password").set(owner())).status).toBe(404)

        await pool.query("UPDATE users SET email = NULL WHERE id = 2")
        const before = (await pool.query("SELECT password_hash, token_version FROM users WHERE id = 2")).rows[0]
        const res = await request(server).patch("/api/users/2/reset-password").set(owner())
        expect(res.status).toBe(400)
        expect((await pool.query("SELECT password_hash, token_version FROM users WHERE id = 2")).rows[0]).toEqual(before)
        expect((await pool.query("SELECT count(*)::int AS n FROM password_reset_tokens WHERE user_id = 2")).rows[0].n).toBe(0)
    })

    it("returns the link when the email fails", async () => {
        captureMail(true)
        vi.spyOn(console, "error").mockImplementation(() => {})
        const res = await request(server).patch("/api/users/2/reset-password").set(owner())
        expect(res.body.emailSent).toBe(false)
        expect(res.body.resetUrl).toMatch(/#\/reset-password\/[0-9a-f]{64}$/)
        expect(JSON.stringify(res.body)).not.toMatch(/tempPassword/)
    })
})

describe("old links and sessions", () => {
    const patch = (body: object) => request(server).patch("/api/users/2").set(owner()).send(body)
    const linkStatus = async (token: string) => (await request(server).get(`/api/auth/reset-password/${token}`)).status
    const me = async (token: string) =>
        (await request(server).get("/api/auth/me").set("Authorization", `Bearer ${token}`)).status

    beforeEach(async () => {
        await pool.query("UPDATE users SET email = 'mgr@example.test' WHERE id = 2")
    })

    it("an older reset link dies when the password is changed", async () => {
        await pool.query("UPDATE users SET password_hash = $1 WHERE id = 2", [await bcrypt.hash("old-password-1", 10)])
        const link = await createResetToken(2)
        const res = await request(server)
            .patch("/api/auth/change-password")
            .set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
            .send({ currentPassword: "old-password-1", newPassword: "new-password-2" })
        expect(res.status).toBe(200)
        expect(await linkStatus(link)).toBe(400)
    })

    it("an invite link survives an unchanged email and dies when the email is corrected", async () => {
        const link = await createResetToken(2, { purpose: "invite" })
        expect((await patch({ email: "MGR@example.test", branchId: "mulanje" })).status).toBe(200)
        expect(await linkStatus(link)).toBe(200)

        expect((await patch({ email: "right@example.test" })).status).toBe(200)
        expect(await linkStatus(link)).toBe(400)
    })

    it("old sessions and links stay dead after deactivate and reactivate", async () => {
        const session = tokenFor("mgr-mulanje")
        const link = await createResetToken(2)
        expect((await patch({ isActive: false })).status).toBe(200)
        expect((await patch({ isActive: true })).status).toBe(200)
        expect(await me(session)).toBe(401)
        expect(await linkStatus(link)).toBe(400)
    })

    it("editing the branch of an active user keeps the session and link", async () => {
        const session = tokenFor("mgr-mulanje")
        const link = await createResetToken(2)
        expect((await patch({ branchId: "salima-town", isActive: true, email: "mgr@example.test" })).status).toBe(200)
        expect(await me(session)).toBe(200)
        expect(await linkStatus(link)).toBe(200)
    })
})

describe("forgot password email", () => {
    it("answers before a slow mailer finishes", async () => {
        await pool.query("UPDATE users SET email = 'mgr@example.test' WHERE id = 2")
        let release!: () => void
        const gate = new Promise<void>((resolve) => (release = resolve))
        let finished = false
        const sendMail = vi.fn(async () => {
            await gate
            finished = true
            return { message: "ok" }
        })
        vi.spyOn(nodemailer, "createTransport").mockReturnValue({ sendMail } as unknown as ReturnType<
            typeof nodemailer.createTransport
        >)

        const res = await request(server).post("/api/auth/forgot-password").send({ email: "mgr@example.test" })
        expect(res.status).toBe(200)
        expect(finished).toBe(false)
        await vi.waitFor(() => expect(sendMail).toHaveBeenCalledTimes(1))
        release()
        await vi.waitFor(() => expect(finished).toBe(true))
    })
})
