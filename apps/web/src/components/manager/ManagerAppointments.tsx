import { useState } from "react"
import { Badge, Card } from "@/components/dashboard/primitives"
import { APPT_STATUS_TONE } from "@/components/dashboard/dashboard-data"
import { APPOINTMENTS, type ManagerAppt } from "@/components/manager/manager-data"
import { BARBERS } from "@/constants/barbers"

const GRID = "grid grid-cols-[80px_1fr_1.2fr_1fr_0.8fr_0.8fr_100px] items-center gap-2"

const STATUS_OPTIONS = ["All Statuses", "Confirmed", "In Progress", "Completed", "No-show"]

const selectClass =
    "cursor-pointer rounded-md border border-border bg-card px-3 py-[7px] text-[13px] text-foreground outline-none focus:border-primary"

export function ManagerAppointments() {
    const [appts, setAppts] = useState<ManagerAppt[]>(APPOINTMENTS)
    const [statusFilter, setStatusFilter] = useState("All Statuses")
    const [barberFilter, setBarberFilter] = useState("All Barbers")

    const filtered = appts.filter(
        (appt) =>
            (statusFilter === "All Statuses" || appt.status === statusFilter.toUpperCase()) &&
            (barberFilter === "All Barbers" || appt.barber === barberFilter),
    )

    const markDone = (target: ManagerAppt) => {
        setAppts((current) =>
            current.map((appt) => (appt === target ? { ...appt, status: "COMPLETED" } : appt)),
        )
    }

    return (
        <div>
            <Card className="mb-[18px] flex flex-wrap items-center gap-2.5 px-5 py-4">
                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={selectClass}>
                    {STATUS_OPTIONS.map((option) => (
                        <option key={option}>{option}</option>
                    ))}
                </select>
                <select value={barberFilter} onChange={(event) => setBarberFilter(event.target.value)} className={selectClass}>
                    <option>All Barbers</option>
                    {BARBERS.filter((barber) => barber.id !== "any").map((barber) => (
                        <option key={barber.id}>{barber.name}</option>
                    ))}
                </select>
                <div className="flex-1" />
                <button className="cursor-pointer rounded-md border-none bg-primary px-5 py-2 text-xs font-bold tracking-[1px] text-primary-foreground">
                    + NEW BOOKING
                </button>
            </Card>

            <Card className="overflow-hidden">
                <div className={`${GRID} border-b border-border bg-muted px-5 py-3`}>
                    {["TIME", "CLIENT", "SERVICE", "BARBER", "PRICE", "STATUS", "ACTION"].map((header) => (
                        <span key={header} className="text-[10px] font-bold tracking-[0.8px] text-muted-foreground">
                            {header}
                        </span>
                    ))}
                </div>
                {filtered.map((appt) => (
                    <div key={`${appt.time}-${appt.client}`} className={`${GRID} border-b border-muted px-5 py-3.5 last:border-b-0`}>
                        <span className="text-[13px] font-semibold text-foreground">{appt.time}</span>
                        <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-foreground">{appt.client}</p>
                            <p className="truncate text-[11px] text-muted-foreground">{appt.phone}</p>
                        </div>
                        <span className="truncate text-xs text-muted-foreground">{appt.service}</span>
                        <span className="truncate text-xs text-muted-foreground">{appt.barber}</span>
                        <span className="text-[13px] font-semibold tabular-nums text-foreground">{appt.price}</span>
                        <span>
                            <Badge tone={APPT_STATUS_TONE[appt.status]}>{appt.status}</Badge>
                        </span>
                        <button
                            onClick={() => markDone(appt)}
                            disabled={appt.status === "COMPLETED"}
                            className="cursor-pointer rounded-[5px] border border-border bg-transparent px-2.5 py-[5px] text-[11px] font-medium text-muted-foreground hover:text-foreground disabled:cursor-default disabled:opacity-40"
                        >
                            Mark done
                        </button>
                    </div>
                ))}
                {filtered.length === 0 && (
                    <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">No appointments match these filters.</p>
                )}
            </Card>
        </div>
    )
}
