import { useState } from "react"
import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { BookingHeader } from "@/components/booking/BookingHeader"
import { BranchStep } from "@/components/booking/BranchStep"
import { ServiceStep } from "@/components/booking/ServiceStep"
import { BarberStep } from "@/components/booking/BarberStep"
import { DetailsStep } from "@/components/booking/DetailsStep"
import { Confirmation } from "@/components/booking/Confirmation"
import type { Branch } from "@/constants/branches"
import type { Service } from "@/constants/services"
import type { Barber } from "@/constants/barbers"

/** Steps 1–4 collect the booking; 5 is the confirmation screen. */
export default function BookingPage() {
    const [step, setStep] = useState(1)
    const [branch, setBranch] = useState<Branch | null>(null)
    const [service, setService] = useState<Service | null>(null)
    const [barber, setBarber] = useState<Barber | null>(null)
    const [name, setName] = useState("")
    const [phone, setPhone] = useState("")

    const goTo = (next: number) => {
        setStep(next)
        window.scrollTo(0, 0)
    }

    const summary = {
        branch: branch?.name ?? "",
        service: service?.name ?? "",
        barber: barber?.name ?? "",
        price: service?.price ?? "",
    }

    return (
        <div className="dark min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    {step <= 4 && <BookingHeader step={step} />}
                    {step === 1 && (
                        <BranchStep selected={branch} onSelect={setBranch} onContinue={() => goTo(2)} />
                    )}
                    {step === 2 && (
                        <ServiceStep
                            selected={service}
                            onSelect={setService}
                            onBack={() => goTo(1)}
                            onContinue={() => goTo(3)}
                        />
                    )}
                    {step === 3 && (
                        <BarberStep
                            contextLine={`${summary.branch} · ${summary.service}`}
                            selected={barber}
                            onSelect={setBarber}
                            onBack={() => goTo(2)}
                            onContinue={() => goTo(4)}
                        />
                    )}
                    {step === 4 && (
                        <DetailsStep
                            contextLine={`${summary.branch} · ${summary.service} · ${summary.barber}`}
                            summary={summary}
                            name={name}
                            phone={phone}
                            onNameChange={setName}
                            onPhoneChange={setPhone}
                            onBack={() => goTo(3)}
                            onConfirm={() => goTo(5)}
                        />
                    )}
                    {step === 5 && <Confirmation firstName={name.trim().split(" ")[0] ?? ""} summary={summary} />}
                </motion.div>
            </main>
            <Footer />
        </div>
    )
}
