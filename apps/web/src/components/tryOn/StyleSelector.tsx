import { cn } from "@/lib/utils"
import { TRY_ON_STYLES, type TryOnStyle } from "@/components/tryOn/styles"

export function StyleSelector({ selectedId, onSelect }: { selectedId: string; onSelect: (style: TryOnStyle) => void }) {
    return (
        <div className="grid grid-cols-3 gap-3">
            {TRY_ON_STYLES.map((style, index) => (
                <button
                    key={style.id}
                    type="button"
                    onClick={() => onSelect(style)}
                    aria-pressed={selectedId === style.id}
                    style={{ animationDelay: `${250 + index * 70}ms` }}
                    className={cn(
                        "group relative aspect-[3/4] cursor-pointer overflow-hidden rounded-[20px] border-2 p-0 transition-transform duration-200 hover:-translate-y-1 active:translate-y-0 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 motion-safe:duration-700 motion-safe:fill-mode-both",
                        selectedId === style.id ? "border-ff-ink" : "border-transparent",
                    )}
                >
                    <img
                        src={style.src}
                        alt=""
                        loading="lazy"
                        className="block h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <span className="absolute inset-x-0 bottom-0 bg-ff-ink/70 px-2 py-2 text-center text-[13px] font-semibold text-white">{style.name}</span>
                </button>
            ))}
        </div>
    )
}
