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
import { create, list, remove } from "./service-photos.controller"

const UPLOAD_DIR = path.join(__dirname, "../../../uploads/service-photos")
fs.mkdirSync(UPLOAD_DIR, { recursive: true })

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

/** Wraps multer's single-file upload so its errors (bad type, too large) surface as clean 400s. */
function uploadSingle(req: Request, res: Response, next: NextFunction) {
    upload.single("image")(req, res, (err) => {
        if (err) {
            next(new ApiError(400, err instanceof Error ? err.message : "Upload failed"))
            return
        }
        next()
    })
}

const uploadSchema = z.object({
    serviceName: z.string().min(1).max(80),
    branchId: z.string().optional(),
})

export const servicePhotoRoutes = Router()

servicePhotoRoutes.get("/", list)
servicePhotoRoutes.post("/", requireAuth, uploadSingle, validate(uploadSchema), create)
servicePhotoRoutes.delete("/:id", requireAuth, remove)

/**
 * Cleans up an orphaned upload if a later step (validation, or the DB insert
 * in create()) rejects the request after multer already wrote the file.
 */
servicePhotoRoutes.use("/", (err: unknown, req: Request, _res: Response, next: NextFunction) => {
    if (req.file?.path) {
        fs.unlink(req.file.path, () => {})
    }
    next(err)
})
