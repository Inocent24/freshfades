import { defineConfig } from "vitest/config"

export default defineConfig({
    test: {
        globalSetup: "tests/global-setup.ts",
        fileParallelism: false,
        env: {
            NODE_ENV: "test",
            TRUST_PROXY_HOPS: "1",
            DATABASE_URL: "postgresql://localhost:5432/freshfades_test",
            JWT_SECRET: "test-secret-test-secret-test-secret-123456",
            // Blank (not absent) so dotenv can't load real mail credentials from .env: tests must never send email.
            SMTP_HOST: "",
            SMTP_USER: "",
            SMTP_PASS: "",
            MAILTRAP_HOST: "",
            MAILTRAP_USER: "",
            MAILTRAP_PASS: "",
            RESEND_API_KEY: "",
            BREVO_API_KEY: "",
        },
    },
})
