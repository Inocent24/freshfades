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
                        className="fixed inset-0 z-[1100] bg-black/65"
                    />
                    <motion.div
                        initial={{ x: "100%" }}
                        animate={{ x: 0 }}
                        exit={{ x: "100%" }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                        className="fixed bottom-0 right-0 top-0 z-[1101] flex w-[min(400px,92vw)] flex-col border-l border-primary/[0.22] bg-popover shadow-[-24px_0_60px_rgba(0,0,0,0.5)]"
                    >
                        <div className="flex items-center justify-between border-b border-white/[0.08] px-[26px] py-6">
                            <div className="flex items-baseline gap-2.5">
                                <h2 className="font-serif text-[22px] text-foreground">Your Cart</h2>
                                <span className="text-xs font-semibold text-primary">{count}</span>
                            </div>
                            <button
                                title="Close cart"
                                aria-label="Close cart"
                                onClick={onClose}
                                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/5 text-base leading-none text-muted-foreground hover:text-foreground"
                            >
                                ✕
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto px-[26px] py-2">
                            {items.length === 0 && (
                                <div className="px-3 py-14 text-center">
                                    <p className="mb-2 font-serif text-lg text-foreground">Your cart is empty</p>
                                    <p className="text-[13px] text-muted-foreground">Tap the gold + on any product to add it.</p>
                                </div>
                            )}
                            {items.map((item) => (
                                <div
                                    key={item.product.name}
                                    className="flex items-center justify-between gap-3.5 border-b border-white/[0.06] py-4"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="mb-1 text-sm font-medium text-foreground">{item.product.name}</p>
                                        <p className="text-xs tabular-nums text-muted-foreground/80">
                                            {item.qty} × {item.product.price}
                                        </p>
                                    </div>
                                    <span className="shrink-0 text-sm font-semibold tabular-nums text-primary">
                                        MK{(priceToNumber(item.product.price) * item.qty).toLocaleString()}
                                    </span>
                                    <button
                                        title="Remove from cart"
                                        aria-label="Remove from cart"
                                        onClick={() => onRemove(item.product)}
                                        className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/[0.14] bg-transparent text-[13px] leading-none text-muted-foreground hover:text-foreground"
                                    >
                                        ✕
                                    </button>
                                </div>
                            ))}
                        </div>

                        {items.length > 0 && (
                            <div className="border-t border-white/[0.08] px-[26px] pb-[26px] pt-[22px]">
                                <div className="mb-4 flex items-center justify-between">
                                    <span className="text-xs tracking-[2px] text-muted-foreground">TOTAL</span>
                                    <span className="text-[22px] font-semibold tabular-nums text-primary">
                                        MK{total.toLocaleString()}
                                    </span>
                                </div>
                                <button
                                    onClick={onCheckout}
                                    className="w-full cursor-pointer rounded-full border-none bg-primary p-4 font-sans text-[13px] font-bold tracking-[2px] text-primary-foreground hover:brightness-110 active:brightness-90"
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
