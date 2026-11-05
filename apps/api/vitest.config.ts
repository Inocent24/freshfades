import { defineConfig } from "vitest/config"

export default defineConfig({
    test: {
        globalSetup: "tests/global-setup.ts",
        fileParallelism: false,
        env: {
            NODE_ENV: "test",
            DATABASE_URL: "postgresql://localhost:5432/freshfades_test",
            JWT_SECRET: "test-secret-test-secret-test-secret-123456",
        },
    },
})
