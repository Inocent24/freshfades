/** Allowed image MIME types and the file extension each one is stored with. */
export const MIME_EXTENSIONS: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}

/** Extension for a verified image MIME type; throws for anything outside the allowed set. */
export function extensionForMime(mime: string): string {
    const ext = MIME_EXTENSIONS[mime]
    if (!ext) throw new Error(`Unsupported image type: ${mime}`)
    return ext
}
