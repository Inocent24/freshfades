import { api, apiUpload } from "@/lib/api"

// Gallery photos — source of truth is the API's gallery_photos table.

export interface GalleryPhoto {
    id: number
    url: string
    category: "fades" | "designs" | "before-after"
    caption: string | null
    branchId: string | null
    uploadedBy: number | null
    createdAt: string
}

export async function fetchGalleryPhotos(filters?: { category?: string; branch?: string }): Promise<GalleryPhoto[]> {
    const params = new URLSearchParams()
    if (filters?.category && filters.category !== "all") params.set("category", filters.category)
    if (filters?.branch) params.set("branch", filters.branch)
    const query = params.toString()
    const { photos } = await api<{ photos: GalleryPhoto[] }>(`/gallery${query ? `?${query}` : ""}`)
    return photos
}

export async function uploadGalleryPhoto(input: {
    image: File
    category: string
    caption?: string
    branchId?: string
}): Promise<GalleryPhoto> {
    const formData = new FormData()
    formData.append("image", input.image)
    formData.append("category", input.category)
    if (input.caption) formData.append("caption", input.caption)
    if (input.branchId) formData.append("branchId", input.branchId)
    const { photo } = await apiUpload<{ photo: GalleryPhoto }>("/gallery/upload", formData)
    return photo
}

export async function deleteGalleryPhoto(id: number): Promise<void> {
    await api(`/gallery/${id}`, { method: "DELETE" })
}
