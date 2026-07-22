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
    MAILTRAP_HOST: z.string().optional(),
    MAILTRAP_PORT: z.coerce.number().optional(),
    MAILTRAP_USER: z.string().optional(),
    MAILTRAP_PASS: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
    MAIL_FROM: z.string().default("FreshFades <no-reply@freshfades.dev>"),
    WEB_URL: z.string().default("http://localhost:5173"),
    NODE_ENV: z.string().default("development"),
})

export const env = envSchema.parse(process.env)
