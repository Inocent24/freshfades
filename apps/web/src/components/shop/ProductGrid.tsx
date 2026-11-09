import { type Product } from "@/constants/products"
import { assetUrl } from "@/lib/api"

/** Showcase card: photo, name, price and stock status. The shop is showcase-only — no ordering. */
function ProductCard({ product }: { product: Product }) {
    return (
        <div className="group flex flex-col overflow-hidden rounded-[20px] border-2 border-ff-ink bg-card transition-transform duration-200 hover:-translate-y-1">
            <div className="relative flex aspect-[5/4] items-center justify-center overflow-hidden bg-ff-ink/10">
                {product.badge && product.inStock && (
                    <span className="absolute left-3.5 top-3.5 z-10 rounded-full bg-ff-orange px-[11px] py-[5px] text-[11px] font-bold tracking-[1px] text-ff-ink">
                        {product.badge}
                    </span>
                )}
                {!product.inStock && (
                    <span className="absolute left-3.5 top-3.5 z-10 rounded-full bg-ff-ink px-[11px] py-[5px] text-[11px] font-bold tracking-[1px] text-ff-beige">
                        OUT OF STOCK
                    </span>
                )}
                {product.imageUrl ? (
                    <img
                        src={assetUrl(product.imageUrl)}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                ) : (
                    <div className="flex h-[76px] w-[76px] items-center justify-center rounded-[14px] border-2 border-ff-ink/20 bg-ff-paper">
                        <svg aria-hidden="true" width="26" height="26" viewBox="0 0 26 26" fill="none">
                            <circle cx="13" cy="13" r="9" className="stroke-ff-ink" strokeWidth="1" opacity=".4" />
                            <circle cx="13" cy="13" r="4" className="stroke-ff-ink" strokeWidth="1" opacity=".3" />
                            <circle cx="13" cy="13" r="12" className="stroke-ff-ink" strokeWidth=".5" strokeDasharray="2 3" opacity=".2" />
                        </svg>
                    </div>
                )}
            </div>
            <div className="flex flex-1 flex-col px-[22px] pb-[22px] pt-5">
                <h3 className="mb-[18px] flex-1 font-condensed text-2xl uppercase leading-[0.92] text-foreground">{product.name}</h3>
                <div className="flex items-center justify-between border-t-2 border-ff-ink/15 pt-4">
                    <span className="font-condensed text-2xl tabular-nums text-foreground">{product.price}</span>
                    <span className="text-xs font-medium text-muted-foreground">
                        {product.inStock ? "Available in store" : "Out of stock"}
                    </span>
                </div>
            </div>
        </div>
    )
}

export function ProductGrid({
    products,
    onClearSearch,
    categoryIsEmpty,
}: {
    products: Product[]
    onClearSearch: () => void
    categoryIsEmpty: boolean
}) {
    return (
        <section className="bg-background px-12 pb-20 pt-7 max-md:px-6">
            {products.length > 0 ? (
                <div className="mx-auto grid max-w-[1100px] grid-cols-[repeat(auto-fill,minmax(255px,1fr))] gap-6">
                    {products.map((product) => (
                        <ProductCard key={product.name} product={product} />
                    ))}
                </div>
            ) : categoryIsEmpty ? (
                <div className="mx-auto max-w-[1100px] rounded-[20px] border-2 border-dashed border-ff-ink/40 px-6 py-[72px] text-center">
                    <p className="mb-2.5 font-condensed text-3xl uppercase leading-[0.92] text-foreground">Coming Soon</p>
                    <p className="mb-6 text-sm text-muted-foreground">New products in this category are launching shortly — check back soon.</p>
                </div>
            ) : (
                <div className="mx-auto max-w-[1100px] rounded-[20px] border-2 border-dashed border-ff-ink/40 px-6 py-[72px] text-center">
                    <p className="mb-2.5 font-condensed text-3xl uppercase leading-[0.92] text-foreground">No products found</p>
                    <p className="mb-6 text-sm text-muted-foreground">Try a different keyword or browse all categories.</p>
                    <button
                        onClick={onClearSearch}
                        className="min-h-[44px] cursor-pointer rounded-[14px] border-2 border-ff-ink bg-ff-cobalt px-[26px] py-3 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-transform duration-150 hover:-translate-y-0.5"
                    >
                        CLEAR SEARCH
                    </button>
                </div>
            )}
        </section>
    )
}
