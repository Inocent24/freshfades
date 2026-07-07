import type { Branch } from "@/constants/branches"
import type { ProductOrder } from "@/lib/orders"

function DetailRow({ label, value, gold = false, last = false }: { label: string; value: string; gold?: boolean; last?: boolean }) {
    return (
        <div className={`flex justify-between ${!last ? "border-b border-white/[0.06] pb-3" : ""}`}>
            <span className="text-[13px] text-muted-foreground/60">{label}</span>
            <span className={gold ? "text-[13px] font-semibold text-primary" : "text-[13px] font-medium text-foreground"}>
                {value}
            </span>
        </div>
    )
}

export function OrderConfirmation({
    order,
    branch,
    onClose,
}: {
    order: ProductOrder
    branch: Branch
    onClose: () => void
}) {
    const collectionLabel = new Date(order.collectionTime).toLocaleString("en-GB", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
    })

    return (
        <section className="min-h-[400px] bg-card px-12 py-20 text-center max-md:px-6">
            <div className="mx-auto max-w-[480px]">
                <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-full border-2 border-green-500 bg-green-500/10">
                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                        <path d="M6 14L11 19L22 9" className="stroke-green-500" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </div>
                <h2 className="mb-1.5 font-serif text-[34px] text-foreground">Reservation Confirmed!</h2>
                <p className="mb-7 font-serif text-[17px] italic text-primary">
                    We'll have it ready for you — see you soon!
                </p>

                <div className="mb-5 flex items-center gap-3.5 rounded-[10px] border border-primary/30 bg-gradient-to-br from-primary/[0.12] to-primary/5 px-5 py-4">
                    <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-primary">
                        <span className="text-base font-bold text-primary-foreground">#</span>
                    </div>
                    <div className="flex-1 text-left">
                        <p className="mb-0.5 text-xs font-bold tracking-[0.5px] text-primary">ORDER REFERENCE</p>
                        <p className="text-[22px] font-bold tabular-nums text-foreground">#{order.id}</p>
                    </div>
                </div>

                <div className="mb-7 rounded-xl border border-white/[0.08] bg-white/[0.03] p-[22px] text-left">
                    <div className="flex flex-col gap-3">
                        <DetailRow label="Branch" value={branch.name} />
                        <DetailRow label="Address" value={branch.address.join(", ")} />
                        <DetailRow label="Collection Time" value={collectionLabel} />
                        {order.items.map((item) => (
                            <DetailRow
                                key={item.name}
                                label={`${item.quantity} × ${item.name}`}
                                value={`MK${(item.unitPrice * item.quantity).toLocaleString()}`}
                            />
                        ))}
                        <DetailRow label="Total" value={`MK${order.totalAmount.toLocaleString()}`} gold last />
                    </div>
                </div>

                <p className="mx-auto mb-9 max-w-[360px] text-sm leading-[1.7] text-muted-foreground/60">
                    Bring your order reference when you come to collect — come fresh, leave fresher.
                </p>
                <button
                    onClick={onClose}
                    className="cursor-pointer rounded-[4px] bg-primary px-11 py-3.5 text-xs font-bold tracking-[2px] text-primary-foreground hover:brightness-110 active:brightness-90"
                >
                    BACK TO SHOP
                </button>
            </div>
        </section>
    )
}
