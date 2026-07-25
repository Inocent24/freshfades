export interface Product {
    name: string
    /** Not shown on the card, but included in shop search matching. */
    description: string
    price: string
    badge?: string
    /** One of SHOP_CATEGORIES — the API maps admin inventory categories into this fixed set. */
    category: string
    imageUrl?: string | null
    /** False when no branch currently has stock. */
    inStock: boolean
}

/** The shop's fixed category filters, in display order ("All" is added separately). */
export const SHOP_CATEGORIES = ["Hair Product", "Body Care", "Haircare", "Fragrance"] as const

/** Marketing copy and badges for known products; API products fall back to plain cards. */
export const PRODUCT_COPY: Record<string, { description: string; badge?: string }> = {
    "Signature Matte Pomade": {
        description: "High-hold, low-shine formula enriched with volcanic minerals.",
        badge: "BEST SELLER",
    },
    "Sandalwood Beard Elixir": {
        description: "Argan and Jojoba oils infused with aged Sandalwood for ultimate softness.",
    },
    "Pro-Series Cordless Clipper": {
        description: "Titanium-coated blades with a 4-hour runtime. The gold standard for fading.",
    },
    "Precision Beard Trimmer": {
        description: "Fine-tune edges and necklines with surgical precision.",
    },
    "Black Mask Treatment": {
        description: "Deep-cleanse pore mask for a fresh, polished complexion.",
    },
    "Styling Clay Wax": {
        description: "Medium hold with a natural matte finish. All-day wear.",
    },
}

/** "MK15,000" → 15000, for cart totals. */
export function priceToNumber(price: string): number {
    return parseInt(price.replace(/\D/g, ""), 10) || 0
}
