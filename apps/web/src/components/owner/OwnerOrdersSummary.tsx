import { useEffect, useState } from "react"
import { Card } from "@/components/dashboard/primitives"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { ApiRequestError } from "@/lib/api"
import { fetchOrders, type OrderStatus, type ProductOrder } from "@/lib/orders"

export function OwnerOrdersSummary() {
    const [orders, setOrders] = useState<ProductOrder[] | null>(null)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        fetchOrders()
            .then(setOrders)
            .catch((err) =>
                setError(err instanceof ApiRequestError ? err.message : "Could not load product orders."),
            )
    }, [])

    if (error) {
        return (
            <Card className="px-5 py-4">
                <p className="text-[13px] font-medium text-red-600">{error}</p>
            </Card>
        )
    }
    if (!orders) {
        return (
            <Card className="px-5 py-8 text-center">
                <p className="text-[13px] text-muted-foreground">Loading product orders…</p>
            </Card>
        )
    }

    const byStatus = (status: OrderStatus) => orders.filter((order) => order.status === status)
    const collectedRevenue = byStatus("collected").reduce((sum, order) => sum + order.totalAmount, 0)

    const cards = [
        { label: "Pending", value: byStatus("pending").length },
        { label: "Ready for collection", value: byStatus("ready").length },
        { label: "Collected", value: byStatus("collected").length },
        { label: "Cancelled", value: byStatus("cancelled").length },
    ]

    return (
        <Card className="p-6">
            <h3 className="mb-1 font-sans text-sm font-bold text-foreground">Product Orders — All Branches</h3>
            <p className="mb-1 text-[11px] text-muted-foreground">Reserved-for-collection orders across every branch</p>
            <p className="mb-6 text-[11px] text-muted-foreground">Customer reservations are no longer offered — historical records only.</p>
            <div className="mb-5 grid grid-cols-4 gap-3.5 max-md:grid-cols-2">
                {cards.map((item) => (
                    <div key={item.label} className="rounded-lg border border-border bg-muted/40 px-4 py-3.5">
                        <p className="mb-1.5 text-xs font-medium text-muted-foreground">{item.label}</p>
                        <p className="font-sans text-xl font-bold text-foreground">{item.value}</p>
                    </div>
                ))}
            </div>
            <p className="text-[13px] text-foreground">
                <span className="font-semibold text-primary">{formatMk(collectedRevenue)}</span> in revenue from collected orders
            </p>
        </Card>
    )
}
