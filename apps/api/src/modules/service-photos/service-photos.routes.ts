import type { NextFunction, Request, Response } from "express"
import { Router } from "express"
import path from "path"
import fs from "fs"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { ApiError } from "../../middleware/errorHandler"
import { assertImageBytes, createImageUpload } from "../../lib/upload"
import { create, list, remove } from "./service-photos.controller"

const UPLOAD_DIR = path.join(__dirname, "../../../uploads/service-photos")
fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const upload = createImageUpload(UPLOAD_DIR, 5 * 1024 * 1024)

/** Wraps multer's single-file upload so its errors (bad type, too large, not a real image) surface as clean 400s. */
function uploadSingle(req: Request, res: Response, next: NextFunction) {
    upload.single("image")(req, res, async (err) => {
        if (err) {
            next(new ApiError(400, err instanceof Error ? err.message : "Upload failed"))
            return
        }
        try {
            if (req.file) await assertImageBytes(req.file.path, req.file.mimetype)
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
 * in create()) rejects the request after multer already wrote the file.
 */
servicePhotoRoutes.use("/", (err: unknown, req: Request, _res: Response, next: NextFunction) => {
    if (req.file?.path) {
        fs.unlink(req.file.path, () => {})
    }
    next(err)
})
