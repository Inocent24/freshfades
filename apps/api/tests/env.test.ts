import { describe, expect, it } from "vitest"
import { parseEnv } from "../src/config/env"

const base = {
    DATABASE_URL: "postgresql://localhost:5432/freshfades_test",
    JWT_SECRET: "test-secret-test-secret-test-secret-123456",
}

const validProduction = {
    ...base,
    NODE_ENV: "production",
    RESEND_API_KEY: "re_test_key",
    MAIL_FROM: "FreshFades <no-reply@freshfades.example>",
    WEB_URL: "https://freshfades.example",
    TRUST_PROXY_HOPS: "1",
}

describe("parseEnv", () => {
    it("accepts a fully configured production environment", () => {
        const parsed = parseEnv(validProduction)
        expect(parsed.TRUST_PROXY_HOPS).toBe(1)
    })

    it.each([
        ["RESEND_API_KEY", "RESEND_API_KEY"],
        ["MAIL_FROM", "MAIL_FROM"],
        ["WEB_URL", "WEB_URL"],
        ["TRUST_PROXY_HOPS", "TRUST_PROXY_HOPS"],
    ])("rejects production without %s", (key, name) => {
        const raw: NodeJS.ProcessEnv = { ...validProduction }
        delete raw[key]
        expect(() => parseEnv(raw)).toThrow(name)
    })

    it.each(["http://localhost:5173", "http://127.0.0.1:5173"])("rejects production WEB_URL %s", (url) => {
        expect(() => parseEnv({ ...validProduction, WEB_URL: url })).toThrow(/WEB_URL/)
    })

    it("lists every problem at once", () => {
        expect(() => parseEnv({ ...base, NODE_ENV: "production" })).toThrow(
            /RESEND_API_KEY[\s\S]*MAIL_FROM[\s\S]*WEB_URL[\s\S]*TRUST_PROXY_HOPS/,
        )
    })

    it("accepts development with none of them", () => {
        const parsed = parseEnv({ ...base, NODE_ENV: "development" })
        expect(parsed.TRUST_PROXY_HOPS).toBe(0)
    })

    it.each([
        "local-dev-only-change-me-before-deploying-anywhere-else",
        "local-dev-another-secret-that-is-long-enough-1234",
    ])("rejects a placeholder production JWT_SECRET %s", (secret) => {
        expect(() => parseEnv({ ...validProduction, JWT_SECRET: secret })).toThrow(/JWT_SECRET/)
    })
})
