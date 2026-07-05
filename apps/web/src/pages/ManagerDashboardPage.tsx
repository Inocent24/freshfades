import { useEffect, useState } from "react"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { ManagerSidebar } from "@/components/manager/ManagerSidebar"
import { ManagerOverview } from "@/components/manager/ManagerOverview"
import { ManagerAppointments } from "@/components/manager/ManagerAppointments"
import { ManagerStaff } from "@/components/manager/ManagerStaff"
import { InventoryPanel } from "@/components/dashboard/InventoryPanel"
import { ManagerReport } from "@/components/manager/ManagerReport"
import { ManagerRecordPayment } from "@/components/manager/ManagerRecordPayment"
import { formatMk, loadInventory, type StockItem } from "@/components/dashboard/dashboard-data"
import { STAFF } from "@/components/manager/manager-data"
import { isToday, loadPayments, savePayments, sumAmount, type Payment } from "@/lib/payments"

export type ManagerView = "overview" | "appts" | "payments" | "staff" | "inventory" | "report"

const VIEW_TITLES: Record<ManagerView, string> = {
    overview: "Today's Overview",
    appts: "Appointments",
    payments: "Record Payment",
    staff: "Staff & Clock-In",
    inventory: "Inventory",
    report: "Shift Report",
}

export default function ManagerDashboardPage() {
    // Branch is locked to the signed-in manager's branch (set at login).
    const branch = BRANCHES.find((b) => b.id === localStorage.getItem("ff_branch")) ?? BRANCHES[1]

    const [view, setView] = useState<ManagerView>("overview")
    const [shiftOpen, setShiftOpen] = useState(true)
    const [clockedIn, setClockedIn] = useState<boolean[]>(STAFF.map((_, index) => index < 2))
    const [inventory, setInventory] = useState<StockItem[]>(() => loadInventory(`ff_inventory_${branch.id}`))
    const [payments, setPayments] = useState<Payment[]>(() => loadPayments(branch.id))

    useEffect(() => {
        if (!localStorage.getItem("ff_role")) navigate("login")
    }, [])

    useEffect(() => {
        localStorage.setItem(`ff_inventory_${branch.id}`, JSON.stringify(inventory))
    }, [branch.id, inventory])

    useEffect(() => {
        savePayments(branch.id, payments)
    }, [branch.id, payments])

    const todaysPayments = payments.filter((payment) => isToday(payment.timestamp))
    const revenueToday = sumAmount(todaysPayments)
    const servicesToday = todaysPayments.filter((payment) => payment.type === "service").length

    const today = new Date().toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
    })

    const toggleClock = (index: number) => {
        setClockedIn((current) => current.map((value, i) => (i === index ? !value : value)))
    }

    return (
        <div className="flex min-h-screen bg-background font-sans text-foreground">
            <ManagerSidebar
                branchName={branch.name}
                view={view}
                onNav={setView}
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
                            onClick={() => setView("report")}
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
                            onNav={setView}
                            revenueToday={revenueToday}
                            servicesToday={servicesToday}
                            paymentsToday={todaysPayments.length}
                        />
                    )}
                    {view === "appts" && <ManagerAppointments />}
                    {view === "payments" && (
                        <ManagerRecordPayment
                            branchId={branch.id}
                            staff={STAFF}
                            payments={payments}
                            onChange={setPayments}
                            inventory={inventory}
                            onInventoryChange={setInventory}
                        />
                    )}
                    {view === "staff" && (
                        <ManagerStaff staff={STAFF} clockedIn={clockedIn} onToggleClock={toggleClock} revenueToday={formatMk(revenueToday)} />
                    )}
                    {view === "inventory" && <InventoryPanel inventory={inventory} onChange={setInventory} canRequestRestock />}
                    {view === "report" && (
                        <ManagerReport branchName={branch.name} today={today} shiftOpen={shiftOpen} staff={STAFF} clockedIn={clockedIn} />
                    )}
                </div>
            </main>
        </div>
    )
}
