import type { NextFunction, Request, Response } from "express"
import fs from "fs"
import path from "path"
import { ApiError } from "../../middleware/errorHandler"
import { deleteUpload } from "../../lib/file-store"
import { createAuditEntry } from "../audit/audit.service"
import { createPhoto, deletePhoto, findPhotoById, listPhotos } from "./gallery.service"

const UPLOAD_DIR = path.join(__dirname, "../../../uploads/gallery")

/** Best-effort cleanup of a photo's stored file (database row, plus the legacy disk copy if any) — only for photos we uploaded ourselves (seed photos live in apps/web, not here). */
function deleteUploadedFile(url: string) {
    const match = url.match(/\/uploads\/gallery\/([^/]+)$/)
    if (!match) return
    void deleteUpload(url).catch(() => {})
    fs.unlink(path.join(UPLOAD_DIR, match[1]), () => {})
}

/** Public — no auth required. Optional ?category= filter. */
export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const category = typeof req.query.category === "string" ? req.query.category : undefined
        const all = await listPhotos({ category })
        // uploadedBy is an internal user id and uploaderBranchId only drives staff delete rights;
        // the public listing gets neither. Signed-in staff (optionalAuth) get uploaderBranchId.
        const photos = all.map(({ uploadedBy: _uploadedBy, uploaderBranchId, ...photo }) =>
            req.user ? { ...photo, uploaderBranchId } : photo,
        )
        res.json({ photos })
    } catch (error) {
        next(error)
    }
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const files = req.files as { image?: Express.Multer.File[]; afterImage?: Express.Multer.File[] } | undefined
        const image = files?.image?.[0]
        const afterImage = files?.afterImage?.[0]
        if (!image) throw new ApiError(400, "image file is required")

        const body = req.body as { category: string; caption?: string }
        const isBeforeAfter = body.category === "before-after"

        if (isBeforeAfter && !afterImage) {
            throw new ApiError(400, "after image is required for Before & After photos")
        }

        // A stray afterImage on a non-before-after upload isn't persisted — clean it up, best-effort.
        if (!isBeforeAfter && afterImage) {
            void deleteUpload(afterImage.path).catch(() => {})
        }

        // Stored relative — the web app prefixes the API origin, so URLs survive host changes.
        const url = `/uploads/gallery/${image.filename}`
        const afterUrl = isBeforeAfter && afterImage ? `/uploads/gallery/${afterImage.filename}` : null

        const photo = await createPhoto({
            url,
            afterUrl,
            category: body.category,
            caption: body.caption?.trim() || null,
            uploadedBy: req.user!.sub,
        })
        // Best-effort, like other audit writes: a failed log never fails the upload.
        void createAuditEntry({
            branchId: req.user!.role === "manager" ? (req.user!.branchId ?? null) : null,
            actor: req.user!.username,
            action: "gallery_photo_uploaded",
            description: `Photo #${photo.id} (${photo.category}) uploaded`,
        }).catch(() => {})
        res.status(201).json({ photo })
    } catch (error) {
        next(error)
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid photo id")

        const existing = await findPhotoById(id)
        if (!existing) throw new ApiError(404, "Photo not found")

        // Owners may delete anything; managers only photos uploaded from their own branch.
        const user = req.user!
        if (user.role === "manager") {
            if (!user.branchId) throw new ApiError(403, "Manager account has no branch assigned")
            if (existing.uploaderBranchId !== user.branchId) {
                throw new ApiError(403, "You can only delete photos uploaded by your branch.")
            }
        }

        await deletePhoto(id)
        deleteUploadedFile(existing.url)
        void createAuditEntry({
            branchId: req.user!.role === "manager" ? (req.user!.branchId ?? null) : null,
            actor: req.user!.username,
            action: "gallery_photo_deleted",
            description: `Photo #${existing.id} (${existing.category}) deleted`,
        }).catch(() => {})
        res.json({ ok: true })
    } catch (error) {
        next(error)
    }
}
