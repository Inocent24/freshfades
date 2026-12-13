import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest"
import request from "supertest"
import { app } from "../src/app"
import { pool } from "../src/config/db"
import { resetDb, seedUsers, setupTestDb, tokenFor } from "./helpers"

const server = app.listen(0)

// Users (helpers.ts): 1 owner, 2 mgr-mulanje, 3 mgr-kamuzu, 4 mgr-town. A second mulanje manager is added per test.
async function insertPhoto(uploadedBy: number | null): Promise<number> {
    const { rows } = await pool.query<{ id: number }>(
        "INSERT INTO gallery_photos (url, category, uploaded_by) VALUES ('/legacy/x.jpg', 'fades', $1) RETURNING id",
        [uploadedBy],
    )
    return rows[0].id
}

async function exists(id: number): Promise<boolean> {
    const { rows } = await pool.query("SELECT 1 FROM gallery_photos WHERE id = $1", [id])
    return rows.length === 1
}

function del(id: number, username: string) {
    return request(server).delete(`/api/gallery/${id}`).set("Authorization", `Bearer ${tokenFor(username)}`)
}

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
    await pool.query("DELETE FROM gallery_photos")
    await pool.query(
        "INSERT INTO users (id, username, password_hash, role, branch_id) VALUES (5, 'mgr-mulanje-2', 'x', 'manager', 'mulanje')",
    )
})

afterAll(async () => {
    await pool.query("DELETE FROM gallery_photos")
    server.close()
    await pool.end()
})

describe("gallery delete scoping", () => {
    it("lets the owner delete any photo", async () => {
        const id = await insertPhoto(3)
        expect((await del(id, "owner")).status).toBe(200)
        expect(await exists(id)).toBe(false)
        const nullId = await insertPhoto(null)
        expect((await del(nullId, "owner")).status).toBe(200)
    })

    it("lets a manager delete a photo uploaded by another manager of the same branch", async () => {
        const id = await insertPhoto(5)
        expect((await del(id, "mgr-mulanje")).status).toBe(200)
        expect(await exists(id)).toBe(false)
    })

    it("403s a manager on another branch's photo", async () => {
        const id = await insertPhoto(3)
        const res = await del(id, "mgr-mulanje")
        expect(res.status).toBe(403)
        expect(res.body.error ?? res.body.message).toBe("You can only delete photos uploaded by your branch.")
        expect(await exists(id)).toBe(true)
    })

    it("403s a manager on an owner-uploaded photo", async () => {
        const id = await insertPhoto(1)
        expect((await del(id, "mgr-mulanje")).status).toBe(403)
        expect(await exists(id)).toBe(true)
    })

    it("403s a manager on a photo with no uploader", async () => {
        const id = await insertPhoto(null)
        expect((await del(id, "mgr-mulanje")).status).toBe(403)
        expect(await exists(id)).toBe(true)
    })

    it("exposes uploaderBranchId to staff only", async () => {
        await insertPhoto(5)
        const staff = await request(server).get("/api/gallery").set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
        expect(staff.body.photos[0].uploaderBranchId).toBe("mulanje")
        expect(staff.body.photos[0]).not.toHaveProperty("uploadedBy")
        const anon = await request(server).get("/api/gallery")
        expect(anon.body.photos[0]).not.toHaveProperty("uploaderBranchId")
        expect(anon.body.photos[0]).not.toHaveProperty("uploadedBy")
    })
})
