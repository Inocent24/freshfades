import { useState } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"
import { loadInventory } from "@/components/dashboard/dashboard-data"
import { BRANCHES } from "@/constants/branches"
import { downloadCsv } from "@/lib/csv"
import { isThisMonth, isThisWeek, isToday, loadAllPayments } from "@/lib/payments"
import { OWNER_APPOINTMENTS } from "@/components/owner/owner-data"

type DateRange = "today" | "week" | "month" | "custom"

const RANGE_OPTIONS: { value: DateRange; label: string }[] = [
    { value: "today", label: "Today" },
    { value: "week", label: "This Week" },
    { value: "month", label: "This Month" },
    { value: "custom", label: "Custom Range" },
]

const inputClass =
    "rounded-md border border-border bg-card px-3 py-2 text-[13px] text-foreground outline-none focus:border-primary"

function branchName(branchId: string): string {
    return BRANCHES.find((branch) => branch.id === branchId)?.name ?? branchId
}

export function OwnerExports() {
    const [range, setRange] = useState<DateRange>("today")
    const [from, setFrom] = useState("")
    const [to, setTo] = useState("")

    const inRange = (iso: string): boolean => {
        if (range === "today") return isToday(iso)
        if (range === "week") return isThisWeek(iso)
        if (range === "month") return isThisMonth(iso)
        if (!from || !to) return false
        const date = new Date(iso)
        return date >= new Date(`${from}T00:00:00`) && date <= new Date(`${to}T23:59:59`)
    }

    const stamp = new Date().toISOString().slice(0, 10)
    const customIncomplete = range === "custom" && (!from || !to)

    const payments = loadAllPayments().filter((payment) => inRange(payment.timestamp))
    // Demo appointments carry no dates — they represent today's schedule.
    const appointmentsInRange = inRange(new Date().toISOString()) ? OWNER_APPOINTMENTS : []
    const inventoryRows = BRANCHES.flatMap((branch) =>
        loadInventory(`ff_inventory_${branch.id}`).map((item) => ({ branch: branch.name, ...item })),
    )

    const exports = [
        {
            title: "Revenue Report",
            description: "Every recorded payment (services and product sales) across all branches.",
            count: `${payments.length} ${payments.length === 1 ? "payment" : "payments"} in range`,
            disabled: customIncomplete || payments.length === 0,
            run: () =>
                downloadCsv(
                    `freshfades-revenue-${range}-${stamp}.csv`,
                    ["Date", "Time", "Branch", "Type", "Customer", "Item", "Barber", "Amount (MK)", "Method", "Reference", "Notes"],
                    payments.map((payment) => {
                        const date = new Date(payment.timestamp)
                        return [
                            date.toLocaleDateString("en-GB"),
                            date.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
                            branchName(payment.branchId),
                            payment.type,
                            payment.customer,
                            payment.quantity ? `${payment.quantity}× ${payment.service}` : payment.service,
                            payment.barber || "—",
                            payment.amount,
                            payment.method,
                            payment.reference || "—",
                            payment.notes || "",
                        ]
                    }),
                ),
        },
        {
            title: "Appointments Report",
            description: "Booked appointments (demo data covers today's schedule only).",
            count: `${appointmentsInRange.length} ${appointmentsInRange.length === 1 ? "appointment" : "appointments"} in range`,
            disabled: customIncomplete || appointmentsInRange.length === 0,
            run: () =>
                downloadCsv(
                    `freshfades-appointments-${range}-${stamp}.csv`,
                    ["Time", "Client", "Phone", "Service", "Barber", "Price", "Status"],
                    appointmentsInRange.map((appt) => [appt.time, appt.client, appt.phone, appt.service, appt.barber, appt.price, appt.status]),
                ),
        },
        {
            title: "Inventory Report",
            description: "Current stock snapshot per branch (date range does not apply).",
            count: `${inventoryRows.length} stock lines`,
            disabled: inventoryRows.length === 0,
            run: () =>
                downloadCsv(
                    `freshfades-inventory-${stamp}.csv`,
                    ["Branch", "Product", "Category", "In Stock", "Sell Price (MK)"],
                    inventoryRows.map((row) => [row.branch, row.name, row.category, row.stock, row.price]),
                ),
        },
    ]

    return (
        <div>
            {/* Date range filter */}
            <Card className="mb-[18px] flex flex-wrap items-center gap-2.5 px-5 py-4">
                <span className="text-[10px] font-semibold tracking-[1.5px] text-muted-foreground">DATE RANGE</span>
                <div className="flex flex-wrap gap-2">
                    {RANGE_OPTIONS.map((option) => (
                        <button
                            key={option.value}
                            onClick={() => setRange(option.value)}
                            className={cn(
                                "cursor-pointer rounded-md px-3.5 py-2 text-xs font-semibold",
                                range === option.value
                                    ? "border-none bg-primary text-primary-foreground"
                                    : "border border-border bg-card text-muted-foreground hover:text-foreground",
                            )}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
                {range === "custom" && (
                    <div className="flex items-center gap-2">
                        <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} className={inputClass} />
                        <span className="text-xs text-muted-foreground">to</span>
                        <input type="date" value={to} onChange={(event) => setTo(event.target.value)} className={inputClass} />
                    </div>
                )}
            </Card>

            {/* Export cards */}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
                {exports.map((item) => (
                    <Card key={item.title} className="flex flex-col p-[22px]">
                        <h3 className="mb-1 font-sans text-sm font-bold text-foreground">{item.title}</h3>
                        <p className="mb-3 text-[11px] leading-relaxed text-muted-foreground">{item.description}</p>
                        <p className="mb-4 text-xs font-semibold text-foreground">{item.count}</p>
                        <button
                            onClick={item.run}
                            disabled={item.disabled}
                            className={cn(
                                "mt-auto w-full rounded-md border-none py-2.5 text-[11px] font-bold tracking-[1.5px]",
                                item.disabled
                                    ? "cursor-not-allowed bg-border text-muted-foreground"
                                    : "cursor-pointer bg-foreground text-primary hover:brightness-110",
                            )}
                        >
                            EXPORT CSV ↓
                        </button>
                    </Card>
                ))}
            </div>
        </div>
    )
}
