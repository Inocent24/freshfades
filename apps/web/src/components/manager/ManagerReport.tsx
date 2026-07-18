import { useState } from "react"
import { cn } from "@/lib/utils"
import { Badge, Card } from "@/components/dashboard/primitives"
import { formatMk } from "@/components/dashboard/dashboard-data"
import type { BarberCommission } from "@/lib/commissions"
import type { StaffMember } from "@/components/manager/manager-data"

const textareaClass =
    "w-full resize-none rounded-lg border border-border bg-card px-3 py-2.5 text-[13px] text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"

function NotesField({ label, placeholder, height }: { label: string; placeholder: string; height: number }) {
    return (
        <div>
            <p className="mb-1.5 text-[11px] font-semibold text-muted-foreground">{label}</p>
            <textarea className={textareaClass} style={{ height }} placeholder={placeholder} />
        </div>
    )
}

const REPORT_GRID = "grid grid-cols-[1.5fr_1fr_1fr_1fr_1fr] items-center gap-2"

export function ManagerReport({
    branchName,
    today,
    shiftOpen,
    staff,
    clockedIn,
    commissions,
    revenueToday,
    clientsToday,
    noShowsToday,
}: {
    branchName: string
    today: string
    shiftOpen: boolean
    staff: StaffMember[]
    clockedIn: boolean[]
    /** This week's commission per barber (individual rates), from recorded payments. */
    commissions: BarberCommission[]
    /** Today's totals from recorded payments and bookings. */
    revenueToday: number
    clientsToday: number
    noShowsToday: number
}) {
    const [sent, setSent] = useState(false)

    const kpis = [
        { label: "TOTAL REVENUE", value: formatMk(revenueToday), note: "from recorded payments" },
        { label: "TOTAL CLIENTS", value: String(clientsToday), note: "payments recorded today" },
        { label: "NO-SHOWS", value: String(noShowsToday), note: "from today's bookings" },
        {
            label: "AVG PER CLIENT",
            value: clientsToday > 0 ? formatMk(Math.round(revenueToday / clientsToday)) : "MK—",
            note: "",
        },
    ]

    const summaryLines = [
        { label: "Branch", value: branchName, className: "text-xs font-semibold text-foreground" },
        { label: "Date", value: today, className: "text-xs text-muted-foreground" },
        { label: "Total revenue", value: formatMk(revenueToday), className: "text-[13px] font-bold tabular-nums text-primary" },
        { label: "Clients served", value: String(clientsToday), className: "text-[13px] font-bold text-foreground" },
        {
            label: "No-shows",
            value: String(noShowsToday),
            className: noShowsToday > 0 ? "text-xs font-semibold text-red-500" : "text-xs text-muted-foreground",
        },
    ]

    return (
        <div>
            {/* Summary KPI cards */}
            <div className="mb-[22px] grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3.5">
                {kpis.map((kpi) => (
                    <Card key={kpi.label} className="px-5 py-[18px]">
                        <p className="mb-2.5 text-[10px] font-semibold tracking-[0.5px] text-muted-foreground">{kpi.label}</p>
                        <p className="font-serif text-2xl font-bold tabular-nums text-foreground">{kpi.value}</p>
                        {kpi.note && <p className="mt-1.5 text-[11px] text-muted-foreground">{kpi.note}</p>}
                    </Card>
                ))}
            </div>

            <div className="mb-5 grid grid-cols-2 gap-4 max-md:grid-cols-1">
                {/* End-of-day notes form */}
                <Card className="p-6">
                    <h3 className="mb-1 font-sans text-sm font-bold text-foreground">End-of-Day Notes</h3>
                    <p className="mb-4 text-[11px] text-muted-foreground">Send daily summary to owner</p>
                    <div className="flex flex-col gap-3">
                        <NotesField label="Issues / Incidents" placeholder="Any incidents, complaints, or issues today..." height={80} />
                        <NotesField label="Inventory Requests" placeholder="Products that need restocking..." height={60} />
                        <NotesField label="General Notes" placeholder="Anything else to report..." height={60} />
                        <button
                            onClick={() => setSent(true)}
                            className={cn(
                                "w-full cursor-pointer rounded-md border-none p-[13px] text-xs font-bold tracking-[1.5px]",
                                sent ? "bg-green-500/10 text-green-600" : "bg-foreground text-primary",
                            )}
                        >
                            {sent ? "REPORT SENT TO OWNER ✓" : "SEND REPORT TO OWNER ↗"}
                        </button>
                    </div>
                </Card>

                {/* Auto-generated summary (dark) */}
                <div className="dark relative overflow-hidden rounded-xl bg-background p-6">
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-transparent to-primary/10" />
                    <div className="relative">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <p className="mb-1 text-[9px] font-bold tracking-[2px] text-primary">AUTO-GENERATED</p>
                                <h3 className="font-sans text-sm font-bold text-foreground">Daily Summary</h3>
                            </div>
                            <span className="text-[10px] text-muted-foreground/60">{branchName}</span>
                        </div>
                        <div className="flex flex-col gap-3">
                            {summaryLines.map((line) => (
                                <div key={line.label} className="flex items-center justify-between border-b border-white/5 pb-3">
                                    <span className="text-xs text-muted-foreground/60">{line.label}</span>
                                    <span className={line.className}>{line.value}</span>
                                </div>
                            ))}
                        </div>
                        <div className="mt-5 rounded-lg border border-primary/20 bg-primary/[0.08] p-3.5">
                            <p className="mb-1 text-[10px] font-bold tracking-[1px] text-primary">SHIFT STATUS</p>
                            <p className="text-[13px] font-semibold text-foreground">
                                {shiftOpen ? "Shift in progress — not yet closed" : "Shift closed · Ready to submit"}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Weekly wages (per-barber commission on service payments) */}
            <Card className="mb-5 overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-[22px] py-[18px]">
                    <h3 className="font-sans text-sm font-bold text-foreground">Weekly Wages — This Week</h3>
                    <span className="text-[11px] text-muted-foreground">
                        Commission on recorded service payments
                    </span>
                </div>
                <div className={`${REPORT_GRID} border-b border-border bg-muted px-[22px] py-2.5`}>
                    {["BARBER", "SERVICES", "REVENUE GENERATED", "COMMISSION OWED", ""].map((header, index) => (
                        <span key={index} className="text-[10px] font-bold tracking-[0.5px] text-muted-foreground">
                            {header}
                        </span>
                    ))}
                </div>
                {staff.map((member) => {
                    const entry = commissions.find((c) => c.barber === member.name)
                    return (
                        <div key={member.id} className={`${REPORT_GRID} border-b border-muted px-[22px] py-3.5`}>
                            <div className="flex items-center gap-[9px]">
                                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted">
                                    <span className="text-[11px] font-bold text-primary">{member.initial}</span>
                                </div>
                                <div>
                                    <span className="text-[13px] font-semibold text-foreground">{member.name}</span>
                                    <p className="text-[10px] text-muted-foreground">{entry?.rate ?? 30}% commission</p>
                                </div>
                            </div>
                            <span className="text-[13px] font-bold text-foreground">{entry?.services ?? 0}</span>
                            <span className="text-[13px] font-bold tabular-nums text-foreground">{formatMk(entry?.revenue ?? 0)}</span>
                            <span className="text-[13px] font-bold tabular-nums text-primary">{formatMk(entry?.commission ?? 0)}</span>
                            <span />
                        </div>
                    )
                })}
                <div className={`${REPORT_GRID} bg-muted/50 px-[22px] py-3`}>
                    <span className="text-xs font-bold text-foreground">TOTAL</span>
                    <span className="text-[13px] font-bold text-foreground">
                        {commissions.reduce((sum, entry) => sum + entry.services, 0)}
                    </span>
                    <span className="text-[13px] font-bold tabular-nums text-foreground">
                        {formatMk(commissions.reduce((sum, entry) => sum + entry.revenue, 0))}
                    </span>
                    <span className="text-[13px] font-bold tabular-nums text-primary">
                        {formatMk(commissions.reduce((sum, entry) => sum + entry.commission, 0))}
                    </span>
                    <span />
                </div>
            </Card>

            {/* Barber performance table */}
            <Card className="overflow-hidden">
                <div className="border-b border-border px-[22px] py-[18px]">
                    <h3 className="font-sans text-sm font-bold text-foreground">Barber Performance — Today</h3>
                </div>
                <div className={`${REPORT_GRID} border-b border-border bg-muted px-[22px] py-2.5`}>
                    {["BARBER", "CLOCK IN", "CLIENTS", "REVENUE", "STATUS"].map((header) => (
                        <span key={header} className="text-[10px] font-bold tracking-[0.5px] text-muted-foreground">
                            {header}
                        </span>
                    ))}
                </div>
                {staff.map((member, index) => (
                    <div key={member.id} className={`${REPORT_GRID} border-b border-muted px-[22px] py-3.5 last:border-b-0`}>
                        <div className="flex items-center gap-[9px]">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted">
                                <span className="text-[11px] font-bold text-primary">{member.initial}</span>
                            </div>
                            <span className="text-[13px] font-semibold text-foreground">{member.name}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">{clockedIn[index] ? member.clockInTime : "Not in"}</span>
                        <span className="text-[13px] font-bold text-foreground">{member.clientsToday}</span>
                        <span className="text-[13px] font-bold tabular-nums text-foreground">{member.revenueToday}</span>
                        <span>
                            <Badge tone={clockedIn[index] ? "green" : "neutral"}>{clockedIn[index] ? "ON DUTY" : "OFF"}</Badge>
                        </span>
                    </div>
                ))}
            </Card>
        </div>
    )
}
