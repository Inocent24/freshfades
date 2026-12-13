import type { NextFunction, Request, Response } from "express"
import fs from "fs"
import path from "path"
import { ApiError } from "../../middleware/errorHandler"
import { deleteUpload } from "../../lib/file-store"
import { BRANCH_IDS } from "../../constants/directory"
import { createPhoto, deletePhoto, findPhotoById, listPhotos, type ServicePhoto } from "./service-photos.service"

const UPLOAD_DIR = path.join(__dirname, "../../../uploads/service-photos")

/** Best-effort cleanup of a photo's stored file (database row, plus the legacy disk copy if any). */
function deleteUploadedFile(url: string) {
    const match = url.match(/\/uploads\/service-photos\/([^/]+)$/)
    if (!match) return
    void deleteUpload(url).catch(() => {})
    fs.unlink(path.join(UPLOAD_DIR, match[1]), () => {})
}

/** Managers upload to their own branch (naming another is a 403); owners may specify one, or leave it unset for a branch-agnostic photo. */
function resolveBranchId(req: Request, bodyBranchId?: string): string | null {
    const user = req.user!
    if (user.role === "manager") {
        if (!user.branchId) throw new ApiError(403, "Manager account has no branch assigned")
        if (bodyBranchId && bodyBranchId !== user.branchId) throw new ApiError(403, "Cannot access another branch")
        return user.branchId
    }
    if (bodyBranchId && !BRANCH_IDS.includes(bodyBranchId)) throw new ApiError(400, "Unknown branch")
    return bodyBranchId ?? null
}

/** Loads the photo and enforces manager branch scoping; throws 404/403 as needed. */
async function loadOwnedPhoto(req: Request, id: number): Promise<ServicePhoto> {
    const existing = await findPhotoById(id)
    if (!existing) throw new ApiError(404, "Photo not found")

    const user = req.user!
    if (user.role === "manager" && existing.branchId !== user.branchId) {
        throw new ApiError(403, "Cannot delete photos from another branch")
    }
    return existing
}

/** Public — no auth required. Optional ?service= and ?branch= filters. */
export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const serviceName = typeof req.query.service === "string" ? req.query.service : undefined
        const branchId = typeof req.query.branch === "string" ? req.query.branch : undefined
        // uploadedBy is an internal user id; the public listing doesn't need it.
        const photos = (await listPhotos({ serviceName, branchId })).map(({ uploadedBy: _uploadedBy, ...photo }) => photo)
        res.json({ photos })
    } catch (error) {
        next(error)
    }
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        if (!req.file) throw new ApiError(400, "image file is required")

        const body = req.body as { serviceName: string; branchId?: string }
        const branchId = resolveBranchId(req, body.branchId)
        // Stored relative — the web app prefixes the API origin, so URLs survive host changes.
        const url = `/uploads/service-photos/${req.file.filename}`

        const photo = await createPhoto({
            url,
            serviceName: body.serviceName,
            branchId,
            uploadedBy: req.user!.sub,
        })
        res.status(201).json({ photo })
    } catch (error) {
        next(error)
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid photo id")

        const existing = await loadOwnedPhoto(req, id)
        await deletePhoto(id)
        deleteUploadedFile(existing.url)
        res.json({ ok: true })
    } catch (error) {
        next(error)
    }
}
