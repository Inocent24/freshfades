import type { NextFunction, Request, Response } from "express"
import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { optionalAuth, requireAuth } from "../../middleware/auth"
import { ApiError } from "../../middleware/errorHandler"
import { deleteUpload } from "../../lib/file-store"
import { createImageUpload, verifyAndStoreImages } from "../../lib/upload"
import { create, list, remove } from "./gallery.controller"

const upload = createImageUpload(5 * 1024 * 1024)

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
            await verifyAndStoreImages("gallery", Object.values(files ?? {}).flat())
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
 * in create()) rejects the request after the upload was already stored.
 */
galleryRoutes.use("/upload", (err: unknown, req: Request, _res: Response, next: NextFunction) => {
    const files = req.files as { image?: Express.Multer.File[]; afterImage?: Express.Multer.File[] } | undefined
    for (const file of [...(files?.image ?? []), ...(files?.afterImage ?? [])]) {
        if (file.path) void deleteUpload(file.path).catch(() => {})
    }
    next(err)
})
