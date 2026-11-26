import dotenv from "dotenv"
import { z } from "zod"

dotenv.config()

const envSchema = z.object({
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    DATABASE_SSL_STRICT: z
        .string()
        .default("false")
        .transform((value) => value === "true"),
    JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters (weak HMAC secrets are brute-forceable)"),
    PORT: z.coerce.number().default(4000),
    // 5001 rather than 5000 — macOS AirPlay Receiver squats on 5000 and
    // answers 403 to everything, which used to masquerade as a forecast error.
    FORECAST_URL: z.string().default("http://127.0.0.1:5001"),
    // Shared secret sent as X-Forecast-Token; must equal the forecast service's FORECAST_TOKEN.
    FORECAST_TOKEN: z.string().optional(),
    // Run all migrations before listening (hosts without a shell, e.g. Render free).
    RUN_MIGRATIONS_ON_START: z
        .string()
        .default("false")
        .transform((value) => ["true", "1", "yes"].includes(value.toLowerCase())),
    MAILTRAP_HOST: z.string().optional(),
    MAILTRAP_PORT: z.coerce.number().optional(),
    MAILTRAP_USER: z.string().optional(),
    MAILTRAP_PASS: z.string().optional(),
    // Generic SMTP (e.g. Gmail: smtp.gmail.com / 465 / app password). Used in any NODE_ENV when host, user and pass are set.
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().int().positive().optional()),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    // "true"/"false"/"1"/"0"; when unset, defaults to true for port 465.
    SMTP_SECURE: z
        .string()
        .optional()
        .transform((value) => (value === undefined || value === "" ? undefined : ["true", "1", "yes"].includes(value.toLowerCase()))),
    RESEND_API_KEY: z.string().optional(),
    // Brevo transactional email API (HTTPS). Takes priority over every other transport; use where outbound SMTP is blocked (e.g. Render free).
    BREVO_API_KEY: z.string().optional(),
    MAIL_FROM: z.string().default("FreshFades <no-reply@freshfades.dev>"),
    WEB_URL: z.string().default("http://localhost:5173"),
    NODE_ENV: z.string().default("development"),
    // Number of reverse proxies in front of the API (0 = none), used for req.ip and rate limiting.
    TRUST_PROXY_HOPS: z.coerce.number().int().min(0).default(0),
    // First Monday (YYYY-MM-DD) of commission payout tracking; earlier pay weeks can't be marked paid.
    PAYOUT_TRACKING_START: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default("2026-11-09"),
})

// The placeholder shipped in .env.example; it must never sign production tokens.
const EXAMPLE_JWT_SECRET = "local-dev-only-change-me-before-deploying-anywhere-else"

/** Parses the environment; in production, refuses to start when launch-critical values are missing or point at localhost. */
export function parseEnv(raw: NodeJS.ProcessEnv) {
    const parsed = envSchema.parse(raw)
    if (parsed.NODE_ENV === "production") {
        const problems: string[] = []
        if (!parsed.RESEND_API_KEY && !parsed.BREVO_API_KEY && !(parsed.SMTP_HOST && parsed.SMTP_USER && parsed.SMTP_PASS)) {
            problems.push("Email must be configured: set RESEND_API_KEY, BREVO_API_KEY or SMTP_HOST/SMTP_USER/SMTP_PASS")
        }
        if (!raw.MAIL_FROM) problems.push("MAIL_FROM must be set explicitly (the default domain isn't verified)")
        if (!raw.WEB_URL) {
            problems.push("WEB_URL must be set explicitly")
        } else if (raw.WEB_URL.includes("localhost") || raw.WEB_URL.includes("127.0.0.1")) {
            problems.push("WEB_URL must not contain localhost or 127.0.0.1")
        }
        if (raw.TRUST_PROXY_HOPS === undefined || raw.TRUST_PROXY_HOPS === "") {
            problems.push("TRUST_PROXY_HOPS must be set explicitly (number of proxies in front of the API)")
        }
        if (parsed.JWT_SECRET === EXAMPLE_JWT_SECRET || parsed.JWT_SECRET.startsWith("local-dev")) {
            problems.push("JWT_SECRET must be a freshly generated secret, not the example or a local-dev value")
        }
        if (parsed.FORECAST_URL.startsWith("https://") && !parsed.FORECAST_TOKEN) {
            problems.push("FORECAST_TOKEN must be set when FORECAST_URL is a public https:// address")
        }
        if (problems.length > 0) {
            throw new Error(`Invalid production environment:\n- ${problems.join("\n- ")}`)
        }
    }
    return parsed
}

export const env = parseEnv(process.env)
