import fs from "fs"
import multer from "multer"
import path from "path"
import { ApiError } from "../middleware/errorHandler"

/** Allowed image MIME types and the file extension each one is stored with. */
export const MIME_EXTENSIONS: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

const ALLOWED_MIME_TYPES = Object.keys(MIME_EXTENSIONS)

/** Extension for a verified image MIME type; throws for anything outside the allowed set. */
export function extensionForMime(mime: string): string {
    const ext = MIME_EXTENSIONS[mime]
    if (!ext) throw new Error(`Unsupported image type: ${mime}`)
    return ext
}

/** Multer instance that stores allowed images in `dir`, named from the sanitised original name. */
export function createImageUpload(dir: string, maxBytes: number) {
    const storage = multer.diskStorage({
        destination: (_req, _file, cb) => cb(null, dir),
        filename: (_req, file, cb) => {
            const safeBase = path
                .basename(file.originalname, path.extname(file.originalname))
                .replace(/[^a-zA-Z0-9_-]/g, "_")
                .slice(0, 60)
            cb(null, `${Date.now()}-${safeBase}${extensionForMime(file.mimetype)}`)
        },
    })
    return multer({
        storage,
        limits: { fileSize: maxBytes },
        fileFilter: (_req, file, cb) => {
            if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
                cb(new Error("Only JPG, PNG, and WEBP images are allowed"))
                return
            }
            cb(null, true)
        },
    })
}

function startsWith(head: Buffer, bytes: number[], offset = 0): boolean {
    return bytes.every((byte, i) => head[offset + i] === byte)
}

function matchesMime(head: Buffer, mime: string): boolean {
    if (mime === "image/jpeg") return startsWith(head, [0xff, 0xd8, 0xff])
    if (mime === "image/png") return startsWith(head, [0x89, 0x50, 0x4e, 0x47])
    if (mime === "image/webp") {
        return startsWith(head, [0x52, 0x49, 0x46, 0x46]) && startsWith(head, [0x57, 0x45, 0x42, 0x50], 8)
    }
    return false
}

/**
 * Checks the first bytes of a stored upload against the type the client declared.
 * On a mismatch the file is deleted and a 400 is thrown, so nothing unverified stays on disk.
 */
export async function assertImageBytes(filePath: string, mime: string): Promise<void> {
    const head = Buffer.alloc(12)
    const handle = await fs.promises.open(filePath, "r")
    try {
        await handle.read(head, 0, 12, 0)
    } finally {
        await handle.close()
    }
    if (!matchesMime(head, mime)) {
        await fs.promises.rm(filePath, { force: true })
        throw new ApiError(400, "That file isn't a valid image")
    }
}
