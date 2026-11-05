import { useState } from "react"
import { Badge, Card } from "@/components/dashboard/primitives"
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog"
import { TableRow, EmptyState } from "@/components/dashboard/table"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { toast } from "@/lib/toast"
import { ORDER_STATUS_LABEL, ORDER_STATUS_TONE, type OrderStatus, type ProductOrder } from "@/lib/orders"

const STATUS_FILTERS: { value: "all" | OrderStatus; label: string }[] = [
    { value: "all", label: "All Statuses" },
    { value: "pending", label: "Pending" },
    { value: "ready", label: "Ready for Collection" },
    { value: "collected", label: "Collected" },
    { value: "cancelled", label: "Cancelled" },
]

export function ManagerOrders({
    orders,
    onSetStatus,
}: {
    orders: ProductOrder[]
    /** Returns whether the status change succeeded — cancel confirmation only toasts on true. */
    onSetStatus: (order: ProductOrder, status: OrderStatus) => Promise<boolean>
}) {
    const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all")
    const [cancelTarget, setCancelTarget] = useState<ProductOrder | null>(null)

    const filtered = statusFilter === "all" ? orders : orders.filter((order) => order.status === statusFilter)

    const confirmCancel = async () => {
        if (!cancelTarget) return
        const ok = await onSetStatus(cancelTarget, "cancelled")
        if (ok) toast.success("Order cancelled")
        setCancelTarget(null)
    }

    return (
        <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <div>
                    <h3 className="font-sans text-sm font-bold text-foreground">Product Orders</h3>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">Customer reservations are no longer offered — historical records only.</p>
                </div>
                <select
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value as "all" | OrderStatus)}
                    className="cursor-pointer rounded-md border border-border bg-card px-3 py-[7px] text-[13px] text-foreground outline-none focus:border-primary"
                >
                    {STATUS_FILTERS.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                </select>
            </div>

            {filtered.length === 0 ? (
                <EmptyState message="No product orders yet." />
            ) : (
                <div className="flex flex-col">
                    {filtered.map((order, index) => {
                        const itemsSummary = order.items.map((item) => `${item.quantity}× ${item.name}`).join(", ")
                        const collectionLabel = new Date(order.collectionTime).toLocaleString("en-GB", {
                            day: "2-digit",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                        })
                        return (
                            <TableRow key={order.id} index={index} className="flex flex-col gap-2.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div>
                                        <p className="text-[13px] font-semibold text-foreground">{order.customerName}</p>
                                        <p className="text-[11px] text-muted-foreground">{order.customerPhone}</p>
                                    </div>
                                    <Badge tone={ORDER_STATUS_TONE[order.status]}>
                                        {ORDER_STATUS_LABEL[order.status]}
                                    </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground">{itemsSummary}</p>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="text-[11px] text-muted-foreground">
                                        Collection: <span className="font-medium text-foreground">{collectionLabel}</span>
                                    </p>
                                    <p className="text-[13px] font-bold tabular-nums text-foreground">{formatMk(order.totalAmount)}</p>
                                </div>
                                {(order.status === "pending" || order.status === "ready") && (
                                    <div className="flex gap-2 pt-1">
                                        {order.status === "pending" && (
                                            <button
                                                onClick={() => onSetStatus(order, "ready")}
                                                className="neu-btn-primary cursor-pointer rounded-xl px-3.5 py-[7px] text-[11px] font-bold"
                                            >
                                                Mark ready
                                            </button>
                                        )}
                                        {order.status === "ready" && (
                                            <button
                                                onClick={() => onSetStatus(order, "collected")}
                                                className="neu-btn-primary cursor-pointer rounded-xl px-3.5 py-[7px] text-[11px] font-bold"
                                            >
                                                Mark collected
                                            </button>
                                        )}
                                        <button
                                            onClick={() => setCancelTarget(order)}
                                            className="neu-btn cursor-pointer rounded-xl px-3.5 py-[7px] text-[11px] font-bold text-muted-foreground hover:text-red-500"
                                        >
                                            Cancel
                                        </button>
                                    </div>
                                )}
                            </TableRow>
                        )
                    })}
                </div>
            )}

            {cancelTarget && (
                <ConfirmDialog
                    title="Cancel this order?"
                    message={`Cancel ${cancelTarget.customerName}'s order (${formatMk(cancelTarget.totalAmount)})? This cannot be undone.`}
                    confirmLabel="Cancel Order"
                    destructive
                    onConfirm={() => void confirmCancel()}
                    onCancel={() => setCancelTarget(null)}
                />
            )}
        </Card>
    )
}
