import dotenv from "dotenv"
import { z } from "zod"

dotenv.config()

const envSchema = z.object({
    DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
    JWT_SECRET: z.string().min(1, "JWT_SECRET is required"),
    PORT: z.coerce.number().default(4000),
    FORECAST_URL: z.string().default("http://127.0.0.1:5000"),
})

export const env = envSchema.parse(process.env)
