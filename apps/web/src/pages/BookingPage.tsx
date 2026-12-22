import { useCallback, useEffect, useRef, useState, type ComponentProps } from "react"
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
import { currentRoute, useHashQuery } from "@/lib/router"
import { useAnalytics } from "@/lib/use-analytics"
import { api, ApiRequestError, type BookingPayload } from "@/lib/api"
import { todayInBlantyre } from "@/lib/bookings"
import { addDays } from "@/lib/booking-date"
import { MALAWI_PHONE_ERROR, normalizeMalawiPhone } from "@/lib/phone"
import { fetchServices, formatServicePrice, isAddonName, stripMobileSuffix, type BookableService } from "@/lib/services"
import { BRANCHES, type Branch } from "@/constants/branches"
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
    // A changed query (e.g. BOOK NOW while on "?view=mobile") starts a clean booking.
    const query = useHashQuery().toString()
    return <BookingFlow key={query} query={query} />
}

function BookingFlow({ query }: { query: string }) {
    // "#/book?view=mobile" (Barber-on-the-Go CTAs) books outdoor services only.
    const mobile = new URLSearchParams(query).get("view") === "mobile"
    const flow = FLOW
    const analytics = useAnalytics()

    const [stepIndex, setStepIndex] = useState(0)
    // "#/book?branch=<id>" (BOOK AT THIS LOCATION) preselects that branch.
    const [branch, setBranch] = useState<Branch | null>(
        () => BRANCHES.find((b) => b.id === new URLSearchParams(query).get("branch")) ?? null,
    )
    const [services, setServices] = useState<BookableService[]>([])
    const [barber, setBarber] = useState<Barber | null>(null)
    const [today, setToday] = useState(todayInBlantyre)
    // Until the customer picks a date, a day with no times left moves on to tomorrow.
    const [pickedDate, setPickedDate] = useState<string | null>(null)
    const [todayFull, setTodayFull] = useState(false)
    const date = pickedDate ?? (todayFull ? addDays(today, 1) : today)
    const [time, setTime] = useState<string | null>(null)
    const [name, setName] = useState("")
    const [phone, setPhone] = useState("")
    const [location, setLocation] = useState("")
    const [submitting, setSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState<string | null>(null)
    // What was actually booked. The choices above can still change while the request is on its way.
    const [receipt, setReceipt] = useState<ComponentProps<typeof Confirmation> | null>(null)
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

    // Each step is a history entry (same URL), so the phone's back button goes back one step.
    useEffect(() => {
        // The form is empty on mount (e.g. after a refresh), so this entry is step 0.
        window.history.replaceState({ ffBookStep: 0 }, "")
    }, [])

    useEffect(() => {
        const previous = window.history.scrollRestoration
        window.history.scrollRestoration = "manual"
        return () => {
            window.history.scrollRestoration = previous
        }
    }, [])

    // The furthest step whose earlier choices are all filled in.
    const furthestStep = !branch ? 0 : services.length === 0 ? 1 : !barber ? 2 : !time ? 3 : 4
    const booked = stepIndex >= flow.length

    useEffect(() => {
        const onPopState = (event: PopStateEvent) => {
            // Leaving the booking page, or a different booking link (which remounts this component).
            if (currentRoute() !== "book") return
            if (new URLSearchParams(window.location.hash.split("?")[1] ?? "").toString() !== query) return
            // A finished booking must never lead back to a form that can be sent again.
            if (booked) {
                window.location.replace("#/")
                return
            }
            const state = event.state as { ffBookStep?: number } | null
            setStepIndex(Math.min(state?.ffBookStep ?? 0, furthestStep))
            window.scrollTo(0, 0)
        }
        window.addEventListener("popstate", onPopState)
        return () => window.removeEventListener("popstate", onPopState)
    }, [query, booked, furthestStep])

    const back = () => window.history.back()
    const next = () => {
        const finishedStep = flow[stepIndex]
        if (finishedStep) analytics.logBookingEvent(STEP_COMPLETION_EVENT[finishedStep])
        // The customer may have left the page while the booking was being sent.
        if (currentRoute() !== "book") return
        window.history.pushState({ ffBookStep: stepIndex + 1 }, "")
        setStepIndex(stepIndex + 1)
        window.scrollTo(0, 0)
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
        setPickedDate(newDate)
        setTime(null)
    }
    const showTomorrow = useCallback(() => {
        setTodayFull(true)
        setTime(null)
    }, [])
    // Another branch or barber may still have times today.
    const restartFromToday = () => {
        if (pickedDate !== null) return
        setToday(todayInBlantyre())
        setTodayFull(false)
    }
    const onBranchSelect = (newBranch: Branch) => {
        if (newBranch.id !== branch?.id) restartFromToday()
        setBranch(newBranch)
        setTime(null)
        // The chosen barber may not work at the new branch.
        setBarber((current) => (current && current.branchId !== null && current.branchId !== newBranch.id ? null : current))
    }
    const onBarberSelect = (newBarber: Barber) => {
        if (newBarber.id !== "any") analytics.logFeatureUsage(undefined, newBarber.name)
        if (newBarber.id !== barber?.id) restartFromToday()
        setBarber(newBarber)
        setTime(null)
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
            ...(mobile && { notes: `Come to: ${location.trim()}` }),
        }
        const sent: ComponentProps<typeof Confirmation> = {
            firstName: name.trim().split(" ")[0] ?? "",
            summary: confirmationSummary,
            branch,
            location: mobile ? location.trim() : undefined,
        }
        try {
            // The API writes the booking_created audit entry server-side —
            // public visitors have no token to POST /api/audit with.
            await api("/bookings", { method: "POST", body: payload })
            analytics.logBookingEvent("completed", {
                serviceCount: services.length,
                total: services.reduce((sum, s) => sum + s.amount, 0),
            })
            setReceipt(sent)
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

    // Past the last collect step = confirmation screen.
    const current: StepId | null = flow[stepIndex] ?? null

    return (
        <div className="ff-landing min-h-screen overflow-x-clip bg-background font-sans text-foreground">
            <Navbar />
            <main id="main-content" tabIndex={-1} className="pt-[68px] outline-none">
                <motion.div ref={stepRegionRef} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    {current && (
                        <BookingHeader
                            step={stepIndex + 1}
                            labels={flow.map((id) => STEP_LABELS[id])}
                            subtitle={mobile ? "A barber comes to your home, workplace or event" : undefined}
                        />
                    )}
                    {current === "branch" && (
                        <BranchStep
                            selected={branch}
                            onSelect={onBranchSelect}
                            onContinue={next}
                            subline={mobile ? "Your barber will come from this branch. We travel up to 20km." : undefined}
                        />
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
                            onNoTimesToday={pickedDate === null ? showTomorrow : undefined}
                            showingTomorrow={todayFull && pickedDate === null}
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
                            mobile={mobile}
                            location={location}
                            onLocationChange={setLocation}
                            onBack={back}
                            onConfirm={() => void confirmBooking()}
                            submitting={submitting}
                            error={submitError}
                        />
                    )}
                    {current === null && receipt && <Confirmation {...receipt} />}
                </motion.div>
            </main>
            <Footer />
        </div>
    )
}
