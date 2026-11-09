import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Modal } from "@/components/dashboard/primitives"
import { ApiRequestError } from "@/lib/api"
import { MALAWI_PHONE_ERROR, normalizeMalawiPhone } from "@/lib/phone"
import { MalawiPhoneInput } from "@/components/MalawiPhoneInput"
import { createBookingApi, fetchAvailableSlots, todayInBlantyre, type Booking } from "@/lib/bookings"
import { BOOKABLE_SERVICES } from "@/constants/services"
import { fetchServices, isAddonName } from "@/lib/services"
import { fetchActiveBarbersForBranch, type Barber } from "@/lib/staff"

const inputClass =
    "w-full rounded-md border border-border bg-card px-3 py-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"

export function NewBookingModal({
    branchId,
    onClose,
    onCreated,
}: {
    branchId: string
    onClose: () => void
    onCreated: (booking: Booking) => void
}) {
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
    const [barbers, setBarbers] = useState<Barber[]>([])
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
    const slotsKey = `${branchId}|${barber}`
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
        fetchAvailableSlots({ branchId, barber, date: todayInBlantyre() })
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
    }, [branchId, barber])

    const normalisedPhone = normalizeMalawiPhone(customerPhone)
    const phoneError = normalisedPhone === null && phoneTouched ? MALAWI_PHONE_ERROR : null
    const ready = customerName.trim().length > 0 && normalisedPhone !== null && service !== "" && barber !== "" && timeSlot !== ""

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
                <div>
                    <p className="mb-[5px] text-xs font-medium text-muted-foreground">Customer name</p>
                    <input
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="e.g. Chikondi Nyirenda"
                        className={inputClass}
                    />
                </div>
                <div>
                    <p className="mb-[5px] text-xs font-medium text-muted-foreground">Customer phone</p>
                    <MalawiPhoneInput
                        value={customerPhone}
                        onChange={setCustomerPhone}
                        onBlur={() => setPhoneTouched(true)}
                        invalid={!!phoneError}
                        className="w-full rounded-md bg-background neu-inset focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--ring)]"
                        prefixClassName="border-r border-border pl-3 pr-2.5 text-[13px] text-foreground"
                        inputClassName="!bg-transparent !shadow-none py-2 pl-2.5 pr-3 text-[13px] text-foreground placeholder:text-muted-foreground/50 focus-visible:!outline-none"
                    />
                    {phoneError && (
                        <p role="alert" className="mt-1.5 text-[12px] font-medium text-red-600">{phoneError}</p>
                    )}
                </div>
                <div>
                    <p className="mb-[5px] text-xs font-medium text-muted-foreground">Service</p>
                    <select value={service} onChange={(e) => setService(e.target.value)} className={cn(inputClass, "cursor-pointer")}>
                        <option value="" disabled>Select a service…</option>
                        {serviceNames.map((name) => (
                            <option key={name} value={name}>{name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <p className="mb-[5px] text-xs font-medium text-muted-foreground">Barber</p>
                    <select value={barber} onChange={(e) => setBarber(e.target.value)} className={cn(inputClass, "cursor-pointer")}>
                        <option value="" disabled>Assign a barber…</option>
                        {barbers.map((b) => (
                            <option key={b.id} value={b.name}>{b.name}</option>
                        ))}
                    </select>
                </div>
                <div>
                    <p className="mb-[5px] text-xs font-medium text-muted-foreground">Time slot</p>
                    <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} className={cn(inputClass, "cursor-pointer")}>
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
                </div>
                <div>
                    <p className="mb-[5px] text-xs font-medium text-muted-foreground">Notes (optional)</p>
                    <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. Prefers a shorter fade on the sides"
                        rows={3}
                        className={cn(inputClass, "resize-none")}
                    />
                </div>

                {error && <p className="text-[12px] font-medium text-red-600">{error}</p>}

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
