import { api } from "@/lib/api"

// Branch stock — source of truth is the API's inventory_items table.

export interface InventoryItem {
    id: number
    branchId: string
    name: string
    category: string
    stock: number
    price: number
}

type ApiInventoryItem = InventoryItem

/** The signed-in manager's branch inventory (owners get all branches, or one via ?branchId=). */
export async function fetchInventory(): Promise<InventoryItem[]> {
    const { items } = await api<{ items: ApiInventoryItem[] }>("/inventory")
    return items
}

export async function createInventoryItem(input: {
    name: string
    category: string
    stock: number
    price: number
    branchId?: string
}): Promise<InventoryItem> {
    const { item } = await api<{ item: ApiInventoryItem }>("/inventory", { method: "POST", body: input })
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
