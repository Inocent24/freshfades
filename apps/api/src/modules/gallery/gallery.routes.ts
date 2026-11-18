import type { NextFunction, Request, Response } from "express"
import { Router } from "express"
import path from "path"
import fs from "fs"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { optionalAuth, requireAuth } from "../../middleware/auth"
import { ApiError } from "../../middleware/errorHandler"
import { assertImageBytes, createImageUpload } from "../../lib/upload"
import { create, list, remove } from "./gallery.controller"

const UPLOAD_DIR = path.join(__dirname, "../../../uploads/gallery")

const upload = createImageUpload(UPLOAD_DIR, 5 * 1024 * 1024)

/** Wraps multer's multi-field upload so its errors (bad type, too large, not a real image) surface as clean 400s. */
function uploadFields(req: Request, res: Response, next: NextFunction) {
    upload.fields([
        { name: "image", maxCount: 1 },
        { name: "afterImage", maxCount: 1 },
    ])(req, res, async (err) => {
        if (err) {
            next(new ApiError(400, err instanceof Error ? err.message : "Upload failed"))
            return
        }
        try {
            const files = req.files as Record<string, Express.Multer.File[]> | undefined
            for (const file of Object.values(files ?? {}).flat()) {
                await assertImageBytes(file.path, file.mimetype)
            }
            next()
        } catch (error) {
            next(error)
        }
    })
}

const uploadSchema = z.object({
    category: z.enum(["fades", "designs", "before-after"]),
    caption: z.string().max(100).optional(),
})

export const galleryRoutes = Router()

galleryRoutes.get("/", optionalAuth, list)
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
