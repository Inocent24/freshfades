import { api, apiUpload } from "@/lib/api"
import { shrinkImage } from "@/lib/shrink-image"

// Gallery photos — source of truth is the API's gallery_photos table.

export interface GalleryPhoto {
    id: number
    url: string
    afterUrl: string | null
    category: "fades" | "designs" | "before-after"
    caption: string | null
    uploadedBy: number | null
    /** Only present for signed-in staff; the uploader's branch (null = owner/unknown). */
    uploaderBranchId?: string | null
    createdAt: string
}

export async function fetchGalleryPhotos(filters?: { category?: string }): Promise<GalleryPhoto[]> {
    const params = new URLSearchParams()
    if (filters?.category && filters.category !== "all") params.set("category", filters.category)
    const query = params.toString()
    const { photos } = await api<{ photos: GalleryPhoto[] }>(`/gallery${query ? `?${query}` : ""}`)
    return photos
}

export async function uploadGalleryPhoto(input: {
    image: File
    afterImage?: File
    category: string
    caption?: string
}): Promise<GalleryPhoto> {
    const formData = new FormData()
    formData.append("image", await shrinkImage(input.image))
    if (input.afterImage) formData.append("afterImage", await shrinkImage(input.afterImage))
    formData.append("category", input.category)
    if (input.caption) formData.append("caption", input.caption)
    const { photo } = await apiUpload<{ photo: GalleryPhoto }>("/gallery/upload", formData)
    return photo
}

export async function deleteGalleryPhoto(id: number): Promise<void> {
    await api(`/gallery/${id}`, { method: "DELETE" })
}
