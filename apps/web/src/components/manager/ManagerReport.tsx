import { useState } from "react"
import { ApiRequestError } from "@/lib/api"
import { createShiftReportApi } from "@/lib/shift-reports"
import { todayInBlantyre } from "@/lib/bookings"
import { useDraft } from "@/lib/use-draft"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"
import { Badge, Card } from "@/components/dashboard/primitives"
import { formatMk } from "@/components/dashboard/dashboard-data"
import type { BarberCommission } from "@/lib/commissions"
import type { StaffMember } from "@/components/manager/manager-data"

const textareaClass =
    "w-full resize-none rounded-lg border border-border bg-card px-3 py-2.5 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"

function NotesField({
    id,
    label,
    placeholder,
    height,
    value,
    onChange,
}: {
    id: string
    label: string
    placeholder: string
    height: number
    value: string
    onChange: (value: string) => void
}) {
    return (
        <div>
            <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-muted-foreground">{label}</label>
            <textarea
                id={id}
                className={textareaClass}
                style={{ height }}
                placeholder={placeholder}
                maxLength={2000}
                value={value}
                onChange={(e) => onChange(e.target.value)}
            />
        </div>
    )
}

const EMPTY_NOTES = { issues: "", inventoryRequests: "", notes: "" }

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
    const [sending, setSending] = useState(false)
    // Keyed by day too, so yesterday's unsent notes never show up today.
    const [draft, setDraft, clearDraft] = useDraft(`report:${branchName}:${todayInBlantyre()}`, EMPTY_NOTES)
    const { issues, inventoryRequests, notes } = draft

    // Editing a note after sending makes the report sendable again.
    const edit = (field: keyof typeof EMPTY_NOTES) => (value: string) => {
        setDraft((current) => ({ ...current, [field]: value }))
        setSent(false)
    }

    const sendReport = async () => {
        if (sending || sent) return
        setSending(true)
        // Drop the stored copy while sending, so leaving and coming back cannot send the same report twice.
        clearDraft()
        try {
            await createShiftReportApi({ issues, inventoryRequests, notes })
            setSent(true)
            clearDraft()
            toast.success("Report sent to owner")
        } catch (error) {
            setDraft((current) => current)
            toast.error(error instanceof ApiRequestError ? error.message : "Could not send the report — try again.")
        } finally {
            setSending(false)
        }
    }

    const kpis = [
        { label: "Total revenue", value: formatMk(revenueToday), note: `from recorded payments` },
        { label: "Total clients", value: String(clientsToday), note: "payments recorded today" },
        { label: "No-shows", value: String(noShowsToday), note: "from today's bookings" },
        {
            label: "Avg per client",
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
            className: noShowsToday > 0 ? "text-xs font-semibold text-destructive" : "text-xs text-muted-foreground",
        },
    ]

    return (
        <div>
            {/* Summary KPI cards */}
            <div className="mb-[22px] grid grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-3.5">
                {kpis.map((kpi) => (
                    <Card key={kpi.label} className="px-5 py-[18px]">
                        <p className="mb-2.5 text-xs font-medium text-muted-foreground">{kpi.label}</p>
                        <p className="font-sans text-2xl font-semibold tabular-nums tracking-[-0.02em] text-foreground">{kpi.value}</p>
                        {kpi.note && <p className="mt-1.5 text-[11px] text-muted-foreground">{kpi.note}</p>}
                    </Card>
                ))}
            </div>

            <div className="mb-5 grid grid-cols-2 gap-4 max-md:grid-cols-1">
                {/* End-of-day notes form */}
                <Card className="p-6">
                    <h2 className="mb-1 font-sans text-sm font-bold text-foreground">End-of-day notes</h2>
                    <p className="mb-4 text-[11px] text-muted-foreground">Send daily summary to owner</p>
                    <div className="flex flex-col gap-3">
                        <NotesField id="report-issues" label="Issues / Incidents" placeholder="Any incidents, complaints, or issues today..." height={80} value={issues} onChange={edit("issues")} />
                        <NotesField id="report-inventory" label="Inventory Requests" placeholder="Products that need restocking..." height={60} value={inventoryRequests} onChange={edit("inventoryRequests")} />
                        <NotesField id="report-notes" label="General Notes" placeholder="Anything else to report..." height={60} value={notes} onChange={edit("notes")} />
                        <button
                            onClick={() => void sendReport()}
                            disabled={sending}
                            className={cn(
                                "w-full cursor-pointer rounded-xl border-none p-[13px] text-xs font-bold disabled:cursor-wait disabled:opacity-70",
                                sent ? "bg-ok-soft text-ok" : "neu-btn-primary",
                            )}
                        >
                            {sending ? "Sending…" : sent ? "Report sent to owner ✓" : "Send report to owner ↗"}
                        </button>
                    </div>
                </Card>

                {/* Auto-generated summary: an emerald-ink tile, same family as the sidebar */}
                <div className="ff-side relative overflow-hidden rounded-[22px] bg-background p-6 neu-raised">
                    <div className="relative">
                        <div className="mb-5 flex items-center justify-between">
                            <div>
                                <p className="mb-1 text-xs font-medium text-primary">Auto-generated</p>
                                <h2 className="font-sans text-sm font-bold text-foreground">Daily summary</h2>
                            </div>
                            <span className="text-[11px] text-muted-foreground">{branchName}</span>
                        </div>
                        <div className="flex flex-col gap-3">
                            {summaryLines.map((line) => (
                                <div key={line.label} className="flex items-center justify-between border-b border-border/70 pb-3">
                                    <span className="text-xs text-muted-foreground">{line.label}</span>
                                    <span className={line.className}>{line.value}</span>
                                </div>
                            ))}
                        </div>
                        <div className="mt-5 rounded-lg border border-primary/20 bg-primary/[0.08] p-3.5">
                            <p className="mb-1 text-xs font-medium text-primary">Shift status</p>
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
                    <h2 className="font-sans text-sm font-bold text-foreground">Weekly wages — this week</h2>
                    <span className="text-[11px] text-muted-foreground">
                        Commission on recorded service payments
                    </span>
                </div>
                <div className={cn(REPORT_GRID, "border-b border-border bg-muted px-[22px] py-2.5")}>
                    {["Barber", "Services", "Revenue generated", "Commission owed", ""].map((header, index) => (
                        <span key={index} className="text-xs font-medium text-muted-foreground">
                            {header}
                        </span>
                    ))}
                </div>
                {staff.map((member) => {
                    const entry = commissions.find((c) => c.barber === member.name)
                    return (
                        <div key={member.id} className={cn(REPORT_GRID, "border-b border-muted px-[22px] py-3.5")}>
                            <div className="flex items-center gap-[9px]">
                                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted">
                                    <span className="text-xs font-medium text-primary">{member.initial}</span>
                                </div>
                                <div>
                                    <span className="text-[13px] font-semibold text-foreground">{member.name}</span>
                                    <p className="text-[11px] text-muted-foreground">
                                        {entry ? `${entry.rate}% commission` : "No service payments this week"}
                                    </p>
                                </div>
                            </div>
                            <span className="text-[13px] font-bold text-foreground">{entry?.services ?? 0}</span>
                            <span className="text-[13px] font-bold tabular-nums text-foreground">{formatMk(entry?.revenue ?? 0)}</span>
                            <span className="text-[13px] font-bold tabular-nums text-primary">{formatMk(entry?.commission ?? 0)}</span>
                            <span />
                        </div>
                    )
                })}
                <div className={cn(REPORT_GRID, "bg-muted/50 px-[22px] py-3")}>
                    <span className="text-xs font-bold text-foreground">Total</span>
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
                    <h2 className="font-sans text-sm font-bold text-foreground">Barber performance — today</h2>
                </div>
                <div className={cn(REPORT_GRID, "border-b border-border bg-muted px-[22px] py-2.5")}>
                    {["Barber", "Clock in", "Clients", "Revenue", "Status"].map((header) => (
                        <span key={header} className="text-xs font-medium text-muted-foreground">
                            {header}
                        </span>
                    ))}
                </div>
                {staff.map((member, index) => (
                    <div key={member.id} className={cn(REPORT_GRID, "border-b border-muted px-[22px] py-3.5 last:border-b-0")}>
                        <div className="flex items-center gap-[9px]">
                            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted">
                                <span className="text-xs font-medium text-primary">{member.initial}</span>
                            </div>
                            <span className="text-[13px] font-semibold text-foreground">{member.name}</span>
                        </div>
                        <span className="text-xs text-muted-foreground">{clockedIn[index] ? member.clockInTime : "Not in"}</span>
                        <span className="text-[13px] font-bold text-foreground">{member.clientsToday}</span>
                        <span className="text-[13px] font-bold tabular-nums text-foreground">{member.revenueToday}</span>
                        <span>
                            <Badge tone={clockedIn[index] ? "green" : "neutral"}>{clockedIn[index] ? "On duty" : "Off"}</Badge>
                        </span>
                    </div>
                ))}
            </Card>
        </div>
    )
}
