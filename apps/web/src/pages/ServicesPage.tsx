import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { PriceListHero } from "@/components/services/PriceListHero"
import { PriceList } from "@/components/services/PriceList"
import { ServicePhotoShowcase } from "@/components/services/ServicePhotoShowcase"

export default function ServicesPage() {
    return (
        <div className="dark min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    <PriceListHero />
                    <PriceList />
                    <ServicePhotoShowcase />
                </motion.div>
            </main>
            <Footer />
        </div>
    )
}
