import { BackButton, CancelButton, ContinueButton } from "@/components/booking/StepControls"
import { priceToNumber } from "@/constants/products"
import type { Branch } from "@/constants/branches"
import type { CartItem } from "@/components/shop/CartDrawer"

function SummaryRow({ label, value, gold = false }: { label: string; value: string; gold?: boolean }) {
    return (
        <div className="flex justify-between">
            <span className="text-[13px] text-muted-foreground">{label}</span>
            <span className={gold ? "text-[13px] font-semibold text-primary" : "text-[13px] font-medium text-foreground"}>
                {value}
            </span>
        </div>
    )
}

export function OrderSummaryStep({
    branch,
    collectionLabel,
    customerName,
    customerPhone,
    items,
    onBack,
    onConfirm,
    submitting = false,
    error = null,
    onCancel,
}: {
    branch: Branch
    collectionLabel: string
    customerName: string
    customerPhone: string
    items: CartItem[]
    onBack: () => void
    onConfirm: () => void
    submitting?: boolean
    error?: string | null
    onCancel?: () => void
}) {
    const total = items.reduce((sum, item) => sum + priceToNumber(item.product.price) * item.qty, 0)

    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className="mb-2 font-serif text-[26px] text-foreground">Review Your Reservation</h2>
                <p className="mb-9 text-sm text-muted-foreground/60">{branch.name} · {collectionLabel}</p>

                <div className="mb-9 rounded-[10px] border border-primary/20 bg-primary/[0.06] px-[22px] py-5">
                    <p className="mb-3.5 text-[10px] font-semibold tracking-[2px] text-primary">RESERVATION SUMMARY</p>
                    <div className="mb-4 flex flex-col gap-2.5">
                        <SummaryRow label="Branch" value={branch.name} />
                        <SummaryRow label="Collection Time" value={collectionLabel} />
                        <SummaryRow label="Name" value={customerName} />
                        <SummaryRow label="Phone" value={customerPhone} />
                    </div>
                    <div className="flex flex-col gap-2 border-t border-primary/15 pt-4">
                        {items.map((item) => {
                            const unitPrice = priceToNumber(item.product.price)
                            return (
                                <div key={item.product.name} className="flex justify-between">
                                    <span className="text-[13px] text-muted-foreground">
                                        {item.qty} × {item.product.name}
                                    </span>
                                    <span className="text-[13px] font-medium text-foreground">
                                        MK{(unitPrice * item.qty).toLocaleString()}
                                    </span>
                                </div>
                            )
                        })}
                    </div>
                    <div className="mt-4 flex justify-between border-t border-primary/15 pt-4">
                        <span className="text-[13px] font-semibold text-foreground">Total</span>
                        <span className="text-[15px] font-bold text-primary">MK{total.toLocaleString()}</span>
                    </div>
                </div>

                {error && (
                    <div className="mb-6 flex items-center gap-2.5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3">
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="shrink-0">
                            <circle cx="8" cy="8" r="7" className="stroke-red-400" strokeWidth="1.5" />
                            <path d="M8 5v4M8 10.5v.5" className="stroke-red-400" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                        <p className="text-[13px] font-medium text-red-400">{error}</p>
                    </div>
                )}

                <div className="flex gap-3">
                    <BackButton onClick={onBack} />
                    <ContinueButton enabled={!submitting} onClick={onConfirm}>
                        {submitting ? "PLACING…" : "PLACE RESERVATION"}
                    </ContinueButton>
                    <CancelButton onCancel={onCancel} />
                </div>
            </div>
        </section>
    )
}
