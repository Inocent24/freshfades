import { useEffect, useRef, useState } from "react"
import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { BookingHeader } from "@/components/booking/BookingHeader"
import { BranchStep } from "@/components/booking/BranchStep"
import { ServiceStep } from "@/components/booking/ServiceStep"
import { BarberStep } from "@/components/booking/BarberStep"
import { TimeStep } from "@/components/booking/TimeStep"
import { DetailsStep } from "@/components/booking/DetailsStep"
import { Confirmation } from "@/components/booking/Confirmation"
import { useHashQuery } from "@/lib/router"
import { useAnalytics } from "@/lib/use-analytics"
import { api, ApiRequestError, type BookingPayload } from "@/lib/api"
import { todayInBlantyre } from "@/lib/bookings"
import { MALAWI_PHONE_ERROR, normalizeMalawiPhone } from "@/lib/phone"
import { fetchServices, formatServicePrice, isAddonName, stripMobileSuffix, type BookableService } from "@/lib/services"
import type { Branch } from "@/constants/branches"
import type { Barber } from "@/constants/barbers"
import { formatMK } from "@/lib/money"

type StepId = "branch" | "service" | "barber" | "time" | "details"

const FLOW: StepId[] = ["branch", "service", "barber", "time", "details"]

const STEP_LABELS: Record<StepId, string> = {
    branch: "BRANCH",
    service: "SERVICE",
    barber: "BARBER",
    time: "TIME",
    details: "YOUR NAME",
}

const STEP_COMPLETION_EVENT: Record<StepId, string> = {
    branch: "branch_completed",
    service: "service_completed",
    barber: "barber_completed",
    time: "time_completed",
    details: "details_completed",
}

/** Sum of the selected services' amounts, formatted "MK10000"; "From " prefix when any selected service has no fixed price (amount 0) or is a range ("–" in its price label). Mirrors ServiceStep's own total so the summary and the step's live total always agree. */
function formatTotal(selected: BookableService[]): string {
    const sum = selected.reduce((total, service) => total + service.amount, 0)
    const approximate = selected.some((service) => service.amount === 0 || service.price.includes("–"))
    return `${approximate ? "From " : ""}${formatMK(sum)}`
}

