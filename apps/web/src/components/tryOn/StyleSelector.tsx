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
                        "relative aspect-[3/4] cursor-pointer overflow-hidden rounded-none border-2",
                        selectedId === style.id ? "border-ff-ink" : "border-transparent",
                    )}
                >
                    <img
                        src={style.src}
                        alt={style.name}
                        loading="lazy"
                        className="block h-full w-full object-cover object-top"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-ff-ink/70 px-2 py-2">
                        <p className="text-center text-[13px] font-semibold text-white">{style.name}</p>
                    </div>
                </div>
            ))}
        </div>
    )
}
