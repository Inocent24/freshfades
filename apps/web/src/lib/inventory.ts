import { api, apiUpload } from "@/lib/api"
import { shrinkImage } from "@/lib/shrink-image"

// Branch stock — source of truth is the API's inventory_items table.

export interface InventoryItem {
    id: number
    branchId: string
    name: string
    category: string
    stock: number
    price: number
    imageUrl?: string | null
}

type ApiInventoryItem = InventoryItem

/** The signed-in manager's branch inventory (owners get all branches, or one via ?branchId=). */
export async function fetchInventory(branchId?: string): Promise<InventoryItem[]> {
    const query = branchId ? `?branchId=${encodeURIComponent(branchId)}` : ""
    const { items } = await api<{ items: ApiInventoryItem[] }>(`/inventory${query}`)
    return items
}

export async function createInventoryItem(input: {
    name: string
    category: string
    stock: number
    price: number
    branchId?: string
    imageUrl?: string
}): Promise<InventoryItem> {
    const { item } = await api<{ item: ApiInventoryItem }>("/inventory", { method: "POST", body: input })
    return item
}

export async function updateInventoryItem(
    id: number,
    input: { name?: string; category?: string; price?: number; imageUrl?: string },
): Promise<InventoryItem> {
    const { item } = await api<{ item: ApiInventoryItem }>(`/inventory/${id}`, { method: "PATCH", body: input })
    return item
}

export async function adjustInventoryStock(id: number, delta: number): Promise<InventoryItem> {
    const { item } = await api<{ item: ApiInventoryItem }>(`/inventory/${id}/adjust`, {
        method: "POST",
        body: { delta },
    })
    return item
}

export async function deleteInventoryItem(id: number): Promise<void> {
    await api(`/inventory/${id}`, { method: "DELETE" })
}

export async function uploadInventoryImage(file: File): Promise<string> {
    const formData = new FormData()
    formData.append("image", await shrinkImage(file))
    const { imageUrl } = await apiUpload<{ imageUrl: string }>("/inventory/upload-image", formData)
    return imageUrl
}
