import { useEffect, useId, useState } from "react"
import { cn } from "@/lib/utils"
import { Modal } from "@/components/dashboard/primitives"
import { ApiRequestError } from "@/lib/api"
import { MALAWI_PHONE_ERROR, normalizeMalawiPhone } from "@/lib/phone"
import { MalawiPhoneInput } from "@/components/MalawiPhoneInput"
import { createBookingApi, fetchAvailableSlots, formatBookingDay, type Booking } from "@/lib/bookings"
import { BOOKABLE_SERVICES } from "@/constants/services"
import { fetchServices, isAddonName } from "@/lib/services"
import { fetchActiveBarbersForBranch, type Barber } from "@/lib/staff"

const inputClass =
    "w-full rounded-md border border-border bg-card px-3 py-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"

export function NewBookingModal({
    branchId,
    date,
    onClose,
    onCreated,
}: {
    branchId: string
    /** The day to book, YYYY-MM-DD. */
    date: string
    onClose: () => void
    onCreated: (booking: Booking) => void
}) {
    const fieldId = useId()
    const [customerName, setCustomerName] = useState("")
    const [customerPhone, setCustomerPhone] = useState("")
    const [service, setService] = useState("")
    const [barber, setBarber] = useState("")
    const [timeSlot, setTimeSlot] = useState("")
    const [phoneTouched, setPhoneTouched] = useState(false)
    const [notes, setNotes] = useState("")
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [slots, setSlots] = useState<string[]>([])
    const [slotsLoading, setSlotsLoading] = useState(false)
    // null until loaded, so an empty list only ever means the branch has no barbers.
    const [barbers, setBarbers] = useState<Barber[] | null>(null)
    const [serviceNames, setServiceNames] = useState<string[]>([])

    useEffect(() => {
        let cancelled = false
        fetchServices("in-shop")
            .then((result) => {
                if (cancelled) return
                setServiceNames(result.filter((s) => !isAddonName(s.name)).map((s) => s.name))
            })
            .catch(() => {
                if (cancelled) return
                setServiceNames(BOOKABLE_SERVICES.map((s) => s.name))
            })
        return () => {
            cancelled = true
        }
    }, [])

    useEffect(() => {
        let cancelled = false
        fetchActiveBarbersForBranch(branchId)
            .then((result) => {
                if (cancelled) return
                setBarbers(result)
            })
            .catch(() => {
                if (cancelled) return
                setError("Could not load barbers. Close this and try again.")
            })
        return () => {
            cancelled = true
        }
    }, [branchId])

    // Available times are barber-specific — refetch whenever the assigned barber changes,
    // and drop any previously chosen time slot since it may no longer be valid.
    const slotsKey = `${branchId}|${barber}|${date}`
    const [slotsLoadedFor, setSlotsLoadedFor] = useState(slotsKey)
    if (slotsLoadedFor !== slotsKey) {
        setSlotsLoadedFor(slotsKey)
        setTimeSlot("")
        if (!barber) setSlots([])
        else setSlotsLoading(true)
    }

    useEffect(() => {
        if (!barber) return
        let cancelled = false
        fetchAvailableSlots({ branchId, barber, date })
            .then((result) => {
                if (cancelled) return
                setSlots(result)
            })
            .catch(() => {
                if (cancelled) return
                setSlots([])
            })
            .finally(() => {
                if (cancelled) return
                setSlotsLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [branchId, barber, date])

    const normalisedPhone = normalizeMalawiPhone(customerPhone)
    const phoneError = normalisedPhone === null && phoneTouched ? MALAWI_PHONE_ERROR : null
    const noBarbers = barbers?.length === 0
    const ready = !noBarbers && customerName.trim().length > 0 && normalisedPhone !== null && service !== "" && barber !== "" && timeSlot !== ""

    const submit = async () => {
        if (submitting) return
        if (normalisedPhone === null) {
            setPhoneTouched(true)
            return
        }
        if (!ready) return
        setSubmitting(true)
        setError(null)
        try {
            const booking = await createBookingApi({
                branchId,
                service,
                barber,
                customerName: customerName.trim(),
                customerPhone: normalisedPhone,
                bookingDate: date,
                timeSlot,
                notes: notes.trim() || undefined,
            })
            onCreated(booking)
            onClose()
        } catch (err) {
            setError(err instanceof ApiRequestError
                    ? err.message.includes(MALAWI_PHONE_ERROR)
                        ? MALAWI_PHONE_ERROR
                        : err.message
                    : "Could not create the booking.")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <Modal title="New booking" onClose={onClose}>
            <div className="flex flex-col gap-3.5">
                <p className="text-[13px] text-muted-foreground">
                    Booking for <span className="font-semibold text-foreground">{formatBookingDay(date)}</span>
                </p>
                <div>
                    <label htmlFor={`${fieldId}-name`} className="mb-[5px] block text-xs font-medium text-muted-foreground">Customer name</label>
                    <input
                        id={`${fieldId}-name`}
                        autoComplete="off"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Chikondi Nyirenda"
                        className={inputClass}
                    />
                </div>
                <div>
                    <label htmlFor={`${fieldId}-phone`} className="mb-[5px] block text-xs font-medium text-muted-foreground">Customer phone</label>
                    <MalawiPhoneInput
                        id={`${fieldId}-phone`}
                        describedBy={phoneError ? `${fieldId}-phone-error` : undefined}
                        value={customerPhone}
                        onChange={setCustomerPhone}
                        onBlur={() => setPhoneTouched(true)}
                        invalid={!!phoneError}
                        className="w-full rounded-md border border-input bg-background neu-inset focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--ring)]"
                        prefixClassName="border-r border-border pl-3 pr-2.5 text-[13px] text-foreground"
                        inputClassName="!border-0 !bg-transparent !shadow-none py-2 pl-2.5 pr-3 text-[13px] text-foreground placeholder:text-muted-foreground focus-visible:!outline-none"
                    />
                    {phoneError && (
                        <p id={`${fieldId}-phone-error`} role="alert" className="mt-1.5 text-[12px] font-medium text-destructive">{phoneError}</p>
                    )}
                </div>
                <div>
                    <label htmlFor={`${fieldId}-service`} className="mb-[5px] block text-xs font-medium text-muted-foreground">Service</label>
                    <select id={`${fieldId}-service`} value={service} onChange={(e) => setService(e.target.value)} className={cn(inputClass, "cursor-pointer")}>
                        <option value="" disabled>Select a service…</option>
                        {serviceNames.map((name) => (
                            <option key={name} value={name}>{name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor={`${fieldId}-barber`} className="mb-[5px] block text-xs font-medium text-muted-foreground">Barber</label>
                    <select id={`${fieldId}-barber`} value={barber} onChange={(e) => setBarber(e.target.value)} className={cn(inputClass, "cursor-pointer")}>
                        <option value="" disabled>Assign a barber…</option>
                        {barbers?.map((b) => (
                            <option key={b.id} value={b.name}>{b.name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <label htmlFor={`${fieldId}-time`} className="mb-[5px] block text-xs font-medium text-muted-foreground">Time slot</label>
                    {noBarbers ? (
                        <p role="alert" className="text-[12px] font-medium text-destructive">This branch has no barbers. Add a barber before booking.</p>
                    ) : (
                        <select id={`${fieldId}-time`} value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} className={cn(inputClass, "cursor-pointer")}>
                            {slotsLoading ? (
                                <option value="" disabled>Loading…</option>
                            ) : barber === "" ? (
                                <option value="" disabled>Select a barber first…</option>
                            ) : slots.length === 0 ? (
                                <option value="" disabled>No available times</option>
                            ) : (
                                <>
                                    <option value="" disabled>Select a time…</option>
                                    {slots.map((slot) => (
                                        <option key={slot} value={slot}>{slot}</option>
                                    ))}
                                </>
                            )}
                        </select>
                    )}
                </div>
                <div>
                    <label htmlFor={`${fieldId}-notes`} className="mb-[5px] block text-xs font-medium text-muted-foreground">Notes (optional)</label>
                    <textarea
                        id={`${fieldId}-notes`}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. Prefers a shorter fade on the sides"
                        rows={3}
                        className={cn(inputClass, "resize-none")}
                    />
                </div>

                {error && <p role="alert" className="text-[12px] font-medium text-destructive">{error}</p>}

                <div className="flex gap-2.5">
                    <button
                        onClick={() => void submit()}
                        disabled={!ready || submitting}
                        className="neu-btn-primary flex-1 cursor-pointer rounded-xl p-3 text-[12px] font-bold disabled:opacity-60"
                    >
                        {submitting ? "Creating…" : "Create booking"}
                    </button>
                    <button
                        onClick={onClose}
                        className="neu-btn flex-1 cursor-pointer rounded-xl p-3 text-[12px] font-semibold text-muted-foreground"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </Modal>
    )
}
