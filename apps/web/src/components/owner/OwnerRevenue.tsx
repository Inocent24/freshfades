import { useMemo } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { BRANCHES } from "@/constants/branches"
import {
    PAYMENT_METHODS,
    isThisMonth,
    isThisWeek,
    isToday,
    loadAllPayments,
    sumAmount,
} from "@/lib/payments"

const METHOD_BAR_CLASS: Record<string, string> = {
    Mpamba: "bg-green-500",
    "Airtel Money": "bg-red-500",
    "Bank Transfer": "bg-blue-500",
    Cash: "bg-primary",
}

export function OwnerRevenue({ monthLabel }: { monthLabel: string }) {
    // Real recorded payments across all branches (written by branch managers).
    const payments = useMemo(() => loadAllPayments(), [])
    const monthPayments = payments.filter((payment) => isThisMonth(payment.timestamp))
    const productPayments = payments.filter((payment) => payment.type === "product")

    const summary = [
        { label: "REVENUE TODAY", value: formatMk(sumAmount(payments.filter((p) => isToday(p.timestamp)))), note: "services + product sales" },
        { label: "THIS WEEK", value: formatMk(sumAmount(payments.filter((p) => isThisWeek(p.timestamp)))), note: "from recorded payments" },
        { label: "THIS MONTH", value: formatMk(sumAmount(monthPayments)), note: `${monthPayments.length} ${monthPayments.length === 1 ? "payment" : "payments"} recorded` },
        {
            label: "PRODUCT SALES",
            value: formatMk(sumAmount(productPayments.filter((p) => isToday(p.timestamp)))),
            note: `${formatMk(sumAmount(productPayments.filter((p) => isThisWeek(p.timestamp))))} this week · ${formatMk(sumAmount(productPayments.filter((p) => isThisMonth(p.timestamp))))} this month`,
        },
    ]

    const branchTotals = BRANCHES.map((branch) => {
        const branchPayments = monthPayments.filter((payment) => payment.branchId === branch.id)
        const total = sumAmount(branchPayments)
        return {
            name: branch.name,
            total,
            count: branchPayments.length,
            avg: branchPayments.length > 0 ? Math.round(total / branchPayments.length) : 0,
        }
    }).sort((a, b) => b.total - a.total)
    const maxBranchTotal = Math.max(1, ...branchTotals.map((branch) => branch.total))
    const branchBarClasses = ["bg-primary", "bg-primary/60", "bg-border"]

    const methodTotals = PAYMENT_METHODS.map((method) => ({
        method,
        total: sumAmount(monthPayments.filter((payment) => payment.method === method)),
        count: monthPayments.filter((payment) => payment.method === method).length,
    }))
    const monthTotal = Math.max(1, sumAmount(monthPayments))

    return (
        <div>
            {/* Daily / weekly / monthly totals from recorded payments */}
            <div className="mb-[18px] grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
                {summary.map((item) => (
                    <Card key={item.label} className="p-5">
                        <p className="mb-2.5 text-[11px] font-semibold tracking-[0.5px] text-muted-foreground">{item.label}</p>
                        <p className="font-serif text-[26px] font-bold tabular-nums text-foreground">{item.value}</p>
                        <p className="mt-1.5 text-[11px] text-muted-foreground">{item.note}</p>
                    </Card>
                ))}
            </div>

            {payments.length === 0 && (
                <Card className="mb-[18px] px-5 py-4">
                    <p className="text-[13px] text-muted-foreground">
                        No payments recorded yet — branch managers record each payment under{" "}
                        <span className="font-semibold text-foreground">Record Payment</span> in their dashboard.
                    </p>
                </Card>
            )}

            <div className="grid grid-cols-[3fr_2fr] gap-4 max-md:grid-cols-1">
                {/* Branch revenue comparison */}
                <Card className="p-6">
                    <h3 className="mb-1 font-sans text-sm font-bold text-foreground">All-Branch Revenue — {monthLabel}</h3>
                    <p className="mb-6 text-[11px] text-muted-foreground">Recorded payments across all {BRANCHES.length} locations</p>
                    <div className="flex flex-col gap-[18px]">
                        {branchTotals.map((branch, index) => (
                            <div key={branch.name}>
                                <div className="mb-[7px] flex justify-between">
                                    <span className="text-[13px] font-semibold text-foreground">{branch.name}</span>
                                    <span className="text-[13px] font-bold tabular-nums text-foreground">{formatMk(branch.total)}</span>
                                </div>
                                <div className="h-2.5 overflow-hidden rounded-[5px] bg-muted">
                                    <div
                                        className={cn("h-full rounded-[5px]", branchBarClasses[index % branchBarClasses.length])}
                                        style={{ width: `${Math.round((branch.total / maxBranchTotal) * 100)}%` }}
                                    />
                                </div>
                                <p className="mt-[5px] text-[11px] text-muted-foreground">
                                    {branch.count} {branch.count === 1 ? "payment" : "payments"}
                                    {branch.count > 0 && <> · avg {formatMk(branch.avg)}/visit</>}
                                </p>
                            </div>
                        ))}
                    </div>
                </Card>

                {/* Payment method breakdown */}
                <Card className="p-6">
                    <h3 className="mb-1 font-sans text-sm font-bold text-foreground">Payment Methods — {monthLabel}</h3>
                    <p className="mb-6 text-[11px] text-muted-foreground">Mpamba vs Airtel vs Bank vs Cash</p>
                    <div className="flex flex-col gap-[18px]">
                        {methodTotals.map((entry) => {
                            const pct = Math.round((entry.total / monthTotal) * 100)
                            return (
                                <div key={entry.method}>
                                    <div className="mb-[7px] flex justify-between">
                                        <span className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                                            <span className={cn("h-2.5 w-2.5 rounded-[3px]", METHOD_BAR_CLASS[entry.method])} />
                                            {entry.method}
                                        </span>
                                        <span className="text-[13px] font-bold tabular-nums text-foreground">{formatMk(entry.total)}</span>
                                    </div>
                                    <div className="h-2.5 overflow-hidden rounded-[5px] bg-muted">
                                        <div
                                            className={cn("h-full rounded-[5px]", METHOD_BAR_CLASS[entry.method])}
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                    <p className="mt-[5px] text-[11px] text-muted-foreground">
                                        {pct}% of revenue · {entry.count} {entry.count === 1 ? "payment" : "payments"}
                                    </p>
                                </div>
                            )
                        })}
                    </div>
                </Card>
            </div>
        </div>
    )
}
