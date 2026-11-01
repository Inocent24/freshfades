import { useCallback, useEffect, useState } from "react"
import { motion } from "motion/react"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { Button } from "@/components/ui/button"
import { ManagerSidebar } from "@/components/manager/ManagerSidebar"
import { ManagerOverview } from "@/components/manager/ManagerOverview"
import { ManagerAppointments } from "@/components/manager/ManagerAppointments"
import { ManagerStaff } from "@/components/manager/ManagerStaff"
import { ManagerBarbers } from "@/components/manager/ManagerBarbers"
import { InventoryPanel } from "@/components/dashboard/InventoryPanel"
import { GalleryManagementPanel } from "@/components/dashboard/GalleryManagementPanel"
import { ProductPhotosPanel } from "@/components/dashboard/ProductPhotosPanel"
import { ManagerReport } from "@/components/manager/ManagerReport"
import { ManagerRecordPayment } from "@/components/manager/ManagerRecordPayment"
import { ManagerWalkInQueue } from "@/components/manager/ManagerWalkInQueue"
import { ManagerOrders } from "@/components/manager/ManagerOrders"
import { RestockRequestModal } from "@/components/manager/RestockRequestModal"
import { ManagerRestockRequests } from "@/components/manager/ManagerRestockRequests"
import { AuditLogPanel } from "@/components/dashboard/AuditLogPanel"
import { NotificationBell } from "@/components/dashboard/NotificationBell"
import { formatMk } from "@/components/dashboard/dashboard-data"
import type { StaffMember } from "@/components/manager/manager-data"
import { barbersForBranch } from "@/constants/barbers"
import { fetchBranchPayments, isToday, sumAmount, type Payment } from "@/lib/payments"
import { fetchBookings, todayInBlantyre, type Booking } from "@/lib/bookings"
import { ApiRequestError } from "@/lib/api"
import { toast } from "@/lib/toast"
import {
    adjustInventoryStock,
    createInventoryItem,
    deleteInventoryItem,
    fetchInventory,
    updateInventoryItem,
    type InventoryItem,
} from "@/lib/inventory"
import { addToQueueApi, fetchQueue, removeQueueEntryApi, seatQueueEntryApi, type QueueEntry } from "@/lib/queue"
import { clockApi, fetchClockStatuses, type ClockStatus } from "@/lib/staff"
import { fetchAudit, logAudit, type AuditEntry } from "@/lib/audit"
import { fetchWeeklyCommissions, type BarberCommission } from "@/lib/commissions"
import { fetchOrders, setOrderStatusApi, type OrderStatus, type ProductOrder } from "@/lib/orders"
import { fetchRestockRequests, type RestockRequest } from "@/lib/restock"
import { fetchBranchSettings } from "@/lib/settings"
import { fetchBranchDayToday, setBranchDayToday, type BranchDay } from "@/lib/branch-days"

export type ManagerView = "overview" | "appts" | "payments" | "staff" | "barbers" | "inventory" | "orders" | "gallery" | "shopPhotos" | "report" | "audit"

const VIEW_TITLES: Record<ManagerView, string> = {
    overview: "Today's Overview",
    appts: "Appointments",
    payments: "Record Payment",
    staff: "Staff & Clock-In",
    barbers: "Barbers",
    inventory: "Inventory",
    orders: "Product Orders",
    gallery: "Gallery",
    shopPhotos: "Product Photos",
    report: "Shift Report",
    audit: "Audit Log",
}

interface PaymentPrefill {
    id: number
    customer: string
    service: string
    barber: string
}

