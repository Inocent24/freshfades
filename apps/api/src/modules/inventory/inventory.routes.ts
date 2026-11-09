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
import { adjust, catalog, create, list, remove, update, uploadImage } from "./inventory.controller"

const createSchema = z.object({
    branchId: z.string().min(1).optional(),
    name: z.string().min(1, "name is required"),
    category: z.string().min(1, "category is required"),
    stock: z.number().int().nonnegative(),
    price: z.number().int().nonnegative(),
    imageUrl: z.string().optional(),
})

const updateSchema = z.object({
    name: z.string().min(1).optional(),
    category: z.string().min(1).optional(),
    stock: z.number().int().nonnegative().optional(),
    price: z.number().int().nonnegative().optional(),
    imageUrl: z.string().optional(),
})

const adjustSchema = z.object({
    delta: z.number().int(),
})

const UPLOAD_DIR = path.join(__dirname, "../../../uploads/products")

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
    limits: { fileSize: 3 * 1024 * 1024 },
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
