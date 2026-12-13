import type { NextFunction, Request, Response } from "express"
import { Router } from "express"
import express from "express"
import path from "path"
import { getUpload } from "../../lib/file-store"

const UPLOADS_DIR = path.join(__dirname, "../../../uploads")
const FEATURES = ["gallery", "products", "service-photos"]

/** Serves /uploads/*: the database first, then legacy files on local disk, then 404. */
export const uploadsRoutes = Router()

uploadsRoutes.use((_req, res, next) => {
    res.set("Cross-Origin-Resource-Policy", "cross-origin")
    next()
})

uploadsRoutes.use(async (req: Request, res: Response, next: NextFunction) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
        next()
        return
    }
    try {
        // req.path is relative to the mount point and still percent-encoded; stored paths are decoded.
        let decoded: string
        try {
            decoded = decodeURIComponent(req.path)
        } catch {
            next()
            return
        }
        const stored = await getUpload(`/uploads${decoded}`)
        if (!stored) {
            next()
            return
        }
        res.set("Content-Type", stored.mimeType)
        res.set("Content-Length", String(stored.data.length))
        res.set("Cache-Control", "public, max-age=31536000, immutable")
        res.end(req.method === "HEAD" ? undefined : stored.data)
    } catch (error) {
        next(error)
    }
})

// Legacy local files (same three folders the old static mounts served).
for (const feature of FEATURES) {
    uploadsRoutes.use(`/${feature}`, express.static(path.join(UPLOADS_DIR, feature)))
}

uploadsRoutes.use((_req, res) => {
    res.status(404).json({ error: "Not found" })
})
