import { cn } from '@/lib/utils'
import h1 from '@/assets/hairstyles/hairstyle-1-mini-twists.png'
import h2 from '@/assets/hairstyles/hairstyle-2-cornrows.png'
import h3 from '@/assets/hairstyles/hairstyle-3-curly-fade.png'
import h4 from '@/assets/hairstyles/hairstyle-4-low-tape.png'
import h5 from '@/assets/hairstyles/hairstyle-5-high-top.png'
import h6 from '@/assets/hairstyles/hairstyle-6-bald-beard.png'

export interface TryOnStyle {
    id: string
    name: string
    src: string
    anchor: 'hair' | 'beard'
    widthScale: number
    offsetY: number
}

export const TRY_ON_STYLES: TryOnStyle[] = [
    { id: 'mini-twists', name: 'Mini Twists Fade', src: h1, anchor: 'hair', widthScale: 1.5, offsetY: 0.88 },
    { id: 'cornrows', name: 'Cornrows Fade', src: h2, anchor: 'hair', widthScale: 1.5, offsetY: 0.88 },
    { id: 'curly-fade', name: 'Curly Fade', src: h3, anchor: 'hair', widthScale: 1.5, offsetY: 0.88 },
    { id: 'low-tape', name: 'Low Tape Fade', src: h4, anchor: 'hair', widthScale: 1.5, offsetY: 0.88 },
    { id: 'high-top', name: 'High Top Taper', src: h5, anchor: 'hair', widthScale: 1.5, offsetY: 0.88 },
    { id: 'bald-beard', name: 'Bald + Beard', src: h6, anchor: 'beard', widthScale: 1.2, offsetY: 0.93 },
]

export function StyleSelector({ selectedId, onSelect }: { selectedId: string; onSelect: (style: TryOnStyle) => void }) {
    return (
        <div className="grid grid-cols-3 gap-3">
            {TRY_ON_STYLES.map((style) => (
                <div
                    key={style.id}
                    onClick={() => onSelect(style)}
                    className={cn(
                        "relative aspect-[3/4] cursor-pointer overflow-hidden rounded-lg border-2",
                        selectedId === style.id ? "border-primary" : "border-transparent",
                    )}
                >
                    <img
                        src={style.src}
                        alt={style.name}
                        loading="lazy"
                        className="block h-full w-full object-cover object-top"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2 pb-2 pt-3">
                        <p className="text-center text-[0.7rem] font-semibold text-white">{style.name}</p>
                    </div>
                </div>
            ))}
        </div>
    )
}
