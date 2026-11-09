import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import fs from "fs/promises"
import path from "path"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedUsers, setupTestDb, tokenFor } from "./helpers"

const server = app.listen(0)
const PNG_BYTES = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(16)])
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
            .attach("image", PNG_BYTES, { filename: "evil.html", contentType: "image/png" })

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

    it("rejects a text file declared as image/png and leaves nothing on disk", async () => {
        const before = await fs.readdir(UPLOAD_DIR)
        const res = await request(server)
            .post("/api/gallery/upload")
            .set("Authorization", `Bearer ${tokenFor("owner")}`)
            .field("category", "fades")
            .attach("image", Buffer.from("<html>not an image</html>"), { filename: "photo.png", contentType: "image/png" })

        expect(res.status).toBe(400)
        expect(res.body.error).toBe("That file isn't a valid image")
        expect(await fs.readdir(UPLOAD_DIR)).toEqual(before)
        expect((await pool.query("SELECT 1 FROM gallery_photos")).rows).toHaveLength(0)
    })
})
