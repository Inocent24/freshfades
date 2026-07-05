export type GalleryCategory = "fades" | "designs" | "beforeafter" | "kids"

export interface GalleryPhoto {
    id: number
    /** Drop the real photo at apps/web/public/uploads/<file> and it replaces the gradient placeholder. */
    image: string
    imagePlaceholderClass: string
    label: string
    /** Uppercase tag shown on the card, e.g. "BEFORE & AFTER". */
    tag: string
    category: GalleryCategory
    /** CSS background-position for the crop. */
    position: string
    /** Spans two grid columns. */
    wide?: boolean
}

export const GALLERY_PHOTOS: GalleryPhoto[] = [
    {
        id: 1,
        image: "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.52.jpeg",
        imagePlaceholderClass: "from-stone-800 via-neutral-900 to-neutral-950",
        label: "Dreads Drop Fade",
        tag: "DESIGNS",
        category: "designs",
        position: "center top",
    },
    {
        id: 2,
        image: "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.53.jpeg",
        imagePlaceholderClass: "from-amber-900/50 via-stone-900 to-neutral-950",
        label: "Kid's Clean Fade",
        tag: "KIDS",
        category: "kids",
        position: "center top",
    },
    {
        id: 3,
        image: "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.53%20%281%29.jpeg",
        imagePlaceholderClass: "from-slate-800 via-slate-950 to-neutral-950",
        label: "Before & After Taper",
        tag: "BEFORE & AFTER",
        category: "beforeafter",
        position: "center center",
        wide: true,
    },
    {
        id: 4,
        image: "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.51.jpeg",
        imagePlaceholderClass: "from-yellow-900/40 via-neutral-900 to-neutral-950",
        label: "Waves Fade + Design",
        tag: "FADES",
        category: "fades",
        position: "center top",
    },
    {
        id: 5,
        image: "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.52%20%281%29.jpeg",
        imagePlaceholderClass: "from-stone-800 via-stone-950 to-neutral-950",
        label: "Braided Crown Fade",
        tag: "DESIGNS",
        category: "designs",
        position: "center center",
    },
    {
        id: 6,
        image: "/uploads/WhatsApp%20Image%202026-07-01%20at%2014.33.52%20%282%29.jpeg",
        imagePlaceholderClass: "from-neutral-800 via-neutral-900 to-neutral-950",
        label: "Burst Fade Twists",
        tag: "FADES",
        category: "fades",
        position: "center center",
    },
]

export const GALLERY_FILTERS: { value: "all" | GalleryCategory; label: string }[] = [
    { value: "all", label: "All Work" },
    { value: "fades", label: "Fades" },
    { value: "designs", label: "Designs & Braids" },
    { value: "beforeafter", label: "Before & After" },
    { value: "kids", label: "Kids" },
]
