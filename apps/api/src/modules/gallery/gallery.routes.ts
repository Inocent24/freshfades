import type { NextFunction, Request, Response } from "express"
import { Router } from "express"
import multer from "multer"
import path from "path"
import fs from "fs"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { ApiError } from "../../middleware/errorHandler"
import { extensionForMime } from "../../lib/upload"
import { create, list, remove } from "./gallery.controller"

const UPLOAD_DIR = path.join(__dirname, "../../../uploads/gallery")

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
        const safeBase = path
            .basename(file.originalname, path.extname(file.originalname))
            .replace(/[^a-zA-Z0-9_-]/g, "_")
            .slice(0, 60)
        cb(null, `${Date.now()}-${safeBase}${extensionForMime(file.mimetype)}`)
    },
})

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"]

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
            cb(new Error("Only JPG, PNG, and WEBP images are allowed"))
            return
        }
        cb(null, true)
    },
})

/** Wraps multer's multi-field upload so its errors (bad type, too large) surface as clean 400s. */
function uploadFields(req: Request, res: Response, next: NextFunction) {
    upload.fields([
        { name: "image", maxCount: 1 },
        { name: "afterImage", maxCount: 1 },
    ])(req, res, (err) => {
        if (err) {
            next(new ApiError(400, err instanceof Error ? err.message : "Upload failed"))
            return
        }
        next()
    })
}

const uploadSchema = z.object({
    category: z.enum(["fades", "designs", "before-after"]),
    caption: z.string().max(100).optional(),
})

export const galleryRoutes = Router()

galleryRoutes.get("/", list)
galleryRoutes.post("/upload", requireAuth, uploadFields, validate(uploadSchema), create)
galleryRoutes.delete("/:id", requireAuth, remove)

/**
 * Cleans up an orphaned upload if a later step (validation, or the DB insert
 * in create()) rejects the request after multer already wrote the file.
 */
galleryRoutes.use("/upload", (err: unknown, req: Request, _res: Response, next: NextFunction) => {
    const files = req.files as { image?: Express.Multer.File[]; afterImage?: Express.Multer.File[] } | undefined
    for (const file of files?.image ?? []) {
        fs.unlink(file.path, () => {})
    }
    for (const file of files?.afterImage ?? []) {
        fs.unlink(file.path, () => {})
    }
    next(err)
})
