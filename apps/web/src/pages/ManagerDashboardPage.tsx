import { useEffect, useMemo, useState } from "react"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { ManagerSidebar } from "@/components/manager/ManagerSidebar"
import { ManagerOverview } from "@/components/manager/ManagerOverview"
import { ManagerAppointments } from "@/components/manager/ManagerAppointments"
import { ManagerStaff } from "@/components/manager/ManagerStaff"
import { InventoryPanel } from "@/components/dashboard/InventoryPanel"
import { ManagerReport } from "@/components/manager/ManagerReport"
import { ManagerRecordPayment } from "@/components/manager/ManagerRecordPayment"
import { ManagerWalkInQueue } from "@/components/manager/ManagerWalkInQueue"
import { AuditLogPanel } from "@/components/dashboard/AuditLogPanel"
import { formatMk, loadInventory, type StockItem } from "@/components/dashboard/dashboard-data"
import { STAFF } from "@/components/manager/manager-data"
import { fetchBranchPayments, isToday, loadPayments, savePayments, sumAmount, type Payment } from "@/lib/payments"
import { ApiRequestError } from "@/lib/api"
import { loadQueue, saveQueue, type QueueEntry } from "@/lib/queue"
import { loadAudit, logAudit } from "@/lib/audit"
import { saveWeeklyCommissions, weeklyCommissions } from "@/lib/commissions"

export type ManagerView = "overview" | "appts" | "payments" | "staff" | "inventory" | "report" | "audit"

const VIEW_TITLES: Record<ManagerView, string> = {
    overview: "Today's Overview",
    appts: "Appointments",
    payments: "Record Payment",
    staff: "Staff & Clock-In",
    inventory: "Inventory",
    report: "Shift Report",
    audit: "Audit Log",
}

interface PaymentPrefill {
    id: string
    customer: string
    service: string
    barber: string
}

