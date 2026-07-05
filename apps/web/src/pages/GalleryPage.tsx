import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { PortfolioSection } from "@/components/gallery/PortfolioSection"
import { ReviewsSection } from "@/components/gallery/ReviewsSection"

export default function GalleryPage() {
    return (
        <div className="dark min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    <PortfolioSection />
                    <ReviewsSection />
                </motion.div>
            </main>
            <Footer />
        </div>
    )
}
