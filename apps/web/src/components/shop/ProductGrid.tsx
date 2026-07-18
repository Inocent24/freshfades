import { type Product } from "@/constants/products"
import { assetUrl } from "@/lib/api"

function ProductCard({ product, onAdd }: { product: Product; onAdd: () => void }) {
    return (
        <div className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.035] transition-all duration-[250ms] hover:-translate-y-[5px] hover:border-primary/35 hover:shadow-[0_20px_48px_rgba(0,0,0,0.5)]">
            <div className="relative flex aspect-[5/4] items-center justify-center overflow-hidden bg-gradient-to-br from-stone-900 via-stone-800/80 to-stone-900">
                {product.badge && product.inStock && (
                    <span className="absolute left-3.5 top-3.5 z-10 rounded-full bg-primary px-[11px] py-[5px] text-[9px] font-bold tracking-[1px] text-primary-foreground">
                        {product.badge}
                    </span>
                )}
                {!product.inStock && (
                    <span className="absolute left-3.5 top-3.5 z-10 rounded-full bg-white/10 px-[11px] py-[5px] text-[9px] font-bold tracking-[1px] text-muted-foreground">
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
                    <div className="flex h-[76px] w-[76px] items-center justify-center rounded-full border border-primary/[0.14] bg-primary/[0.07]">
                        <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
                            <circle cx="13" cy="13" r="9" className="stroke-primary" strokeWidth="1" opacity=".4" />
                            <circle cx="13" cy="13" r="4" className="stroke-primary" strokeWidth="1" opacity=".3" />
                            <circle cx="13" cy="13" r="12" className="stroke-primary" strokeWidth=".5" strokeDasharray="2 3" opacity=".2" />
                        </svg>
                    </div>
                )}
            </div>
            <div className="flex flex-1 flex-col px-[22px] pb-[22px] pt-5">
                <h3 className="mb-[18px] flex-1 font-serif text-[19px] leading-[1.35] text-foreground">{product.name}</h3>
                <div className="flex items-center justify-between border-t border-white/[0.07] pt-4">
                    <span className="text-[19px] font-semibold tabular-nums text-primary">{product.price}</span>
                    <button
                        title={product.inStock ? "Add to cart" : "Out of stock"}
                        aria-label={product.inStock ? "Add to cart" : "Out of stock"}
                        onClick={onAdd}
                        disabled={!product.inStock}
                        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-none bg-primary transition-transform duration-200 hover:scale-[1.08] disabled:cursor-default disabled:bg-white/10 disabled:hover:scale-100"
                    >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                            <line x1="8" y1="2" x2="8" y2="14" className="stroke-primary-foreground" strokeWidth="2" strokeLinecap="round" />
                            <line x1="2" y1="8" x2="14" y2="8" className="stroke-primary-foreground" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    )
}

export function ProductGrid({
    products,
    onAdd,
    onClearSearch,
    categoryIsEmpty,
}: {
    products: Product[]
    onAdd: (product: Product) => void
    onClearSearch: () => void
    categoryIsEmpty: boolean
}) {
    return (
        <section className="bg-background px-12 pb-20 pt-7 max-md:px-6">
            {products.length > 0 ? (
                <div className="mx-auto grid max-w-[1100px] grid-cols-[repeat(auto-fill,minmax(255px,1fr))] gap-6">
                    {products.map((product) => (
                        <ProductCard key={product.name} product={product} onAdd={() => onAdd(product)} />
                    ))}
                </div>
            ) : categoryIsEmpty ? (
                <div className="mx-auto max-w-[1100px] rounded-2xl border border-dashed border-white/[0.12] px-6 py-[72px] text-center">
                    <p className="mb-2.5 font-serif text-2xl text-foreground">Coming Soon</p>
                    <p className="mb-6 text-sm text-muted-foreground">New products in this category are launching shortly — check back soon.</p>
                </div>
            ) : (
                <div className="mx-auto max-w-[1100px] rounded-2xl border border-dashed border-white/[0.12] px-6 py-[72px] text-center">
                    <p className="mb-2.5 font-serif text-2xl text-foreground">No products found</p>
                    <p className="mb-6 text-sm text-muted-foreground">Try a different keyword or browse all categories.</p>
                    <button
                        onClick={onClearSearch}
                        className="cursor-pointer rounded-full border border-primary bg-transparent px-[26px] py-3 font-sans text-xs font-semibold tracking-[1.5px] text-primary hover:brightness-110"
                    >
                        CLEAR SEARCH
                    </button>
                </div>
            )}
        </section>
    )
}
