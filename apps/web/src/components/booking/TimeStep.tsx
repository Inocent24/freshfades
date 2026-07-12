import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { BackButton, CancelButton, ContinueButton } from "@/components/booking/StepControls"
import { ApiRequestError } from "@/lib/api"
import { fetchAvailableSlots, todayInBlantyre } from "@/lib/bookings"

export function TimeStep({
    contextLine,
    branchId,
    barberName,
    date,
    onDateChange,
    selected,
    onSelect,
    onBack,
    onContinue,
}: {
    /** "Branch · Service · Barber" summary shown under the heading. */
    contextLine: string
    branchId: string
    barberName: string
    date: string
    onDateChange: (date: string) => void
    selected: string | null
    onSelect: (time: string) => void
    onBack: () => void
    onContinue: () => void
}) {
    const [slots, setSlots] = useState<string[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        if (!branchId || !barberName || !date) return
        let cancelled = false
        setLoading(true)
        setError(null)
        fetchAvailableSlots({ branchId, barber: barberName, date })
            .then((result) => {
                if (cancelled) return
                setSlots(result)
            })
            .catch((err) => {
                if (cancelled) return
                setError(err instanceof ApiRequestError ? err.message : "Could not load available times — please try again.")
            })
            .finally(() => {
                if (cancelled) return
                setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [branchId, barberName, date])

    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className="mb-2 font-serif text-[26px] text-foreground">Choose a Time</h2>
                <p className="mb-9 text-sm text-muted-foreground/60">{contextLine}</p>

                <div className="mb-7">
                    <label className="mb-2.5 block text-[10px] tracking-[2px] text-muted-foreground">DATE</label>
                    <input
                        type="date"
                        min={todayInBlantyre()}
                        value={date}
                        onChange={(event) => onDateChange(event.target.value)}
                        className="w-full rounded-md border border-white/[0.12] bg-white/[0.04] px-4 py-3.5 font-sans text-[15px] text-foreground outline-none [color-scheme:dark] focus:border-primary"
                    />
                </div>

                {loading ? (
                    <div className="mb-10 py-10 text-center text-sm text-muted-foreground">Loading available times…</div>
                ) : error ? (
                    <div className="mb-10 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-3">
                        <p className="text-[13px] font-medium text-destructive">{error}</p>
                    </div>
                ) : slots.length === 0 ? (
                    <div className="mb-10 py-10 text-center text-sm text-muted-foreground">
                        No available slots for this date. Please choose another date or barber.
                    </div>
                ) : (
                    <div className="mb-10 grid grid-cols-4 gap-2.5 max-sm:grid-cols-2">
                        {slots.map((slot) => {
                            const active = selected === slot
                            return (
                                <button
                                    key={slot}
                                    onClick={() => onSelect(slot)}
                                    className={cn(
                                        "cursor-pointer rounded-xl py-3.5 text-center font-sans text-[15px] font-medium tabular-nums",
                                        active
                                            ? "border-2 border-primary bg-primary/[0.08] text-foreground"
                                            : "border border-white/[0.08] bg-white/[0.025] text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    {slot}
                                </button>
                            )
                        })}
                    </div>
                )}

                <div className="flex gap-3">
                    <BackButton onClick={onBack} />
                    <ContinueButton enabled={selected !== null} onClick={onContinue}>
                        CONTINUE →
                    </ContinueButton>
                    <CancelButton />
                </div>
            </div>
        </section>
    )
}