export default function ManagerDashboardPage() {
    // Branch is locked to the signed-in manager's branch (set at login).
    const branch = BRANCHES.find((b) => b.id === localStorage.getItem("ff_branch")) ?? BRANCHES[1]

    const [view, setView] = useState<ManagerView>("overview")
    const [branchDay, setBranchDay] = useState<BranchDay | null>(null)
    // Open = the shop trades today and the shift has not been closed yet.
    const shiftOpen = branchDay?.status === "open" && !branchDay.closedAt
    const [clockStatusList, setClockStatusList] = useState<ClockStatus[]>([])
    const [inventory, setInventory] = useState<InventoryItem[]>([])
    const [payments, setPayments] = useState<Payment[]>([])
    const [paymentsLoaded, setPaymentsLoaded] = useState(false)
    const [todaysBookings, setTodaysBookings] = useState<Booking[]>([])
    const [queue, setQueue] = useState<QueueEntry[]>([])
    const [commissions, setCommissions] = useState<BarberCommission[]>([])
    const [orders, setOrders] = useState<ProductOrder[]>([])
    const [restockRequests, setRestockRequests] = useState<RestockRequest[]>([])
    const [restockModalItem, setRestockModalItem] = useState<InventoryItem | null>(null)
    const [paymentPrefill, setPaymentPrefill] = useState<PaymentPrefill | null>(null)
    const [apiError, setApiError] = useState<string | null>(null)
    const [dailyTarget, setDailyTarget] = useState<number | null>(null)
    const [mobileNavOpen, setMobileNavOpen] = useState(false)
    const [auditEntries, setAuditEntries] = useState<AuditEntry[]>([])

    useEffect(() => {
        const role = localStorage.getItem("ff_role")
        if (!role) navigate("login")
        else if (localStorage.getItem("ff_must_change") === "1") navigate("change-password")
        // Owners who land here get their own dashboard (it has no branch JWT scoping).
        else if (role !== "MANAGER") navigate("owner")
    }, [])

    /** 401 bounces to login (stale/expired token); everything else surfaces as the error banner. */
    function handleLoadError(error: unknown, fallback: string) {
        if (error instanceof ApiRequestError && error.status === 401) {
            navigate("login")
            return
        }
        setApiError(error instanceof ApiRequestError ? error.message : fallback)
    }

    const refreshInventory = useCallback(() => {
        fetchInventory()
            .then(setInventory)
            .catch((error: unknown) => handleLoadError(error, "Could not load inventory."))
    }, [])

    const refreshClockStatuses = useCallback(() => {
        fetchClockStatuses()
            .then(setClockStatusList)
            .catch((error: unknown) => handleLoadError(error, "Could not load clock-in statuses."))
    }, [])

    const refreshOrders = useCallback(() => {
        fetchOrders()
            .then(setOrders)
            .catch((error: unknown) => handleLoadError(error, "Could not load product orders."))
    }, [])

    const refreshRestockRequests = useCallback(() => {
        fetchRestockRequests()
            .then(setRestockRequests)
            .catch((error: unknown) => handleLoadError(error, "Could not load restock requests."))
    }, [])

    // Payments, inventory, queue, clock statuses, and commissions all come from the API.
    useEffect(() => {
        fetchBranchPayments()
            .then((loaded) => {
                setPayments(loaded)
                setPaymentsLoaded(true)
            })
            .catch((error: unknown) => handleLoadError(error, "Could not load payments."))
    }, [])

    useEffect(() => {
        fetchBranchDayToday(branch.id)
            .then(setBranchDay)
            .catch((error: unknown) => handleLoadError(error, "Could not load today's shift status."))
    }, [branch.id])

    useEffect(() => {
        refreshInventory()
    }, [refreshInventory])

    useEffect(() => {
        fetchQueue()
            .then(setQueue)
            .catch((error: unknown) => handleLoadError(error, "Could not load the walk-in queue."))
    }, [])

    useEffect(() => {
        fetchBookings(todayInBlantyre())
            .then(setTodaysBookings)
            .catch((error: unknown) => handleLoadError(error, "Could not load today's appointments."))
    }, [])

    useEffect(() => {
        refreshClockStatuses()
    }, [refreshClockStatuses])

    useEffect(() => {
        fetchWeeklyCommissions()
            .then(setCommissions)
            .catch((error: unknown) => handleLoadError(error, "Could not load commissions."))
    }, [])

    useEffect(() => {
        refreshOrders()
    }, [refreshOrders])

    useEffect(() => {
        refreshRestockRequests()
    }, [refreshRestockRequests])

    // Refetched each time the audit view opens so it reflects other devices' actions too.
    useEffect(() => {
        if (view !== "audit") return
        fetchAudit()
            .then(setAuditEntries)
            .catch((error: unknown) => handleLoadError(error, "Could not load the audit log."))
    }, [view])

    useEffect(() => {
        fetchBranchSettings(branch.id)
            .then((settings) => setDailyTarget(settings.dailyRevenueTarget))
            .catch((error: unknown) => handleLoadError(error, "Could not load the branch's daily target."))
    }, [branch.id])

    const todaysPayments = payments.filter((payment) => isToday(payment.timestamp))
    const revenueToday = sumAmount(todaysPayments)
    const lastWeekSameDay = new Date()
    lastWeekSameDay.setDate(lastWeekSameDay.getDate() - 7)
    const revenueSameDayLastWeek = sumAmount(
        payments.filter((payment) => new Date(payment.timestamp).toDateString() === lastWeekSameDay.toDateString()),
    )
    const servicesToday = todaysPayments.filter((payment) => payment.type === "service").length
    const noShowsToday = todaysBookings.filter((booking) => booking.status === "no_show").length

    // This branch's barbers with today's real stats from recorded payments and clock events.
    const staff: StaffMember[] = barbersForBranch(branch.id)
        .filter((barber) => barber.id !== "any")
        .map((barber) => {
            const status = clockStatusList.find((s) => s.barberId === barber.id)
            const mine = todaysPayments.filter(
                (payment) => payment.type === "service" && payment.barber === barber.name,
            )
            const revenue = sumAmount(mine)
            return {
                id: barber.id,
                name: barber.name,
                initial: barber.initial,
                role: barber.specialty,
                clockInTime: status?.clockInTime
                    ? new Date(status.clockInTime).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })
                    : "—",
                clientsToday: mine.length,
                revenueToday: formatMk(revenue),
                rating: barber.rating.toFixed(1),
                sharePct: revenueToday > 0 ? Math.round((revenue / revenueToday) * 100) : 0,
            }
        })

    const clockedIn = staff.map(
        (member) => clockStatusList.find((status) => status.barberId === member.id)?.clockedIn ?? false,
    )
    const clockInTimes = staff.map((member) => (member.clockInTime === "—" ? null : member.clockInTime))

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

    const toggleClock = async (index: number) => {
        const member = staff[index]
        const goingOnDuty = !clockedIn[index]
        try {
            const status = await clockApi(member.id, goingOnDuty ? "in" : "out")
            setClockStatusList((current) => [...current.filter((s) => s.barberId !== status.barberId), status])
            logAudit(
                branch.id,
                goingOnDuty ? "clock_in" : "clock_out",
                `${member.name} clocked ${goingOnDuty ? "in" : "out"}`,
            )
        } catch (error) {
            if (error instanceof ApiRequestError && error.status === 409) {
                refreshClockStatuses()
                return
            }
            handleLoadError(error, "Could not update clock-in status.")
        }
    }

    const adjustInventory = async (item: InventoryItem, delta: number) => {
        try {
            const updated = await adjustInventoryStock(item.id, delta)
            setInventory((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)))
            if (updated.stock !== item.stock) {
                logAudit(branch.id, "inventory_updated", `${updated.name}: stock ${item.stock} → ${updated.stock}`)
            }
            if (updated.stock <= 3 && item.stock > 3) {
                logAudit(branch.id, "inventory_low", `${updated.name} is low on stock (${updated.stock} left)`)
            }
        } catch (error) {
            handleLoadError(error, "Could not update stock.")
        }
    }

    const addInventoryItem = async (input: {
        name: string
        category: string
        stock: number
        price: number
        imageUrl?: string
    }) => {
        try {
            const item = await createInventoryItem(input)
            setInventory((current) => [...current, item])
            logAudit(branch.id, "inventory_updated", `Item added: ${item.name} (${item.stock} in stock @ ${formatMk(item.price)})`)
            if (item.stock <= 3) {
                logAudit(branch.id, "inventory_low", `${item.name} added with low stock (${item.stock} left)`)
            }
            toast.success("Item added")
        } catch (error) {
            handleLoadError(error, "Could not add the item.")
        }
    }

    const removeInventoryItem = async (item: InventoryItem): Promise<boolean> => {
        try {
            await deleteInventoryItem(item.id)
            setInventory((current) => current.filter((entry) => entry.id !== item.id))
            logAudit(branch.id, "inventory_updated", `Item removed: ${item.name}`)
            return true
        } catch (error) {
            handleLoadError(error, "Could not remove the item.")
            return false
        }
    }

    const editInventoryItem = async (item: InventoryItem): Promise<boolean> => {
        try {
            const updated = await updateInventoryItem(item.id, {
                name: item.name,
                category: item.category,
                price: item.price,
                imageUrl: item.imageUrl ?? undefined,
            })
            setInventory((current) => current.map((entry) => (entry.id === updated.id ? updated : entry)))
            logAudit(branch.id, "inventory_updated", `Item updated: ${updated.name}`)
            return true
        } catch (error) {
            handleLoadError(error, "Could not update the item.")
            return false
        }
    }

    const addWalkIn = async (customer: string, service: string, barber: string) => {
        try {
            const entry = await addToQueueApi({ customer, service, barber })
            setQueue((current) => [...current, entry])
            logAudit(branch.id, "walkin_added", `${entry.customer} · ${entry.service} · ${entry.barber}`)
        } catch (error) {
            handleLoadError(error, "Could not add the walk-in.")
        }
    }

    const seatWalkIn = async (entry: QueueEntry) => {
        try {
            const seated = await seatQueueEntryApi(entry.id)
            setQueue((current) => current.filter((item) => item.id !== entry.id))
            logAudit(branch.id, "walkin_seated", `${seated.customer} · ${seated.service} · ${seated.barber}`)
            setPaymentPrefill({ id: seated.id, customer: seated.customer, service: seated.service, barber: seated.barber })
            setView("payments")
            window.scrollTo(0, 0)
        } catch (error) {
            handleLoadError(error, "Could not seat the walk-in.")
        }
    }

    const removeWalkIn = async (entry: QueueEntry) => {
        try {
            await removeQueueEntryApi(entry.id)
            setQueue((current) => current.filter((item) => item.id !== entry.id))
            logAudit(branch.id, "walkin_removed", `${entry.customer} · ${entry.service} · ${entry.barber}`)
        } catch (error) {
            handleLoadError(error, "Could not remove the walk-in.")
        }
    }

    const setOrderStatus = async (order: ProductOrder, status: OrderStatus): Promise<boolean> => {
        try {
            const updated = await setOrderStatusApi(order.id, status)
            setOrders((current) => current.map((o) => (o.id === updated.id ? updated : o)))
            return true
        } catch (error) {
            handleLoadError(error, "Could not update the order status.")
            return false
        }
    }

    function saveBranchDay(status: "open" | "closed", shiftEnded = false) {
        setBranchDayToday(branch.id, status, shiftEnded)
            .then(setBranchDay)
            .catch((error: unknown) => {
                toast.error(error instanceof ApiRequestError ? error.message : "Could not save the shift status.")
            })
    }
    const pendingOrdersCount = orders.filter((o) => o.status === "pending").length

    return (
        <div className="ff-dash flex min-h-screen bg-background font-sans text-foreground">
            <div className="ff-dash-ambient" aria-hidden="true" />
            <ManagerSidebar
                branchName={branch.name}
                view={view}
                onNav={nav}
                shiftOpen={shiftOpen}
                shopClosed={branchDay?.status === "closed"}
                shiftNotStarted={branchDay !== null && branchDay.status === null}
                shiftLoaded={branchDay !== null}
                onToggleShift={() => saveBranchDay("open", shiftOpen)}
                onMarkShopClosed={() => saveBranchDay("closed")}
                pendingOrdersCount={pendingOrdersCount}
                mobileOpen={mobileNavOpen}
                onCloseMobile={() => setMobileNavOpen(false)}
            />

            <main className="relative min-h-screen flex-1 overflow-y-auto bg-background">
                {/* Top bar */}
                <div className="sticky top-0 z-40 grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1.5 bg-background/85 px-7 py-2.5 backdrop-blur-md max-sm:px-4 sm:flex sm:h-[60px] sm:justify-between sm:py-0">
                    <div className="contents sm:flex sm:items-center sm:gap-3">
                        <Button
                            variant="ghost"
                            size="icon"
                            className="col-start-1 row-start-1 lg:hidden"
                            onClick={() => setMobileNavOpen(true)}
                            aria-label="Open navigation"
                        >
                            <svg width="18" height="18" viewBox="0 0 16 16" fill="none">
                                <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                            </svg>
                        </Button>
                        <div className="contents sm:block">
                            <h1 className="col-start-2 row-start-1 truncate font-sans text-[22px] font-semibold tracking-[-0.01em] text-foreground max-sm:text-[20px]">{VIEW_TITLES[view]}</h1>
                            <p className="col-span-2 col-start-1 row-start-2 mt-px truncate text-[11px] text-muted-foreground sm:mt-0.5">{branch.name} · {today}</p>
                        </div>
                    </div>
                    <div className="contents sm:flex sm:items-center sm:gap-2.5">
                        <div className="col-start-3 row-start-1 flex justify-end">
                        <NotificationBell branchId={branch.id} />
                        </div>
                        <button
                            onClick={() => nav("report")}
                            className="neu-btn-primary col-start-3 row-start-2 cursor-pointer whitespace-nowrap rounded-xl px-4 py-2 text-[13px] font-semibold sm:text-xs"
                        >
                            <span className="sm:hidden">Day report</span>
                            <span className="max-sm:hidden">End-of-day report</span>
                        </button>
                    </div>
                </div>

                <div className="px-8 py-7 max-md:px-4">
                    {apiError && (
                        <div className="mb-[18px] flex items-center gap-3 rounded-2xl neu-inset px-5 py-4">
                            <p className="text-[13px] font-medium text-red-700">{apiError}</p>
                            <button
                                onClick={() => setApiError(null)}
                                className="ml-auto cursor-pointer bg-transparent p-1 text-red-400 hover:text-red-700"
                            >
                                ✕
                            </button>
                        </div>
                    )}
                    <motion.div
                        key={view}
                        // No blur/filter here: a leftover filter would trap the fixed-position modals inside this box.
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
                    >
                        {view === "overview" && (
                            <ManagerOverview
                                staff={staff}
                                clockedIn={clockedIn}
                                onNav={nav}
                                revenueToday={revenueToday}
                                revenueSameDayLastWeek={revenueSameDayLastWeek}
                                paymentsLoaded={paymentsLoaded}
                                servicesToday={servicesToday}
                                paymentsToday={todaysPayments.length}
                                dailyTarget={dailyTarget}
                                appointments={todaysBookings}
                                walkInsWaiting={queue.length}
                                noShowsToday={noShowsToday}
                                walkInQueue={
                                    <ManagerWalkInQueue
                                        queue={queue}
                                        staff={staff}
                                        onAdd={(customer, service, barber) => void addWalkIn(customer, service, barber)}
                                        onSeat={(entry) => void seatWalkIn(entry)}
                                        onRemove={(entry) => void removeWalkIn(entry)}
                                    />
                                }
                            />
                        )}
                        {view === "appts" && <ManagerAppointments branchId={branch.id} />}
                        {view === "payments" && (
                            <ManagerRecordPayment
                                key={paymentPrefill?.id ?? "blank"}
                                branchId={branch.id}
                                staff={staff}
                                payments={payments}
                                onChange={setPayments}
                                inventory={inventory}
                                onInventoryRefresh={refreshInventory}
                                initial={paymentPrefill ?? undefined}
                            />
                        )}
                        {view === "staff" && (
                            <ManagerStaff
                                staff={staff}
                                clockedIn={clockedIn}
                                clockInTimes={clockInTimes}
                                onToggleClock={(index) => void toggleClock(index)}
                                revenueToday={formatMk(revenueToday)}
                                commissions={commissions}
                            />
                        )}
                        {view === "barbers" && <ManagerBarbers branch={branch} />}
                        {view === "inventory" && (
                            <>
                                <InventoryPanel
                                    inventory={inventory}
                                    onAdjust={(item, delta) => void adjustInventory(item, delta)}
                                    onAddItem={(input) => void addInventoryItem(input)}
                                    onRemove={(item) => removeInventoryItem(item)}
                                    onEdit={(item) => editInventoryItem(item)}
                                    canRequestRestock
                                    onRequestRestock={(item) => setRestockModalItem(item)}
                                />
                                <div className="mt-5">
                                    <ManagerRestockRequests requests={restockRequests} />
                                </div>
                            </>
                        )}
                        {view === "orders" && (
                            <ManagerOrders orders={orders} onSetStatus={(order, status) => setOrderStatus(order, status)} />
                        )}
                        {view === "gallery" && <GalleryManagementPanel />}
                        {view === "shopPhotos" && <ProductPhotosPanel />}
                        {view === "report" && (
                            <ManagerReport
                                branchName={branch.name}
                                today={today}
                                shiftOpen={shiftOpen}
                                staff={staff}
                                clockedIn={clockedIn}
                                commissions={commissions}
                                revenueToday={revenueToday}
                                clientsToday={todaysPayments.length}
                                noShowsToday={noShowsToday}
                            />
                        )}
                        {view === "audit" && <AuditLogPanel entries={auditEntries} />}
                    </motion.div>
                </div>
            </main>

            {restockModalItem && (
                <RestockRequestModal
                    item={restockModalItem}
                    onClose={() => setRestockModalItem(null)}
                    onSubmitted={(request) => setRestockRequests((current) => [request, ...current])}
                />
            )}
        </div>
    )
}
