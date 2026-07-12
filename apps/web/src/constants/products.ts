export type ProductCategory = "hair-care" | "skin-care" | "body-care" | "fragrance"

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
        category: "hair-care",
    },
    {
        name: "Sandalwood Beard Elixir",
        description: "Argan and Jojoba oils infused with aged Sandalwood for ultimate softness.",
        price: "MK18,000",
        category: "hair-care",
    },
    {
        name: "Pro-Series Cordless Clipper",
        description: "Titanium-coated blades with a 4-hour runtime. The gold standard for fading.",
        price: "MK85,000",
        category: "hair-care",
    },
    {
        name: "Precision Beard Trimmer",
        description: "Fine-tune edges and necklines with surgical precision.",
        price: "MK45,000",
        category: "hair-care",
    },
    {
        name: "Black Mask Treatment",
        description: "Deep-cleanse pore mask for a fresh, polished complexion.",
        price: "MK12,000",
        category: "skin-care",
    },
    {
        name: "Styling Clay Wax",
        description: "Medium hold with a natural matte finish. All-day wear.",
        price: "MK9,500",
        category: "hair-care",
    },
]

export const PRODUCT_FILTERS: { value: "all" | ProductCategory; label: string }[] = [
    { value: "all", label: "All" },
    { value: "hair-care", label: "Hair Care" },
    { value: "skin-care", label: "Skin Care" },
    { value: "body-care", label: "Body Care" },
    { value: "fragrance", label: "Fragrance" },
]

/** "MK15,000" → 15000, for cart totals. */
export function priceToNumber(price: string): number {
    return parseInt(price.replace(/\D/g, ""), 10) || 0
}
