import { AnimatePresence, motion } from "motion/react"
import { priceToNumber, type Product } from "@/constants/products"
import { useEscapeClose } from "@/lib/use-escape"

export interface CartItem {
    product: Product
    qty: number
}

export function CartDrawer({
    open,
    items,
    onClose,
    onRemove,
    onCheckout,
}: {
    open: boolean
    items: CartItem[]
    onClose: () => void
    onRemove: (product: Product) => void
    onCheckout: () => void
}) {
    useEscapeClose(onClose, open)
    const count = items.reduce((total, item) => total + item.qty, 0)
    const total = items.reduce((sum, item) => sum + priceToNumber(item.product.price) * item.qty, 0)

    return (
        <AnimatePresence>
            {open && (
                <>
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        onClick={onClose}
                        className="fixed inset-0 z-[1100] bg-ff-ink/60"
                    />
                    <motion.div
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                        className="fixed bottom-0 right-0 top-0 z-[1101] flex w-[min(400px,92vw)] flex-col border-l-2 border-ff-ink bg-ff-paper text-foreground"
                    >
                        <div className="flex items-center justify-between border-b-2 border-ff-ink px-[26px] py-6">
                            <div className="flex items-baseline gap-2.5">
                                <h2 className="font-condensed text-3xl uppercase leading-[0.92] text-foreground">Your Cart</h2>
                                <span className="text-xs font-semibold text-foreground">{count}</span>
                            </div>
                            <button
                                title="Close cart"
                                aria-label="Close cart"
                                onClick={onClose}
                                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-[14px] border-2 border-ff-ink bg-transparent text-base leading-none text-ff-ink hover:bg-ff-ink hover:text-ff-beige"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto px-[26px] py-2">
                            {items.length === 0 && (
                                <div className="px-3 py-14 text-center">
                                    <p className="mb-2 font-condensed text-2xl uppercase leading-[0.92] text-foreground">Your cart is empty</p>
                                    <p className="text-[13px] text-muted-foreground">Tap the gold + on any product to add it.</p>
                                </div>
                            )}
                            {items.map((item) => (
                                <div
                                    key={item.product.name}
                                    className="flex items-center justify-between gap-3.5 border-b border-ff-ink/15 py-4"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="mb-1 text-sm font-medium text-foreground">{item.product.name}</p>
                                        <p className="text-xs tabular-nums text-muted-foreground">
                                            {item.qty} × {item.product.price}
                                        </p>
                                    </div>
                                    <span className="shrink-0 font-condensed text-lg tabular-nums text-foreground">
                                        MK{(priceToNumber(item.product.price) * item.qty).toLocaleString()}
                                    </span>
                                    <button
                                        title="Remove from cart"
                                        aria-label="Remove from cart"
                                        onClick={() => onRemove(item.product)}
                                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[10px] border-2 border-ff-ink/70 bg-transparent text-[13px] leading-none text-ff-ink hover:bg-ff-ink hover:text-ff-beige"
                                    >
                                        ✕
                                    </button>
                                </div>
                            ))}
                        </div>

                        {items.length > 0 && (
                            <div className="border-t-2 border-ff-ink px-[26px] pb-[26px] pt-[22px]">
                                <div className="mb-4 flex items-center justify-between">
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">TOTAL</span>
                                    <span className="font-condensed text-3xl tabular-nums text-foreground">
                                        MK{total.toLocaleString()}
                                    </span>
                                </div>
                                <button
                                    onClick={onCheckout}
                                    className="min-h-[44px] w-full cursor-pointer rounded-[14px] border-none bg-ff-teal p-4 font-condensed text-lg uppercase tracking-[0.06em] text-ff-ink transition-transform duration-150 hover:-translate-y-0.5"
                                >
                                    RESERVE & COLLECT
                                </button>
                            </div>
                        )}
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    )
}
