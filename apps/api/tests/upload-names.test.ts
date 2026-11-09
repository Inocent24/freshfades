import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import fs from "fs/promises"
import path from "path"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedUsers, setupTestDb, tokenFor } from "./helpers"

const server = app.listen(0)
const UPLOAD_DIR = path.join(__dirname, "../uploads/gallery")

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
})

afterAll(async () => {
    server.close()
    await pool.end()
})

describe("upload file names", () => {
    it("uses the verified image type for the extension, not the original name", async () => {
        const res = await request(server)
            .post("/api/gallery/upload")
            .set("Authorization", `Bearer ${tokenFor("owner")}`)
            .field("category", "fades")
            .attach("image", Buffer.from("not really a png"), { filename: "evil.html", contentType: "image/png" })

        const url: string = res.body.photo?.url ?? ""
        const stored = path.join(UPLOAD_DIR, path.basename(url))
        try {
            expect(res.status).toBe(201)
            expect(url.endsWith(".png")).toBe(true)
            expect(url).not.toContain(".html")
        } finally {
            if (url) await fs.rm(stored, { force: true })
            await pool.query("DELETE FROM gallery_photos WHERE url = $1", [url])
        }
    })
})
