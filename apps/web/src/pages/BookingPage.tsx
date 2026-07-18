import { useEffect, useState } from "react"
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
import { api, ApiRequestError, type BookingPayload } from "@/lib/api"
import { logAudit } from "@/lib/audit"
import { todayInBlantyre } from "@/lib/bookings"
import { fetchServices, formatServicePrice, isAddonName } from "@/lib/services"
import type { Branch } from "@/constants/branches"
import type { Service } from "@/constants/services"
import type { Barber } from "@/constants/barbers"

type StepId = "branch" | "service" | "barber" | "time" | "details"

const FLOW: StepId[] = ["branch", "service", "barber", "time", "details"]

const STEP_LABELS: Record<StepId, string> = {
    branch: "BRANCH",
    service: "SERVICE",
    barber: "BARBER",
    time: "TIME",
    details: "YOUR NAME",
}

export default function BookingPage() {
    // "#/book?view=mobile" (Barber-on-the-Go CTAs) books outdoor services only.
    const mobile = useHashQuery().get("view") === "mobile"
    const flow = FLOW

    const [stepIndex, setStepIndex] = useState(0)
    const [branch, setBranch] = useState<Branch | null>(null)
    const [service, setService] = useState<Service | null>(null)
    const [barber, setBarber] = useState<Barber | null>(null)
    const [date, setDate] = useState<string>(todayInBlantyre())
    const [time, setTime] = useState<string | null>(null)
    const [name, setName] = useState("")
    const [phone, setPhone] = useState("")
    const [submitting, setSubmitting] = useState(false)
    const [submitError, setSubmitError] = useState<string | null>(null)
    const [inShopServices, setInShopServices] = useState<Service[] | undefined>(undefined)

    useEffect(() => {
        fetchServices("in-shop")
            .then((services) => {
                setInShopServices(
                    services
                        .filter((s) => !isAddonName(s.name))
                        .map((s) => ({ name: s.name, price: formatServicePrice(s) })),
                )
            })
            .catch(() => {
                // Fetch failed — ServiceStep falls back to the BOOKABLE_SERVICES constant.
            })
    }, [])

    const goTo = (index: number) => {
        setStepIndex(index)
        window.scrollTo(0, 0)
    }
    const back = () => goTo(stepIndex - 1)
    const next = () => goTo(stepIndex + 1)

    // The previously selected time may no longer be valid once branch, barber, or date changes.
    const onDateChange = (newDate: string) => {
        setDate(newDate)
        setTime(null)
    }
    const onBranchSelect = (newBranch: Branch) => {
        setBranch(newBranch)
        setTime(null)
    }
    const onBarberSelect = (newBarber: Barber) => {
        setBarber(newBarber)
        setTime(null)
    }

    // POST the booking to the API; only advance to the confirmation screen on success.
    const confirmBooking = async () => {
        if (submitting) return
        setSubmitting(true)
        setSubmitError(null)
        const payload: BookingPayload = {
            branchId: branch?.id ?? "",
            service: service?.name ?? "",
            barber: barber?.name ?? "",
            timeSlot: time ?? "",
            customerName: name.trim(),
            customerPhone: phone.trim() || undefined,
            price: service?.price,
            bookingDate: date,
        }
        try {
            await api("/bookings", { method: "POST", body: payload })
            logAudit(payload.branchId, "booking_created", `${payload.customerName} · ${payload.service} · ${payload.barber} · ${payload.timeSlot}`)
            next()
        } catch (error) {
            setSubmitError(
                error instanceof ApiRequestError
                    ? error.message
                    : "Something went wrong while confirming your booking — please try again.",
            )
        } finally {
            setSubmitting(false)
        }
    }

    // "YYYY-MM-DD" -> "Jul 12" for a compact summary line; falls back silently if unparseable.
    const formattedDate = new Date(`${date}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" })

    const summary = {
        branch: branch?.name ?? "",
        service: service?.name ?? "",
        barber: barber?.name ?? "",
        time: time ? `${formattedDate} · ${time}` : "",
        price: service?.price ?? "",
    }

    // Past the last collect step = confirmation screen.
    const current: StepId | null = flow[stepIndex] ?? null

    return (
        <div className="dark min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    {current && <BookingHeader step={stepIndex + 1} labels={flow.map((id) => STEP_LABELS[id])} />}
                    {current === "branch" && (
                        <BranchStep selected={branch} onSelect={onBranchSelect} onContinue={next} />
                    )}
                    {current === "service" && (
                        <ServiceStep
                            mobile={mobile}
                            services={inShopServices}
                            selected={service}
                            onSelect={setService}
                            onBack={stepIndex > 0 ? back : undefined}
                            onContinue={next}
                        />
                    )}
                    {current === "barber" && (
                        <BarberStep
                            contextLine={`${summary.branch} · ${summary.service}`}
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
                        <Confirmation firstName={name.trim().split(" ")[0] ?? ""} summary={summary} />
                    )}
                </motion.div>
            </main>
            <Footer />
        </div>
    )
}
