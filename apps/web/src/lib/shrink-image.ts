const MAX_SIDE = 1600

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality))

/**
 * Makes a photo smaller before upload: longest side at most 1600px, saved as WebP (JPEG for a JPEG
 * on browsers that can't write WebP). Returns the original when that isn't smaller or anything fails.
 */
export async function shrinkImage(file: File): Promise<File> {
    try {
        const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
        const canvas = document.createElement("canvas")
        try {
            const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height))
            canvas.width = Math.max(1, Math.round(bitmap.width * scale))
            canvas.height = Math.max(1, Math.round(bitmap.height * scale))
            const context = canvas.getContext("2d")
            if (!context) return file
            context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
        } finally {
            bitmap.close()
        }

        let blob = await toBlob(canvas, "image/webp", 0.82)
        if (blob?.type !== "image/webp") {
            // JPEG has no transparency, so only a JPEG original may fall back to it.
            if (file.type !== "image/jpeg") return file
            blob = await toBlob(canvas, "image/jpeg", 0.85)
        }
        if (!blob || blob.size >= file.size) return file

        const extension = blob.type === "image/webp" ? ".webp" : ".jpg"
        return new File([blob], `${file.name.replace(/\.[^.]*$/, "")}${extension}`, { type: blob.type })
    } catch {
        return file
    }
}
