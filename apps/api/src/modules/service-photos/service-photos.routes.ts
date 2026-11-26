import type { NextFunction, Request, Response } from "express"
import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { ApiError } from "../../middleware/errorHandler"
import { deleteUpload } from "../../lib/file-store"
import { createImageUpload, verifyAndStoreImages } from "../../lib/upload"
import { create, list, remove } from "./service-photos.controller"

const upload = createImageUpload(5 * 1024 * 1024)

/** Wraps multer's single-file upload so its errors (bad type, too large, not a real image) surface as clean 400s. */
function uploadSingle(req: Request, res: Response, next: NextFunction) {
    upload.single("image")(req, res, async (err) => {
        if (err) {
            next(new ApiError(400, err instanceof Error ? err.message : "Upload failed"))
            return
        }
        try {
            if (req.file) await verifyAndStoreImages("service-photos", [req.file])
            next()
        } catch (error) {
            next(error)
        }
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
 * in create()) rejects the request after the upload was already stored.
 */
servicePhotoRoutes.use("/", (err: unknown, req: Request, _res: Response, next: NextFunction) => {
    if (req.file?.path) void deleteUpload(req.file.path).catch(() => {})
    next(err)
})
