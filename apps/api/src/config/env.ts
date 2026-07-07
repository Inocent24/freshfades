import dotenv from "dotenv"
import { z } from "zod"

dotenv.config()

const envSchema = z.object({
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
    PORT: z.coerce.number().default(4000),
    FORECAST_URL: z.string().default("http://127.0.0.1:5000"),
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
