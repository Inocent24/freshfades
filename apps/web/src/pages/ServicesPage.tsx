import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { PriceListHero } from "@/components/services/PriceListHero"
import { PriceList } from "@/components/services/PriceList"

export default function ServicesPage() {
    return (
        <div className="ff-landing min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main id="main-content" tabIndex={-1} className="pt-[68px] outline-none">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    <PriceListHero />
                    <PriceList />
                </motion.div>
            </main>
            <Footer />
        </div>
    )
}
