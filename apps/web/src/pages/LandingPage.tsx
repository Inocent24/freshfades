import { useEffect } from "react"
import { useAnalytics } from "@/lib/use-analytics"
import { Navbar } from "@/components/landing/Navbar"
import { Hero } from "@/components/landing/Hero"
import { LiveTicker } from "@/components/landing/LiveTicker"
import { FeaturedServices } from "@/components/landing/FeaturedServices"
import { BranchesSection } from "@/components/landing/BranchesSection"
import { LiveQueue } from "@/components/landing/LiveQueue"
import { BarberOnTheGo } from "@/components/landing/BarberOnTheGo"
import { TryOn } from "@/components/landing/TryOn"
import { Footer } from "@/components/landing/Footer"

export default function LandingPage() {
    const { logPageView } = useAnalytics()
    useEffect(() => {
        logPageView("home")
    }, [logPageView])

    return (
        <div className="ff-landing min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <Hero />
                <LiveTicker />
                <FeaturedServices />
                <BranchesSection />
                <LiveQueue />
                <BarberOnTheGo />
                <TryOn />
            </main>
            <Footer />
        </div>
    )
}