export default function BookingPage() {
    // "#/book?view=mobile" (Barber-on-the-Go CTAs) books outdoor services only.
    const mobile = useHashQuery().get("view") === "mobile"
    const flow = FLOW
    const analytics = useAnalytics()

    const [stepIndex, setStepIndex] = useState(0)
    const [branch, setBranch] = useState<Branch | null>(null)
    const [services, setServices] = useState<BookableService[]>([])
    const [barber, setBarber] = useState<Barber | null>(null)
    const [date, setDate] = useState<string>(todayInBlantyre())
    const [time, setTime] = useState<string | null>(null)
    const [name, setName] = useState("")
    const [phone, setPhone] = useState("")
    const [submitting, setSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState<string | null>(null)
    const [bookableServices, setBookableServices] = useState<BookableService[] | undefined>(undefined)

    useEffect(() => {
        fetchServices(mobile ? "outdoor" : "in-shop")
            .then((apiServices) => {
                setBookableServices(
                    apiServices
                        .filter((s) => !isAddonName(s.name) && s.name !== "Travel Fees")
                        .map((s) => ({ name: stripMobileSuffix(s.name), apiName: s.name, price: formatServicePrice(s), amount: s.price })),
                )
            })
            .catch(() => {
                // Fetch failed — ServiceStep falls back to the BOOKABLE_SERVICES constant.
            })
    }, [mobile])

    // After a step change, move focus to the new step's heading so keyboard and screen reader users
    // land on it (the confirmation screen's heading counts as the last step).
    const stepRegionRef = useRef<HTMLDivElement>(null)
    const shownStep = useRef(stepIndex)
    useEffect(() => {
        if (shownStep.current === stepIndex) return
        shownStep.current = stepIndex
        const heading = stepRegionRef.current?.querySelector("h2")
        if (!heading) return
        heading.tabIndex = -1
        heading.focus({ preventScroll: true })
    }, [stepIndex])

    useEffect(() => {
        analytics.logPageView("booking")
        analytics.logBookingEvent("started")
    }, [analytics])

    const goTo = (index: number) => {
        setStepIndex(index)
        window.scrollTo(0, 0)
    }
    const back = () => goTo(stepIndex - 1)
    const next = () => {
        const finishedStep = flow[stepIndex]
        if (finishedStep) analytics.logBookingEvent(STEP_COMPLETION_EVENT[finishedStep])
        goTo(stepIndex + 1)
    }

    // Toggles a service in/out of the selection (click adds; clicking an already-selected service removes it).
    const toggleService = (service: BookableService) => {
        setServices((current) => {
            const alreadySelected = current.some((s) => s.name === service.name)
            if (!alreadySelected) analytics.logFeatureUsage(service.name)
            return alreadySelected ? current.filter((s) => s.name !== service.name) : [...current, service]
        })
    }

    // The previously selected time may no longer be valid once branch, barber, or date changes.
    const onDateChange = (newDate: string) => {
        setDate(newDate)
        setTime(null)
    }
    const onBranchSelect = (newBranch: Branch) => {
        setBranch(newBranch)
        setTime(null)
        // The chosen barber may not work at the new branch.
        setBarber((current) => (current && current.branchId !== null && current.branchId !== newBranch.id ? null : current))
    }
    const onBarberSelect = (newBarber: Barber) => {
        if (newBarber.id !== "any") analytics.logFeatureUsage(undefined, newBarber.name)
        setBarber(newBarber)
        setTime(null)
    }

    // POST the booking to the API; only advance to the confirmation screen on success.
    const confirmBooking = async () => {
        if (submitting) return
        const normalised = normalizeMalawiPhone(phone)
        if (normalised === null) {
            setSubmitError(MALAWI_PHONE_ERROR)
            return
        }
        setSubmitting(true)
        setSubmitError(null)
        // Outdoor services are priced under their "(Mobile)" names in the services table.
        const serviceNames = services.map((s) => s.apiName ?? (mobile ? `${s.name} (Mobile)` : s.name))
        const payload: BookingPayload = {
            branchId: branch?.id ?? "",
            services: serviceNames,
            barber: barber?.name ?? "",
            timeSlot: time ?? "",
            customerName: name.trim(),
            customerPhone: normalised,
            price: formatTotal(services),
            bookingDate: date,
        }
        try {
            // The API writes the booking_created audit entry server-side —
            // public visitors have no token to POST /api/audit with.
            await api("/bookings", { method: "POST", body: payload })
            analytics.logBookingEvent("completed", {
                serviceCount: services.length,
                total: services.reduce((sum, s) => sum + s.amount, 0),
            })
            next()
        } catch (error) {
            setSubmitError(
                error instanceof ApiRequestError
                    ? error.message.includes(MALAWI_PHONE_ERROR)
                        ? MALAWI_PHONE_ERROR
                        : error.message
                    : "Something went wrong while confirming your booking — please try again.",
            )
        } finally {
            setSubmitting(false)
        }
    }

    // "YYYY-MM-DD" -> "Jul 12" for a compact summary line; falls back silently if unparseable.
    const formattedDate = new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    const total = formatTotal(services)

    // Legacy-shaped summary (joined service string + total price) for BarberStep/TimeStep context lines and DetailsStep's summary card.
    const summary = {
        branch: branch?.name ?? "",
        service: services.map((s) => s.name).join(" + "),
        barber: barber?.name ?? "",
        time: time ? `${formattedDate} · ${time}` : "",
        price: services.length > 0 ? total : "",
    }

    // Per-service summary for the confirmation screen, which lists each booked service with its own price.
    const confirmationSummary = {
        branch: summary.branch,
        services: services.map((s) => ({ name: s.name, price: s.price })),
        barber: summary.barber,
        time: summary.time,
        total,
    }

    // Past the last collect step = confirmation screen.
    const current: StepId | null = flow[stepIndex] ?? null

    return (
        <div className="ff-landing min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main id="main-content" tabIndex={-1} className="pt-[68px] outline-none">
                <motion.div ref={stepRegionRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    {current && <BookingHeader step={stepIndex + 1} labels={flow.map((id) => STEP_LABELS[id])} />}
                    {current === "branch" && (
                        <BranchStep selected={branch} onSelect={onBranchSelect} onContinue={next} />
                    )}
                    {current === "service" && (
                        <ServiceStep
                            mobile={mobile}
                            services={bookableServices}
                            selected={services}
                            onToggle={toggleService}
                            onBack={stepIndex > 0 ? back : undefined}
                            onContinue={next}
                        />
                    )}
                    {current === "barber" && (
                        <BarberStep
                            contextLine={`${summary.branch} · ${summary.service}`}
                            branchId={branch?.id ?? ""}
                            selected={barber}
                            onSelect={onBarberSelect}
                            onBack={back}
                            onContinue={next}
                        />
                    )}
                    {current === "time" && (
                        <TimeStep
                            contextLine={`${summary.branch} · ${summary.service} · ${summary.barber}`}
                            branchId={branch?.id ?? ""}
                            barberName={barber?.name ?? ""}
                            date={date}
                            onDateChange={onDateChange}
                            selected={time}
                            onSelect={setTime}
                            onBack={back}
                            onContinue={next}
                        />
                    )}
                    {current === "details" && (
                        <DetailsStep
                            contextLine={`${summary.branch} · ${summary.service} · ${summary.barber}`}
                            summary={summary}
                            name={name}
                            phone={phone}
                            onNameChange={setName}
                            onPhoneChange={setPhone}
                            onBack={back}
                            onConfirm={() => void confirmBooking()}
                            submitting={submitting}
                            error={submitError}
                        />
                    )}
                    {current === null && (
                        <Confirmation firstName={name.trim().split(" ")[0] ?? ""} summary={confirmationSummary} />
                    )}
                </motion.div>
            </main>
            <Footer />
        </div>
    )
}
