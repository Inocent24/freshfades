import { api } from "@/lib/api"
import { PRODUCT_COPY, type Product } from "@/constants/products"
import { formatMK } from "@/lib/money"

// Public shop catalog — GET /api/inventory/catalog (products deduped across
// branches, priced from the inventory table so the shop can never drift from
// what the API charges at checkout).

interface CatalogProduct {
    name: string
    category: string
    price: number
    priceMax: number
    imageUrl: string | null
    branchIds: string[]
    inStock: boolean
}

function formatPrice(product: CatalogProduct): string {
    const base = formatMK(product.price)
    return product.priceMax > product.price ? `${base}+` : base
}

export async function fetchShopProducts(): Promise<Product[]> {
    const { products } = await api<{ products: CatalogProduct[] }>("/inventory/catalog")
    return products.map((product) => ({
        name: product.name,
        description: PRODUCT_COPY[product.name]?.description ?? "",
        badge: PRODUCT_COPY[product.name]?.badge,
        price: formatPrice(product),
        category: product.category,
        imageUrl: product.imageUrl,
        inStock: product.inStock,
    }))
}
