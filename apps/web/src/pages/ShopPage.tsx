import { useEffect, useState } from "react"
import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { ShopHeader, type ShopFilter } from "@/components/shop/ShopHeader"
import { ProductGrid } from "@/components/shop/ProductGrid"
import { ProductPhotoShowcase } from "@/components/shop/ProductPhotoShowcase"
import { CartDrawer, type CartItem } from "@/components/shop/CartDrawer"
import { CheckoutFlow } from "@/components/checkout/CheckoutFlow"
import { SHOP_CATEGORIES, type Product } from "@/constants/products"
import { fetchShopProducts } from "@/lib/shop"
import { ApiRequestError } from "@/lib/api"

export default function ShopPage() {
    const [search, setSearch] = useState("")
    const [filter, setFilter] = useState<ShopFilter>("all")
    const [cart, setCart] = useState<CartItem[]>([])
    const [cartOpen, setCartOpen] = useState(false)
    const [checkoutOpen, setCheckoutOpen] = useState(false)

    // Live catalog from the API — the same inventory table that prices orders.
    const [allProducts, setAllProducts] = useState<Product[] | null>(null)
    const [loadError, setLoadError] = useState<string | null>(null)
    const [reloadKey, setReloadKey] = useState(0)

    useEffect(() => {
        let cancelled = false
        setLoadError(null)
        fetchShopProducts()
            .then((products) => {
                if (!cancelled) setAllProducts(products)
            })
            .catch((err: unknown) => {
                if (!cancelled) {
                    setLoadError(err instanceof ApiRequestError ? err.message : "Could not load products — please try again.")
                }
            })
        return () => {
            cancelled = true
        }
    }, [reloadKey])

    const query = search.trim().toLowerCase()
    const products = (allProducts ?? []).filter(
        (product) =>
            (filter === "all" || product.category === filter) &&
            (!query || `${product.name} ${product.description}`.toLowerCase().includes(query)),
    )
    const categoryIsEmpty =
        filter !== "all" && !(allProducts ?? []).some((product) => product.category === filter)

    const filters = [
        { value: "all" as ShopFilter, label: "All" },
        ...SHOP_CATEGORIES.map((category) => ({ value: category as ShopFilter, label: category })),
    ]

    const addToCart = (product: Product) => {
        setCart((items) => {
            const existing = items.find((item) => item.product.name === product.name)
            if (existing) {
                return items.map((item) =>
                    item.product.name === product.name ? { ...item, qty: item.qty + 1 } : item,
                )
            }
            return [...items, { product, qty: 1 }]
        })
    }

    const removeFromCart = (product: Product) => {
        setCart((items) => items.filter((item) => item.product.name !== product.name))
    }

    return (
        <div className="ff-landing min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    <ShopHeader
                        search={search}
                        onSearchChange={setSearch}
                        filter={filter}
                        onFilterChange={setFilter}
                        filters={filters}
                        resultCount={products.length}
                        cartCount={cart.reduce((total, item) => total + item.qty, 0)}
                        onOpenCart={() => setCartOpen(true)}
                    />
                    {loadError ? (
                        <section className="bg-background px-12 pb-20 pt-7 max-md:px-6">
                            <div className="mx-auto max-w-[1100px] rounded-[20px] border-2 border-dashed border-ff-ink/40 px-6 py-[72px] text-center">
                                <p className="mb-2.5 font-condensed text-3xl uppercase leading-[0.92] text-foreground">Couldn't load products</p>
                                <p className="mb-6 text-sm text-muted-foreground">{loadError}</p>
                                <button
                                    onClick={() => setReloadKey((key) => key + 1)}
                                    className="min-h-[44px] cursor-pointer rounded-[14px] border-2 border-ff-ink bg-ff-teal px-[26px] py-3 font-condensed text-base uppercase tracking-[0.06em] text-ff-ink transition-transform duration-150 hover:-translate-y-0.5"
                                >
                                    TRY AGAIN
                                </button>
                            </div>
                        </section>
                    ) : allProducts === null ? (
                        <section className="bg-background px-12 pb-20 pt-7 max-md:px-6">
                            <div className="mx-auto grid max-w-[1100px] grid-cols-[repeat(auto-fill,minmax(255px,1fr))] gap-6">
                                {Array.from({ length: 6 }).map((_, index) => (
                                    <div key={index} className="h-[340px] animate-pulse rounded-[20px] bg-ff-ink/10" />
                                ))}
                            </div>
                        </section>
                    ) : (
                        <ProductGrid
                            products={products}
                            onAdd={addToCart}
                            onClearSearch={() => {
                                setSearch("")
                                setFilter("all")
                            }}
                            categoryIsEmpty={categoryIsEmpty}
                        />
                    )}
                    <ProductPhotoShowcase />
                </motion.div>
            </main>
            <Footer />
            <CartDrawer
                open={cartOpen}
                items={cart}
                onClose={() => setCartOpen(false)}
                onRemove={removeFromCart}
                onCheckout={() => {
                    setCartOpen(false)
                    setCheckoutOpen(true)
                }}
            />
            <CheckoutFlow
                open={checkoutOpen}
                items={cart}
                onClose={() => setCheckoutOpen(false)}
                onSuccess={() => setCart([])}
            />
        </div>
    )
}
