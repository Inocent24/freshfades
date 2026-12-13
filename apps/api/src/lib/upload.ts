import multer from "multer"
import path from "path"
import { ApiError } from "../middleware/errorHandler"
import { deleteUpload, saveUpload } from "./file-store"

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

/** Multer instance that keeps allowed images in memory (saved to the database after validation). */
export function createImageUpload(maxBytes: number) {
    return multer({
        storage: multer.memoryStorage(),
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

/** Checks the first bytes of an uploaded image against the type the client declared; throws a 400 on a mismatch. */
export function assertImageBytes(buffer: Buffer, mime: string): void {
    if (!matchesMime(buffer.subarray(0, 12), mime)) {
        throw new ApiError(400, "That file isn't a valid image")
    }
}

/**
 * Verifies each file's bytes, then stores it in the database. Sets file.path to the public
 * path and file.filename to its basename so controllers can build URLs as before.
 * Files already saved are removed again if a later one fails.
 */
export async function verifyAndStoreImages(feature: string, files: Express.Multer.File[]): Promise<void> {
    for (const file of files) assertImageBytes(file.buffer, file.mimetype)
    const saved: string[] = []
    try {
        for (const file of files) {
            const publicPath = await saveUpload(feature, file)
            saved.push(publicPath)
            file.path = publicPath
            file.filename = path.posix.basename(publicPath)
        }
    } catch (error) {
        await Promise.all(saved.map((p) => deleteUpload(p).catch(() => false)))
        throw error
    }
}
