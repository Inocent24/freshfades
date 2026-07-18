import { useState } from "react"
import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { ShopHeader, type ShopFilter } from "@/components/shop/ShopHeader"
import { ProductGrid } from "@/components/shop/ProductGrid"
import { ProductPhotoShowcase } from "@/components/shop/ProductPhotoShowcase"
import { CartDrawer, type CartItem } from "@/components/shop/CartDrawer"
import { CheckoutFlow } from "@/components/checkout/CheckoutFlow"
import { PRODUCTS, type Product } from "@/constants/products"

export default function ShopPage() {
    const [search, setSearch] = useState("")
    const [filter, setFilter] = useState<ShopFilter>("all")
    const [cart, setCart] = useState<CartItem[]>([])
    const [cartOpen, setCartOpen] = useState(false)
    const [checkoutOpen, setCheckoutOpen] = useState(false)

    const query = search.trim().toLowerCase()
    const products = PRODUCTS.filter(
        (product) =>
            (filter === "all" || product.category === filter) &&
            (!query || `${product.name} ${product.description}`.toLowerCase().includes(query)),
    )
    const categoryIsEmpty = filter !== "all" && !PRODUCTS.some((product) => product.category === filter)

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
        <div className="dark min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    <ShopHeader
                        search={search}
                        onSearchChange={setSearch}
                        filter={filter}
                        onFilterChange={setFilter}
                        resultCount={products.length}
                        cartCount={cart.reduce((total, item) => total + item.qty, 0)}
                        onOpenCart={() => setCartOpen(true)}
                    />
                    <ProductGrid
                        products={products}
                        onAdd={addToCart}
                        onClearSearch={() => {
                            setSearch("")
                            setFilter("all")
                        }}
                        categoryIsEmpty={categoryIsEmpty}
                    />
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
