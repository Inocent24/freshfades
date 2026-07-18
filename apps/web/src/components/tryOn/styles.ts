import h1 from "@/assets/hairstyles/hairstyle-1-mini-twists.webp"
import h2 from "@/assets/hairstyles/hairstyle-2-cornrows.webp"
import h3 from "@/assets/hairstyles/hairstyle-3-curly-fade.webp"
import h4 from "@/assets/hairstyles/hairstyle-4-low-tape.webp"
import h5 from "@/assets/hairstyles/hairstyle-5-high-top.webp"
import h6 from "@/assets/hairstyles/hairstyle-6-bald-beard.webp"

export interface TryOnStyle {
    id: string
    name: string
    src: string
    anchor: "hair" | "beard"
    widthScale: number
    offsetY: number
}

export const TRY_ON_STYLES: TryOnStyle[] = [
    { id: "mini-twists", name: "Mini Twists Fade", src: h1, anchor: "hair", widthScale: 1.5, offsetY: 0.88 },
    { id: "cornrows", name: "Cornrows Fade", src: h2, anchor: "hair", widthScale: 1.5, offsetY: 0.88 },
    { id: "curly-fade", name: "Curly Fade", src: h3, anchor: "hair", widthScale: 1.5, offsetY: 0.88 },
    { id: "low-tape", name: "Low Tape Fade", src: h4, anchor: "hair", widthScale: 1.5, offsetY: 0.88 },
    { id: "high-top", name: "High Top Taper", src: h5, anchor: "hair", widthScale: 1.5, offsetY: 0.88 },
    { id: "bald-beard", name: "Bald + Beard", src: h6, anchor: "beard", widthScale: 1.2, offsetY: 0.93 },
]
