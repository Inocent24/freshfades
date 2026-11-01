import { cn } from "@/lib/utils"

export type ShopFilter = string

/** Shop hero: title, cart button, search bar and category filters. */
export function ShopHeader({
    search,
    onSearchChange,
    filter,
    onFilterChange,
    filters,
    resultCount,
    cartCount,
    onOpenCart,
}: {
    search: string
    onSearchChange: (value: string) => void
    filter: ShopFilter
    onFilterChange: (value: ShopFilter) => void
    /** Category filters derived from the live catalog ("all" is always first). */
    filters: { value: ShopFilter; label: string }[]
    resultCount: number
    cartCount: number
    onOpenCart: () => void
}) {
    return (
        <section className="bg-background px-12 pb-14 pt-[72px] max-md:px-6">
            <div className="mx-auto max-w-[1100px]">
                <p className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">THE FRESHFADES SHOP</p>
                <div className="mb-8 flex flex-wrap items-start justify-between gap-6">
                    <div>
                        <h1 className="mb-3 font-condensed text-[clamp(44px,7vw,104px)] uppercase leading-[0.92] text-foreground">
                            Grooming Products
                        </h1>
                        <p className="max-w-[440px] text-[15px] leading-[1.7] text-muted-foreground">
                            Smell Good. Look Good. Feel Good.
                        </p>
                    </div>
                    <button
                        title="Open cart"
                        aria-label="Open cart"
                        onClick={onOpenCart}
                        className="relative flex h-[54px] w-[54px] shrink-0 cursor-pointer items-center justify-center rounded-[14px] border-2 border-ff-ink bg-ff-paper transition-transform duration-150 hover:-translate-y-0.5"
                    >
                        <svg width="21" height="21" viewBox="0 0 20 20" fill="none">
                            <path d="M3 4h2l2 9h8l2-6H6" className="stroke-ff-ink" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                            <circle cx="8" cy="16.5" r="1.4" className="fill-ff-ink" />
                            <circle cx="14" cy="16.5" r="1.4" className="fill-ff-ink" />
                        </svg>
                        {cartCount > 0 && (
                            <span className="absolute -right-[5px] -top-[5px] flex h-[21px] min-w-[21px] items-center justify-center rounded-full bg-ff-orange px-[5px] text-[11px] font-bold text-ff-ink">
                                {cartCount}
                            </span>
                        )}
                    </button>
                </div>

                <div className="mb-7 flex max-w-[620px] items-center gap-3 rounded-[14px] border-2 border-ff-ink/70 bg-ff-paper py-1.5 pl-6 pr-1.5 focus-within:border-ff-ink">
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="shrink-0">
                        <circle cx="8" cy="8" r="6" className="stroke-ff-ink" strokeWidth="1.6" />
                        <line x1="12.5" y1="12.5" x2="16.5" y2="16.5" className="stroke-ff-ink" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                    <input
                        value={search}
                        onChange={(event) => onSearchChange(event.target.value)}
                        placeholder="Search pomade, beard oil, clippers…"
                        className="min-w-0 flex-1 border-none bg-transparent py-2.5 font-sans text-[15px] text-foreground outline-none placeholder:text-muted-foreground"
                    />
                    <button className="min-h-[44px] shrink-0 cursor-pointer rounded-[14px] bg-ff-teal px-7 py-[13px] font-condensed text-base uppercase tracking-[0.06em] text-ff-ink transition-transform duration-150 hover:-translate-y-0.5">
                        SEARCH
                    </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-2">
                        {filters.map((item) => (
                            <button
                                key={item.value}
                                onClick={() => onFilterChange(item.value)}
                                className={cn(
                                    "min-h-[44px] cursor-pointer rounded-[14px] px-[22px] py-2.5 font-condensed text-base uppercase tracking-[0.06em] transition-colors duration-150",
                                    filter === item.value
                                        ? "border-2 border-ff-ink bg-ff-ink text-ff-beige"
                                        : "border-2 border-ff-ink/20 bg-card text-foreground hover:border-ff-ink",
                                )}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                    <p className="text-xs tracking-[0.5px] text-muted-foreground">
                        {resultCount} {resultCount === 1 ? "PRODUCT" : "PRODUCTS"}
                    </p>
                </div>
            </div>
        </section>
    )
}
