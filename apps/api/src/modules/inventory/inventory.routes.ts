import type { NextFunction, Request, Response } from "express"
import { Router } from "express"
import path from "path"
import fs from "fs"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { ApiError } from "../../middleware/errorHandler"
import { assertImageBytes, createImageUpload } from "../../lib/upload"
import { adjust, catalog, create, list, remove, update, uploadImage } from "./inventory.controller"

// Only an uploaded product image (served from /uploads/) or nothing: never an arbitrary URL.
const imageUrlSchema = z
    .string()
    .refine((value) => value === "" || value.startsWith("/uploads/"), "imageUrl must be empty or start with /uploads/")
    .optional()

const createSchema = z.object({
    branchId: z.string().min(1).optional(),
    name: z.string().min(1, "name is required"),
    category: z.string().min(1, "category is required"),
    stock: z.number().int().nonnegative(),
    price: z.number().int().nonnegative(),
    imageUrl: imageUrlSchema,
})

const updateSchema = z.object({
    name: z.string().min(1).optional(),
    category: z.string().min(1).optional(),
    stock: z.number().int().nonnegative().optional(),
    price: z.number().int().nonnegative().optional(),
    imageUrl: imageUrlSchema,
})

const adjustSchema = z.object({
    delta: z.number().int(),
})

const UPLOAD_DIR = path.join(__dirname, "../../../uploads/products")

const upload = createImageUpload(UPLOAD_DIR, 3 * 1024 * 1024)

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

export const inventoryRoutes = Router()

// Public shop catalog — must be registered before the auth gate below.
inventoryRoutes.get("/catalog", catalog)

inventoryRoutes.use(requireAuth)
inventoryRoutes.get("/", list)
inventoryRoutes.post("/", validate(createSchema), create)
inventoryRoutes.post("/upload-image", uploadSingle, uploadImage)
inventoryRoutes.patch("/:id", validate(updateSchema), update)
inventoryRoutes.post("/:id/adjust", validate(adjustSchema), adjust)
inventoryRoutes.delete("/:id", remove)

/**
 * Cleans up an orphaned upload if a later step rejects the request after
 * multer already wrote the file.
 */
inventoryRoutes.use("/upload-image", (err: unknown, req: Request, _res: Response, next: NextFunction) => {
    if (req.file?.path) fs.unlink(req.file.path, () => {})
    next(err)
})
