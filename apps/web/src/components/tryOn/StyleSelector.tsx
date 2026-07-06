import { cn } from "@/lib/utils"
import fadeSvg from "@/assets/tryOn/fade.svg"
import haircutSvg from "@/assets/tryOn/haircut.svg"
import locRetwistSvg from "@/assets/tryOn/loc-retwist.svg"
import beardTrimSvg from "@/assets/tryOn/beard-trim.svg"

export interface TryOnStyle {
    id: string
    name: string
    src: string
    /** Where the overlay anchors on the face. */
    anchor: "hair" | "beard"
    /** Overlay width as a multiple of temple-to-temple face width. */
    widthScale: number
    /** Overlay art height/width ratio (from the SVG viewBox). */
    aspect: number
    /** Fraction of overlay height drawn ABOVE the anchor point. */
    offsetY: number
}

export const TRY_ON_STYLES: TryOnStyle[] = [
    { id: "fade", name: "Fade", src: fadeSvg, anchor: "hair", widthScale: 1.5, aspect: 0.6, offsetY: 0.88 },
    { id: "haircut", name: "Haircut", src: haircutSvg, anchor: "hair", widthScale: 1.55, aspect: 0.65, offsetY: 0.9 },
    { id: "loc-retwist", name: "Loc Retwist", src: locRetwistSvg, anchor: "hair", widthScale: 1.6, aspect: 0.85, offsetY: 0.62 },
    { id: "beard-trim", name: "Beard Trim", src: beardTrimSvg, anchor: "beard", widthScale: 1.15, aspect: 0.7, offsetY: 0.72 },
]

export function StyleSelector({ selectedId, onSelect }: { selectedId: string; onSelect: (style: TryOnStyle) => void }) {
    return (
        <div className="flex gap-3 overflow-x-auto pb-2 [-webkit-overflow-scrolling:touch]">
            {TRY_ON_STYLES.map((style) => {
                const selected = style.id === selectedId
                return (
                    <button
                        key={style.id}
                        type="button"
                        onClick={() => onSelect(style)}
                        className={cn(
                            "shrink-0 cursor-pointer rounded-xl border px-4 py-3 text-center transition-colors duration-150",
                            selected
                                ? "border-primary bg-primary/[0.08] text-primary"
                                : "border-white/[0.09] text-muted-foreground hover:border-white/[0.18]",
                        )}
                    >
                        <div className="mx-auto mb-2 flex h-16 w-16 items-center justify-center rounded-lg bg-white/[0.04]">
                            <img src={style.src} alt="" className="h-10 w-10 object-contain" />
                        </div>
                        <p className="text-[10px] font-bold tracking-wide">{style.name}</p>
                    </button>
                )
            })}
        </div>
    )
}
