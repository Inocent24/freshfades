import { useEffect } from "react"
import { useAnalytics } from "@/lib/use-analytics"
import { Navbar } from "@/components/landing/Navbar"
import { Hero } from "@/components/landing/Hero"
import { FeaturedServices } from "@/components/landing/FeaturedServices"
import { BranchesSection } from "@/components/landing/BranchesSection"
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
            <main id="main-content" tabIndex={-1} className="pt-[68px] outline-none">
                <Hero />
                <FeaturedServices />
                <BranchesSection />
                <BarberOnTheGo />
                <TryOn />
            </main>
            <Footer />
        </div>
    )
}
