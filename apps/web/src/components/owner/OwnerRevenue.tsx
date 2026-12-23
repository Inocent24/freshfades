import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"
import { AnimatedMoney } from "@/components/dashboard/MoneyMotion"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { TopSellersPanels } from "@/components/dashboard/TopSellers"
import { RevenueBreakdown } from "@/components/dashboard/RevenueBreakdown"
import { BRANCHES } from "@/constants/branches"
import { ApiRequestError } from "@/lib/api"
import { fetchExpenseSummary } from "@/lib/expenses"
import { todayInBlantyre } from "@/lib/bookings"
import {
    METHOD_FROM_API,
    fetchPaymentSummary,
    type ApiPaymentMethod,
    type PaymentSummaryResponse,
} from "@/lib/payments"

// Validated with the dataviz palette checker on the card surface (milky white glass): every colour
// >= 3:1 contrast and Mpamba/Airtel stay distinguishable for colour-blind readers.
const METHOD_BAR_CLASS: Record<ApiPaymentMethod, string> = {
    mpamba: "bg-ok",
    airtel: "bg-destructive",
    bank: "bg-warn",
    cash: "bg-primary",
}

const METHOD_ORDER: ApiPaymentMethod[] = ["mpamba", "airtel", "bank", "cash"]

export function OwnerRevenue({ monthLabel }: { monthLabel: string }) {
    // Real recorded payments across all branches, from GET /api/payments/summary.
    const [summary, setSummary] = useState<PaymentSummaryResponse | null>(null)
    const [error, setError] = useState<string | null>(null)
    // Expenses for the same period as "This month" (all branches).
    const [expensesMonth, setExpensesMonth] = useState<number | null>(null)

    useEffect(() => {
        const month = todayInBlantyre().slice(0, 7)
        const lastDay = new Date(Number(month.slice(0, 4)), Number(month.slice(5)), 0).getDate()
        fetchExpenseSummary({ from: `${month}-01`, to: `${month}-${String(lastDay).padStart(2, "0")}` })
            .then((result) => setExpensesMonth(result.total))
            .catch(() => setExpensesMonth(null))
        fetchPaymentSummary()
            .then(setSummary)
            .catch((err) =>
                setError(err instanceof ApiRequestError ? err.message : "Could not load the revenue summary."),
            )
    }, [])

    if (error) {
        return (
            <Card className="px-5 py-4">
                <p className="text-[13px] font-medium text-destructive">{error}</p>
            </Card>
        )
    }
    if (!summary) {
        return (
            <Card className="px-5 py-8 text-center">
                <p className="text-[13px] text-muted-foreground">Loading revenue summary…</p>
            </Card>
        )
    }

    const { totals, branches } = summary

    const cards = [
        { label: "Revenue today", value: <AnimatedMoney value={totals.today} />, note: `services + product sales` },
        { label: "This week", value: <AnimatedMoney value={totals.week} />, note: `from recorded payments` },
        {
            label: "This month",
            value: <AnimatedMoney value={totals.month} />,
            note: `${totals.countMonth} ${totals.countMonth === 1 ? "payment" : "payments"} recorded`,
        },
        {
            label: "Product sales",
            value: <AnimatedMoney value={totals.product.today} />,
            note: `${formatMk(totals.product.week)} this week · ${formatMk(totals.product.month)} this month`,
        },
        ...(expensesMonth === null
            ? []
            : [
                  { label: "Expenses this month", value: <AnimatedMoney value={expensesMonth} />, note: "recorded under Expenses" },
                  {
                      label: "Net profit this month",
                      value: <span className={cn(totals.month - expensesMonth < 0 && "text-destructive")}>{totals.month - expensesMonth < 0 ? "−" : ""}<AnimatedMoney value={Math.abs(totals.month - expensesMonth)} /></span>,
                      note: totals.month - expensesMonth < 0 ? "loss: expenses exceed revenue" : "revenue minus expenses",
                  },
              ]),
    ]

    // Every branch appears even with zero payments recorded.
    const branchRows = BRANCHES.map((branch) => {
        const row = branches.find((entry) => entry.branchId === branch.id)
        return {
            name: branch.name,
            total: row?.month ?? 0,
            count: row?.countMonth ?? 0,
            avg: row && row.countMonth > 0 ? Math.round(row.month / row.countMonth) : 0,
        }
    }).sort((a, b) => b.total - a.total)
    const maxBranchTotal = Math.max(1, ...branchRows.map((row) => row.total))
    const branchBarClasses = ["bg-primary", "bg-primary/60", "bg-primary/30"]
    const monthTotal = Math.max(1, totals.month)

    return (
        <div>
            {/* Daily / weekly / monthly totals from recorded payments */}
            <div className="mb-[18px] grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
                {cards.map((item) => (
                    <Card key={item.label} className="p-5">
                        <p className="mb-2.5 text-xs font-medium text-muted-foreground">{item.label}</p>
                        <p className="font-sans text-[26px] font-semibold tabular-nums tracking-[-0.02em] text-foreground">{item.value}</p>
                        <p className="mt-1.5 text-[12px] text-muted-foreground">{item.note}</p>
                    </Card>
                ))}
            </div>

            {totals.countMonth === 0 && (
                <Card className="mb-[18px] px-5 py-4">
                    <p className="text-[13px] text-muted-foreground">
                        No payments recorded this month — branch managers record each payment under{" "}
                        <span className="font-semibold text-foreground">Record Payment</span> in their dashboard.
                    </p>
                </Card>
            )}

            <div className="grid grid-cols-[3fr_2fr] gap-4 max-md:grid-cols-1">
                {/* Branch revenue comparison */}
                <Card className="p-6">
                    <h2 className="mb-1 font-sans text-sm font-bold text-foreground">All-branch revenue — {monthLabel}</h2>
                    <p className="mb-6 text-[12px] text-muted-foreground">Recorded payments across all {BRANCHES.length} locations</p>
                    <div className="flex flex-col gap-[18px]">
                        {branchRows.map((branch, index) => (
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
                                <p className="mt-[5px] text-[12px] text-muted-foreground">
                                    {branch.count} {branch.count === 1 ? "payment" : "payments"}
                                    {branch.count > 0 && <> · avg {formatMk(branch.avg)}/visit</>}
                                </p>
                            </div>
                        ))}
                    </div>
                </Card>

                {/* Payment method breakdown */}
                <Card className="p-6">
                    <h2 className="mb-1 font-sans text-sm font-bold text-foreground">Payment methods — {monthLabel}</h2>
                    <p className="mb-6 text-[12px] text-muted-foreground">Mpamba vs Airtel vs Bank vs Cash</p>
                    <div className="flex flex-col gap-[18px]">
                        {METHOD_ORDER.map((method) => {
                            const entry = totals.methods[method]
                            const pct = Math.round((entry.amount / monthTotal) * 100)
                            return (
                                <div key={method}>
                                    <div className="mb-[7px] flex justify-between">
                                        <span className="flex items-center gap-2 text-[13px] font-semibold text-foreground">
                                            <span className={cn("h-2.5 w-2.5 rounded-[3px]", METHOD_BAR_CLASS[method])} />
                                            {METHOD_FROM_API[method]}
                                        </span>
                                        <span className="text-[13px] font-bold tabular-nums text-foreground">{formatMk(entry.amount)}</span>
                                    </div>
                                    <div className="h-2.5 overflow-hidden rounded-[5px] bg-muted">
                                        <div
                                            className={cn("h-full rounded-[5px]", METHOD_BAR_CLASS[method])}
                                            style={{ width: `${pct}%` }}
                                        />
                                    </div>
                                    <p className="mt-[5px] text-[12px] text-muted-foreground">
                                        {pct}% of revenue · {entry.count} {entry.count === 1 ? "payment" : "payments"}
                                    </p>
                                </div>
                            )
                        })}
                    </div>
                </Card>
            </div>

            <div className="mt-4">
                <TopSellersPanels allowBranchFilter defaultPeriod="month" />
            </div>

            <div className="mt-4">
                <RevenueBreakdown />
            </div>
        </div>
    )
}
