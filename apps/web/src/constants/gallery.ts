export type GalleryCategory = "fades" | "designs" | "before-after"

export const GALLERY_FILTERS: { value: "all" | GalleryCategory; label: string }[] = [
    { value: "all", label: "All" },
    { value: "fades", label: "Fades" },
    { value: "designs", label: "Designs" },
    { value: "before-after", label: "Before & After" },
]
