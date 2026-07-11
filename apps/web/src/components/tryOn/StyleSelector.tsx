import { cn } from "@/lib/utils"
import { TRY_ON_STYLES, type TryOnStyle } from "@/components/tryOn/styles"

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
