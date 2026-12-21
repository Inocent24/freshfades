import { useEffect, useId, useState } from "react"
import { cn } from "@/lib/utils"
import { BackButton, CancelButton, ContinueButton, StepActions } from "@/components/booking/StepControls"
import { ApiRequestError } from "@/lib/api"
import { fetchAvailableSlots, todayInBlantyre } from "@/lib/bookings"
import { MAX_BOOKING_DAYS_AHEAD, addDays, bookingDateError } from "@/lib/booking-date"

export function TimeStep({
    contextLine,
    branchId,
    barberName,
    date,
    onDateChange,
    onNoTimesToday,
    showingTomorrow,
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
    /** Set while the customer hasn't picked a date: called when today turns out to have no times. */
    onNoTimesToday?: () => void
    showingTomorrow: boolean
    selected: string | null
    onSelect: (time: string) => void
    onBack: () => void
    onContinue: () => void
}) {
    const [slots, setSlots] = useState<string[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const dateId = useId()
    const dateErrorId = useId()
    const today = todayInBlantyre()
    // A typed date can be unreal (31 Feb), past, or years away; only a valid one loads times.
    const dateError = date ? bookingDateError(date, today) : "Please choose a date."

    const slotsKey = branchId && barberName && date && !dateError ? `${branchId}|${barberName}|${date}` : null
    const [slotsRequestedFor, setSlotsRequestedFor] = useState<string | null>(null)
    if (slotsRequestedFor !== slotsKey) {
        setSlotsRequestedFor(slotsKey)
        if (slotsKey) {
            setLoading(true)
            setError(null)
        }
    }

    useEffect(() => {
        if (!branchId || !barberName || !date || dateError) return
        let cancelled = false
        // Stays in the loading state while moving to tomorrow, so "no slots" never flashes.
        let movingOn = false
        fetchAvailableSlots({ branchId, barber: barberName, date })
            .then((result) => {
                if (cancelled) return
                if (result.length === 0 && date === today && onNoTimesToday) {
                    movingOn = true
                    onNoTimesToday()
                    return
                }
                setSlots(result)
            })
            .catch((err) => {
                if (cancelled) return
                setError(err instanceof ApiRequestError ? err.message : "Could not load available times — please try again.")
            })
            .finally(() => {
                if (cancelled || movingOn) return
                setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [branchId, barberName, date, dateError, today, onNoTimesToday])

    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className="mb-2 font-condensed text-[clamp(28px,4vw,44px)] uppercase leading-[0.92] text-foreground">Choose a Time</h2>
                <p className="mb-9 text-sm text-muted-foreground">{contextLine}</p>

                <div className="mb-7">
                    <label htmlFor={dateId} className="mb-2.5 block text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">DATE</label>
                    <input
                        id={dateId}
                        type="date"
                        min={today}
                        max={addDays(today, MAX_BOOKING_DAYS_AHEAD)}
                        aria-invalid={!!dateError}
                        aria-describedby={dateError ? dateErrorId : undefined}
                        value={date}
                        onChange={(event) => onDateChange(event.target.value)}
                        className="w-full rounded-[14px] border-2 border-ff-ink/70 bg-ff-paper px-4 py-3.5 font-sans text-[15px] text-foreground focus:border-ff-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ff-ink"
                    />
                    {dateError && (
                        <p id={dateErrorId} role="alert" className="mt-2 text-[13px] font-medium text-destructive">
                            {dateError}
                        </p>
                    )}
                </div>

                {showingTomorrow && date === addDays(today, 1) && (
                    <p role="status" className="mb-4 text-sm font-medium text-foreground">No times left today. Showing tomorrow.</p>
                )}

                {dateError ? null : loading ? (
                    <div role="status" className="mb-10 py-10 text-center text-sm text-muted-foreground">Loading available times…</div>
                ) : error ? (
                    <div className="mb-10 flex items-center gap-2 rounded-[20px] border-2 border-destructive bg-ff-paper px-3.5 py-3">
                        <p role="alert" className="text-[13px] font-medium text-destructive">{error}</p>
                    </div>
                ) : slots.length === 0 ? (
                    <div role="status" className="mb-10 py-10 text-center text-sm text-muted-foreground">
                        No available slots for this date. Please choose another date or barber.
                    </div>
                ) : (
                    <div className="mb-10 grid grid-cols-4 gap-2.5 max-sm:grid-cols-2">
                        {slots.map((slot) => {
                            const active = selected === slot
                            return (
                                <button
                                    key={slot}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => onSelect(slot)}
                                    className={cn(
                                        "cursor-pointer rounded-[14px] py-3.5 text-center font-sans text-[15px] font-medium tabular-nums",
                                        active
                                            ? "border-2 border-ff-ink bg-ff-ink text-ff-beige"
                                            : "border-2 border-ff-ink/20 bg-card text-foreground hover:border-ff-ink",
                                    )}
                                >
                                    {slot}
                                </button>
                            )
                        })}
                    </div>
                )}

                <StepActions>
                    <BackButton onClick={onBack} />
                    <ContinueButton enabled={selected !== null && !dateError} onClick={onContinue}>
                        CONTINUE →
                    </ContinueButton>
                    <CancelButton />
                </StepActions>
            </div>
        </section>
    )
}
