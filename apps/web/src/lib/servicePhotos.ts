import { api, apiUpload } from "@/lib/api"
import { shrinkImage } from "@/lib/shrink-image"

// Product photos — source of truth is the API's service_photos table, shown on the public shop page.

export interface ServicePhoto {
    id: number
    url: string
    serviceName: string
    branchId: string | null
    uploadedBy: number | null
    createdAt: string
}

export async function fetchServicePhotos(filters?: { service?: string; branch?: string }): Promise<ServicePhoto[]> {
    const params = new URLSearchParams()
    if (filters?.service) params.set("service", filters.service)
    if (filters?.branch) params.set("branch", filters.branch)
    const query = params.toString()
    const { photos } = await api<{ photos: ServicePhoto[] }>(`/service-photos${query ? `?${query}` : ""}`)
    return photos
}

export async function uploadServicePhoto(input: {
    image: File
    serviceName: string
    branchId?: string
}): Promise<ServicePhoto> {
    const formData = new FormData()
    formData.append("image", await shrinkImage(input.image))
    formData.append("serviceName", input.serviceName)
    if (input.branchId) formData.append("branchId", input.branchId)
    const { photo } = await apiUpload<{ photo: ServicePhoto }>("/service-photos", formData)
    return photo
}

export async function deleteServicePhoto(id: number): Promise<void> {
    await api(`/service-photos/${id}`, { method: "DELETE" })
}
