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

const storedFiles: string[] = []

interface AuditRow {
    branch_id: string | null
    actor: string
    action: string
    description: string
}

async function upload(username: string): Promise<{ id: number }> {
    const res = await request(server)
        .post("/api/gallery/upload")
        .set("Authorization", `Bearer ${tokenFor(username)}`)
        .field("category", "fades")
        .attach("image", PNG_BYTES, { filename: "cut.png", contentType: "image/png" })
    expect(res.status).toBe(201)
    storedFiles.push(path.join(UPLOAD_DIR, path.basename(res.body.photo.url)))
    return { id: res.body.photo.id }
}

/** Audit writes are fire-and-forget, so poll briefly for the expected row count. */
async function auditRows(action: string, expected: number): Promise<AuditRow[]> {
    for (let attempt = 0; attempt < 40; attempt++) {
        const { rows } = await pool.query<AuditRow>(
            "SELECT branch_id, actor, action, description FROM audit_log WHERE action = $1 ORDER BY id",
            [action],
        )
        if (rows.length >= expected) return rows
        await new Promise((resolve) => setTimeout(resolve, 25))
    }
    return (await pool.query<AuditRow>("SELECT branch_id, actor, action, description FROM audit_log WHERE action = $1", [action])).rows
}

async function listAudit(username: string): Promise<{ action: string; branchId: string | null }[]> {
    const res = await request(server).get("/api/audit").set("Authorization", `Bearer ${tokenFor(username)}`)
    expect(res.status).toBe(200)
    return res.body.entries
}

beforeAll(setupTestDb)

beforeEach(async () => {
    await resetDb()
    await seedUsers()
    await pool.query("DELETE FROM gallery_photos")
})

afterAll(async () => {
    for (const file of storedFiles) await fs.rm(file, { force: true })
    await pool.query("DELETE FROM gallery_photos")
    server.close()
    await pool.end()
})

describe("gallery audit", () => {
    it("logs a manager's upload once, with their username and branch", async () => {
        const { id } = await upload("mgr-mulanje")
        const rows = await auditRows("gallery_photo_uploaded", 1)
        expect(rows).toHaveLength(1)
        expect(rows[0].actor).toBe("mgr-mulanje")
        expect(rows[0].branch_id).toBe("mulanje")
        expect(rows[0].description).toContain(`#${id}`)
        expect(rows[0].description).toContain("fades")
    })

    it("logs the owner's upload with a null branch", async () => {
        await upload("owner")
        const rows = await auditRows("gallery_photo_uploaded", 1)
        expect(rows).toHaveLength(1)
        expect(rows[0].actor).toBe("owner")
        expect(rows[0].branch_id).toBeNull()
    })

    it("logs a manager's delete", async () => {
        const { id } = await upload("mgr-mulanje")
        const res = await request(server).delete(`/api/gallery/${id}`).set("Authorization", `Bearer ${tokenFor("mgr-mulanje")}`)
        expect(res.status).toBe(200)
        const rows = await auditRows("gallery_photo_deleted", 1)
        expect(rows).toHaveLength(1)
        expect(rows[0].actor).toBe("mgr-mulanje")
        expect(rows[0].branch_id).toBe("mulanje")
        expect(rows[0].description).toContain(`#${id}`)
    })

    it("shows a manager their own entries but not the owner's null-branch one; the owner sees both", async () => {
        await upload("mgr-mulanje")
        await upload("owner")
        await auditRows("gallery_photo_uploaded", 2)

        const managerView = await listAudit("mgr-mulanje")
        expect(managerView).toHaveLength(1)
        expect(managerView[0].branchId).toBe("mulanje")

        const ownerView = await listAudit("owner")
        expect(ownerView.map((entry) => entry.branchId).sort()).toEqual(["mulanje", null])

        const filtered = await request(server)
            .get("/api/audit?branchId=mulanje")
            .set("Authorization", `Bearer ${tokenFor("owner")}`)
        expect(filtered.body.entries).toHaveLength(1)
    })
})

describe("gallery migration", () => {
    it("removes the old missing seed photos but keeps real uploads, on every run", async () => {
        const { migrateGallery } = await import("../src/modules/gallery/gallery.migration")
        await pool.query("TRUNCATE gallery_photos RESTART IDENTITY")
        await pool.query(
            `INSERT INTO gallery_photos (url, category) VALUES
                ('/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.52.jpeg', 'fades'),
                ('/uploads/gallery/real.png', 'fades')`,
        )
        await migrateGallery()
        await migrateGallery()
        const rows = await pool.query("SELECT url FROM gallery_photos")
        expect(rows.rows).toEqual([{ url: "/uploads/gallery/real.png" }])
    })
})
