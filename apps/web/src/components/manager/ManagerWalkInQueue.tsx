import { useState } from "react"
import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"
import { BOOKABLE_SERVICES } from "@/constants/services"
import { WAIT_PER_CLIENT_MIN, type QueueEntry } from "@/lib/queue"
import type { StaffMember } from "@/components/manager/manager-data"

const inputClass =
    "w-full rounded-md border border-border bg-card px-3 py-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"

export function ManagerWalkInQueue({
    queue,
    staff,
    onAdd,
    onSeat,
    onRemove,
}: {
    queue: QueueEntry[]
    staff: StaffMember[]
    onAdd: (customer: string, service: string, barber: string) => void
    onSeat: (entry: QueueEntry) => void
    onRemove: (entry: QueueEntry) => void
}) {
    const [customer, setCustomer] = useState("")
    const [service, setService] = useState("")
    const [barber, setBarber] = useState("")
    const [confirmingRemove, setConfirmingRemove] = useState<string | null>(null)

    const ready = service !== "" && barber !== ""

    const add = () => {
        if (!ready) return
        onAdd(customer.trim() || "Walk-in", service, barber)
        setCustomer("")
        setService("")
        setBarber("")
    }

    return (
        <Card className="mb-5 p-[22px]">
            <div className="mb-4 flex items-center justify-between">
                <h3 className="font-sans text-sm font-bold text-foreground">Walk-in Queue</h3>
                <span className="text-[11px] text-muted-foreground">
                    {queue.length} waiting · ~{WAIT_PER_CLIENT_MIN} min per client
                </span>
            </div>

            {/* Add form */}
            <div className="mb-4 grid grid-cols-[1.2fr_1.4fr_1.2fr_auto] items-end gap-2.5 max-md:grid-cols-1">
                <div>
                    <p className="mb-[5px] text-[10px] font-semibold tracking-[1px] text-muted-foreground">NAME (OPTIONAL)</p>
                    <input value={customer} onChange={(e) => setCustomer(e.target.value)} placeholder="Walk-in" className={inputClass} />
                </div>
                <div>
                    <p className="mb-[5px] text-[10px] font-semibold tracking-[1px] text-muted-foreground">SERVICE</p>
                    <select value={service} onChange={(e) => setService(e.target.value)} className={`${inputClass} cursor-pointer`}>
                        <option value="" disabled>Select a service…</option>
                        {BOOKABLE_SERVICES.map((option) => (
                            <option key={option.name} value={option.name}>{option.name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <p className="mb-[5px] text-[10px] font-semibold tracking-[1px] text-muted-foreground">BARBER</p>
                    <select value={barber} onChange={(e) => setBarber(e.target.value)} className={`${inputClass} cursor-pointer`}>
                        <option value="" disabled>Assign a barber…</option>
                        {staff.map((member) => (
                            <option key={member.id} value={member.name}>{member.name}</option>
                        ))}
                    </select>
                </div>
                <button
                    onClick={add}
                    disabled={!ready}
                    className={cn(
                        "rounded-md border-none px-5 py-[9px] text-[11px] font-bold tracking-[1px]",
                        ready
                            ? "cursor-pointer bg-primary text-primary-foreground hover:brightness-110"
                            : "cursor-not-allowed bg-border text-muted-foreground",
                    )}
                >
                    + ADD TO QUEUE
                </button>
            </div>

            {/* Queue list */}
            {queue.length === 0 ? (
                <p className="rounded-lg bg-muted px-4 py-5 text-center text-[13px] text-muted-foreground">
                    No walk-ins waiting.
                </p>
            ) : (
                <div className="flex flex-col gap-2">
                    {queue.map((entry, index) => (
                        <div key={entry.id} className="flex items-center gap-3 rounded-lg bg-muted px-3.5 py-2.5">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/15">
                                <span className="text-xs font-bold text-primary">{index + 1}</span>
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-[13px] font-semibold text-foreground">{entry.customer}</p>
                                <p className="truncate text-[11px] text-muted-foreground">
                                    {entry.service} · {entry.barber}
                                </p>
                            </div>
                            <div className="shrink-0 text-right">
                                <p className="text-[11px] tabular-nums text-muted-foreground">
                                    Added {new Date(entry.addedAt).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
                                </p>
                                <p className="text-[11px] font-semibold text-foreground">
                                    {index === 0 ? "Next up" : `~${index * WAIT_PER_CLIENT_MIN} min wait`}
                                </p>
                            </div>
                            <button
                                onClick={() => onSeat(entry)}
                                className="shrink-0 cursor-pointer rounded-[5px] border-none bg-primary px-3.5 py-[7px] text-[10px] font-bold tracking-[1px] text-primary-foreground hover:brightness-110"
                            >
                                SEAT
                            </button>
                            {confirmingRemove === entry.id ? (
                                <span className="flex shrink-0 gap-1">
                                    <button
                                        onClick={() => {
                                            onRemove(entry)
                                            setConfirmingRemove(null)
                                        }}
                                        className="cursor-pointer rounded-[4px] border-none bg-red-500 px-2 py-1 text-[10px] font-bold text-white"
                                    >
                                        YES
                                    </button>
                                    <button
                                        onClick={() => setConfirmingRemove(null)}
                                        className="cursor-pointer rounded-[4px] border border-border bg-transparent px-2 py-1 text-[10px] text-muted-foreground"
                                    >
                                        NO
                                    </button>
                                </span>
                            ) : (
                                <button
                                    onClick={() => setConfirmingRemove(entry.id)}
                                    title="Remove from queue"
                                    className="shrink-0 cursor-pointer rounded-[4px] bg-transparent p-1 text-base text-muted-foreground/40 hover:text-red-500"
                                >
                                    ✕
                                </button>
                            )}
                        </div>
                    ))}
                </div>
            )}
        </Card>
    )
}