export default function ManagerDashboardPage() {
    // Branch is locked to the signed-in manager's branch (set at login).
    const branch = BRANCHES.find((b) => b.id === localStorage.getItem("ff_branch")) ?? BRANCHES[1]

    const [view, setView] = useState<ManagerView>("overview")
    const [shiftOpen, setShiftOpen] = useState(true)
    const [clockedIn, setClockedIn] = useState<boolean[]>(STAFF.map((_, index) => index < 2))
    const [inventory, setInventory] = useState<StockItem[]>(() => loadInventory(`ff_inventory_${branch.id}`))
    const [payments, setPayments] = useState<Payment[]>(() => loadPayments(branch.id))
    const [queue, setQueue] = useState<QueueEntry[]>(() => loadQueue(branch.id))
    const [paymentPrefill, setPaymentPrefill] = useState<PaymentPrefill | null>(null)

    useEffect(() => {
        if (!localStorage.getItem("ff_role")) navigate("login")
    }, [])

    // Payments come from the API; localStorage is kept as a mirror below.
    useEffect(() => {
        fetchBranchPayments()
            .then(setPayments)
            .catch((error) => {
                if (error instanceof ApiRequestError && error.status === 401) navigate("login")
                else console.error("Failed to load payments:", error)
            })
    }, [])

    useEffect(() => {
        localStorage.setItem(`ff_inventory_${branch.id}`, JSON.stringify(inventory))
    }, [branch.id, inventory])

    // Mirror API payments into localStorage so owner views not yet on the API
    // (staff commissions, CSV exports) keep working in this browser.
    useEffect(() => {
        savePayments(branch.id, payments)
    }, [branch.id, payments])

    useEffect(() => {
        saveQueue(branch.id, queue)
    }, [branch.id, queue])

    const commissions = useMemo(() => weeklyCommissions(payments), [payments])
    useEffect(() => {
        saveWeeklyCommissions(branch.id, commissions)
    }, [branch.id, commissions])

    const todaysPayments = payments.filter((payment) => isToday(payment.timestamp))
    const revenueToday = sumAmount(todaysPayments)
    const servicesToday = todaysPayments.filter((payment) => payment.type === "service").length

    const today = new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    })

    // Clear a stale walk-in prefill when leaving the payment form.
    const nav = (next: ManagerView) => {
        setView(next)
        if (next !== "payments") setPaymentPrefill(null)
    }

    const toggleClock = (index: number) => {
        const goingOnDuty = !clockedIn[index]
        logAudit(branch.id, goingOnDuty ? "clock_in" : "clock_out", `${STAFF[index].name} clocked ${goingOnDuty ? "in" : "out"}`)
        setClockedIn((current) => current.map((value, i) => (i === index ? !value : value)))
    }

    const addWalkIn = (customer: string, service: string, barber: string) => {
        const entry: QueueEntry = { id: crypto.randomUUID(), customer, service, barber, addedAt: new Date().toISOString() }
        setQueue((current) => [...current, entry])
        logAudit(branch.id, "walkin_added", `${customer} · ${service} · ${barber}`)
    }

    const seatWalkIn = (entry: QueueEntry) => {
        setQueue((current) => current.filter((item) => item.id !== entry.id))
        logAudit(branch.id, "walkin_seated", `${entry.customer} · ${entry.service} · ${entry.barber}`)
        setPaymentPrefill({ id: entry.id, customer: entry.customer, service: entry.service, barber: entry.barber })
        setView("payments")
        window.scrollTo(0, 0)
    }

    const removeWalkIn = (entry: QueueEntry) => {
        setQueue((current) => current.filter((item) => item.id !== entry.id))
        logAudit(branch.id, "walkin_removed", `${entry.customer} · ${entry.service} · ${entry.barber}`)
    }

    return (
        <div className="flex min-h-screen bg-background font-sans text-foreground">
            <ManagerSidebar
                branchName={branch.name}
                view={view}
                onNav={nav}
                shiftOpen={shiftOpen}
                onToggleShift={() => setShiftOpen((open) => !open)}
            />

            <main className="min-h-screen flex-1 overflow-y-auto">
                {/* Top bar */}
                <div className="sticky top-0 z-40 flex h-[60px] items-center justify-between border-b border-border bg-card px-7">
                    <div>
                        <h1 className="font-serif text-base font-bold text-foreground">{VIEW_TITLES[view]}</h1>
                        <p className="mt-px text-[11px] text-muted-foreground">{branch.name} · {today}</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                        <div className="relative cursor-pointer">
                            <div className="flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-border bg-background">
                                <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                                    <path
                                        d="M8 2a5 5 0 0 1 5 5v2l1 2H2l1-2V7a5 5 0 0 1 5-5zM6.5 13a1.5 1.5 0 0 0 3 0"
                                        className="stroke-muted-foreground"
                                        strokeWidth="1.4"
                                        strokeLinecap="round"
                                    />
                                </svg>
                            </div>
                            <div className="absolute -right-[3px] -top-[3px] flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary">
                                <span className="text-[8px] font-bold text-primary-foreground">2</span>
                            </div>
                        </div>
                        <button
                            onClick={() => nav("report")}
                            className="cursor-pointer whitespace-nowrap rounded-[4px] border-none bg-foreground px-4 py-2 text-[11px] font-semibold tracking-[1px] text-primary"
                        >
                            + END-OF-DAY REPORT
                        </button>
                    </div>
                </div>

                <div className="px-7 py-6 max-md:px-4">
                    {view === "overview" && (
                        <ManagerOverview
                            staff={STAFF}
                            clockedIn={clockedIn}
                            onNav={nav}
                            revenueToday={revenueToday}
                            servicesToday={servicesToday}
                            paymentsToday={todaysPayments.length}
                            walkInQueue={
                                <ManagerWalkInQueue
                                    queue={queue}
                                    staff={STAFF}
                                    onAdd={addWalkIn}
                                    onSeat={seatWalkIn}
                                    onRemove={removeWalkIn}
                                />
                            }
                        />
                    )}
                    {view === "appts" && <ManagerAppointments />}
                    {view === "payments" && (
                        <ManagerRecordPayment
                            key={paymentPrefill?.id ?? "blank"}
                            branchId={branch.id}
                            staff={STAFF}
                            payments={payments}
                            onChange={setPayments}
                            inventory={inventory}
                            onInventoryChange={setInventory}
                            initial={paymentPrefill ?? undefined}
                        />
                    )}
                    {view === "staff" && (
                        <ManagerStaff
                            staff={STAFF}
                            clockedIn={clockedIn}
                            onToggleClock={toggleClock}
                            revenueToday={formatMk(revenueToday)}
                            commissions={commissions}
                        />
                    )}
                    {view === "inventory" && (
                        <InventoryPanel
                            inventory={inventory}
                            onChange={setInventory}
                            canRequestRestock
                            onAudit={(description) => logAudit(branch.id, "inventory_updated", description)}
                        />
                    )}
                    {view === "report" && (
                        <ManagerReport
                            branchName={branch.name}
                            today={today}
                            shiftOpen={shiftOpen}
                            staff={STAFF}
                            clockedIn={clockedIn}
                            commissions={commissions}
                        />
                    )}
                    {view === "audit" && <AuditLogPanel entries={[...loadAudit(branch.id)].reverse()} />}
                </div>
            </main>
        </div>
    )
}
