import { afterEach, describe, expect, it, vi } from "vitest"
import nodemailer from "nodemailer"
import { parseMailFrom } from "../src/lib/mailer"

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

describe("parseMailFrom", () => {
    it.each([
        ["FreshFades <no-reply@freshfades.dev>", { name: "FreshFades", email: "no-reply@freshfades.dev" }],
        ['"Fresh Fades Ltd" <hi@x.test>', { name: "Fresh Fades Ltd", email: "hi@x.test" }],
        ["bare@x.test", { name: "FreshFades", email: "bare@x.test" }],
        ["<only@x.test>", { name: "FreshFades", email: "only@x.test" }],
    ])("parses %s", (input, expected) => {
        expect(parseMailFrom(input)).toEqual(expected)
    })
})

describe("Brevo transport", () => {
    it("posts to the Brevo API and skips SMTP", async () => {
        const { create } = spyTransport()
        const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 201, text: async () => "" })
        vi.stubGlobal("fetch", fetchMock)
        const { sendMail: send } = await loadMailer({
            BREVO_API_KEY: "xkeysib-secret",
            MAIL_FROM: "FreshFades <me@x.test>",
            SMTP_HOST: "smtp.gmail.com",
            SMTP_USER: "u",
            SMTP_PASS: "p",
        })
        await send({ to: "a@b.test", subject: "Hi", html: "<p>x</p>", text: "x" })
        expect(create).not.toHaveBeenCalled()
        expect(fetchMock).toHaveBeenCalledTimes(1)
        const [url, init] = fetchMock.mock.calls[0]
        expect(url).toBe("https://api.brevo.com/v3/smtp/email")
        expect(init.method).toBe("POST")
        expect(init.headers).toEqual({
            "api-key": "xkeysib-secret",
            "content-type": "application/json",
            accept: "application/json",
        })
        expect(JSON.parse(init.body)).toEqual({
            sender: { name: "FreshFades", email: "me@x.test" },
            to: [{ email: "a@b.test" }],
            subject: "Hi",
            htmlContent: "<p>x</p>",
            textContent: "x",
        })
        vi.unstubAllGlobals()
    })

    it("throws with status and body on a 4xx, without leaking the key", async () => {
        const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 401, text: async () => "unauthorized sender" })
        vi.stubGlobal("fetch", fetchMock)
        const { sendMail: send } = await loadMailer({ BREVO_API_KEY: "xkeysib-secret" })
        const error = await send({ to: "a@b.test", subject: "Hi", html: "<p>x</p>" }).catch((e: Error) => e)
        expect(error).toBeInstanceOf(Error)
        expect((error as Error).message).toContain("401")
        expect((error as Error).message).toContain("unauthorized sender")
        expect((error as Error).message).not.toContain("xkeysib-secret")
        vi.unstubAllGlobals()
    })
})
