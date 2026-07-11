import { cn } from "@/lib/utils"
import { PRODUCT_FILTERS, type ProductCategory } from "@/constants/products"

export type ShopFilter = "all" | ProductCategory

/** Shop hero: title, cart button, search bar and category filters. */
export function ShopHeader({
    search,
    onSearchChange,
    filter,
    onFilterChange,
    resultCount,
    cartCount,
    onOpenCart,
}: {
    search: string
    onSearchChange: (value: string) => void
    filter: ShopFilter
    onFilterChange: (value: ShopFilter) => void
    resultCount: number
    cartCount: number
    onOpenCart: () => void
}) {
    return (
        <section className="bg-background px-12 pb-14 pt-[72px] max-md:px-6">
            <div className="mx-auto max-w-[1100px]">
                <p className="mb-3.5 text-[10px] font-semibold tracking-[3.5px] text-primary">THE FRESHFADES SHOP</p>
                <div className="mb-8 flex flex-wrap items-start justify-between gap-6">
                    <div>
                        <h1 className="mb-3 font-serif text-[clamp(34px,5vw,58px)] leading-[1.1] text-foreground">
                            Grooming Essentials
                        </h1>
                        <p className="max-w-[440px] text-[15px] leading-[1.7] text-muted-foreground">
                            The same premium products our barbers use in the chair — now yours to take home.
                        </p>
                    </div>
                    <button
                        title="Open cart"
                        aria-label="Open cart"
                        onClick={onOpenCart}
                        className="relative flex h-[54px] w-[54px] shrink-0 cursor-pointer items-center justify-center rounded-full border border-primary/45 bg-white/5 hover:brightness-110"
                    >
                        <svg width="21" height="21" viewBox="0 0 20 20" fill="none">
                            <path d="M3 4h2l2 9h8l2-6H6" className="stroke-primary" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                            <circle cx="8" cy="16.5" r="1.4" className="fill-primary" />
                            <circle cx="14" cy="16.5" r="1.4" className="fill-primary" />
                        </svg>
                        {cartCount > 0 && (
                            <span className="absolute -right-[5px] -top-[5px] flex h-[21px] min-w-[21px] items-center justify-center rounded-full bg-primary px-[5px] text-[11px] font-bold text-primary-foreground">
                                {cartCount}
                            </span>
                        )}
                    </button>
                </div>

                <div className="mb-7 flex max-w-[620px] items-center gap-3 rounded-full border border-white/[0.13] bg-white/5 py-1.5 pl-6 pr-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.25)]">
                    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="shrink-0">
                        <circle cx="8" cy="8" r="6" className="stroke-primary" strokeWidth="1.6" />
                        <line x1="12.5" y1="12.5" x2="16.5" y2="16.5" className="stroke-primary" strokeWidth="1.6" strokeLinecap="round" />
                    </svg>
                    <input
                        value={search}
                        onChange={(event) => onSearchChange(event.target.value)}
                        placeholder="Search pomade, beard oil, clippers…"
                        className="min-w-0 flex-1 border-none bg-transparent py-2.5 font-sans text-[15px] text-foreground outline-none placeholder:text-muted-foreground/60"
                    />
                    <button className="shrink-0 cursor-pointer rounded-full bg-primary px-7 py-[13px] font-sans text-xs font-bold tracking-[1.5px] text-primary-foreground hover:brightness-110">
                        SEARCH
                    </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-2">
                        {PRODUCT_FILTERS.map((item) => (
                            <button
                                key={item.value}
                                onClick={() => onFilterChange(item.value)}
                                className={cn(
                                    "cursor-pointer rounded-full px-[22px] py-2.5 font-sans text-[13px] transition-all duration-200",
                                    filter === item.value
                                        ? "border border-primary bg-primary font-semibold text-primary-foreground"
                                        : "border border-white/[0.12] bg-white/[0.045] font-medium text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {item.label}
                            </button>
                        ))}
                    </div>
                    <p className="text-xs tracking-[0.5px] text-muted-foreground/60">
                        {resultCount} {resultCount === 1 ? "PRODUCT" : "PRODUCTS"}
                    </p>
                </div>
            </div>
        </section>
    )
}
