export type ProductCategory = "hair" | "beard" | "styling" | "accessories"

export interface Product {
    name: string
    /** Not shown on the card, but included in shop search matching. */
    description: string
    price: string
    badge?: string
    category: ProductCategory
}

export const PRODUCTS: Product[] = [
    {
        name: "Signature Matte Pomade",
        description: "High-hold, low-shine formula enriched with volcanic minerals.",
        price: "MK15,000",
        badge: "BEST SELLER",
        category: "hair",
    },
    {
        name: "Sandalwood Beard Elixir",
        description: "Argan and Jojoba oils infused with aged Sandalwood for ultimate softness.",
        price: "MK18,000",
        category: "beard",
    },
    {
        name: "Pro-Series Cordless Clipper",
        description: "Titanium-coated blades with a 4-hour runtime. The gold standard for fading.",
        price: "MK85,000",
        category: "accessories",
    },
    {
        name: "Precision Beard Trimmer",
        description: "Fine-tune edges and necklines with surgical precision.",
        price: "MK45,000",
        category: "beard",
    },
    {
        name: "Black Mask Treatment",
        description: "Deep-cleanse pore mask for a fresh, polished complexion.",
        price: "MK12,000",
        category: "hair",
    },
    {
        name: "Styling Clay Wax",
        description: "Medium hold with a natural matte finish. All-day wear.",
        price: "MK9,500",
        category: "styling",
    },
]

export const PRODUCT_FILTERS: { value: "all" | ProductCategory; label: string }[] = [
    { value: "all", label: "All" },
    { value: "hair", label: "Hair Care" },
    { value: "beard", label: "Beard Care" },
    { value: "styling", label: "Styling" },
    { value: "accessories", label: "Accessories" },
]

/** "MK15,000" → 15000, for cart totals. */
export function priceToNumber(price: string): number {
    return parseInt(price.replace(/\D/g, ""), 10) || 0
}
