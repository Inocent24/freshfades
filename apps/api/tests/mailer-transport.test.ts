import { afterEach, describe, expect, it, vi } from "vitest"
import nodemailer from "nodemailer"

async function loadMailer(vars: Record<string, string>) {
    vi.resetModules()
    for (const [key, value] of Object.entries(vars)) vi.stubEnv(key, value)
    return import("../src/lib/mailer")
}

function spyTransport() {
    const sendMail = vi.fn().mockResolvedValue({ message: "ok" })
    const create = vi
        .spyOn(nodemailer, "createTransport")
        .mockReturnValue({ sendMail } as unknown as ReturnType<typeof nodemailer.createTransport>)
    return { create, sendMail }
}

afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
    vi.resetModules()
})

describe("mailer transport selection", () => {
    it("uses SMTP when host, user and pass are set (secure on 465)", async () => {
        const { create, sendMail } = spyTransport()
        const { sendMail: send } = await loadMailer({
            SMTP_HOST: "smtp.gmail.com",
            SMTP_PORT: "465",
            SMTP_USER: "me@gmail.com",
            SMTP_PASS: "app-password-xxxx",
            MAIL_FROM: "FreshFades <me@gmail.com>",
        })
        await send({ to: "a@b.test", subject: "Hi", html: "<p>x</p>" })
        expect(create).toHaveBeenCalledWith({
            host: "smtp.gmail.com",
            port: 465,
            secure: true,
            auth: { user: "me@gmail.com", pass: "app-password-xxxx" },
        })
        expect(sendMail).toHaveBeenCalledWith(expect.objectContaining({ from: "FreshFades <me@gmail.com>", to: "a@b.test" }))
    })

    it("honours SMTP_SECURE and defaults to not secure on other ports", async () => {
        const { create } = spyTransport()
        const { sendMail: send } = await loadMailer({
            SMTP_HOST: "smtp.example.test",
            SMTP_PORT: "587",
            SMTP_USER: "u",
            SMTP_PASS: "p",
        })
        await send({ to: "a@b.test", subject: "Hi", html: "<p>x</p>" })
        expect(create).toHaveBeenCalledWith(expect.objectContaining({ port: 587, secure: false }))
    })

    it("falls back to the console transport when SMTP is incomplete", async () => {
        const { create } = spyTransport()
        vi.spyOn(console, "log").mockImplementation(() => {})
        const { sendMail: send } = await loadMailer({ SMTP_HOST: "smtp.example.test", SMTP_USER: "", SMTP_PASS: "" })
        await send({ to: "a@b.test", subject: "Hi", html: "<p>x</p>" })
        expect(create).toHaveBeenCalledWith({ jsonTransport: true })
    })
})
