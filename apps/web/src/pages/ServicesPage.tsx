import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { PriceListHero } from "@/components/services/PriceListHero"
import { PriceList } from "@/components/services/PriceList"
import { navigate } from "@/lib/router"

export default function ServicesPage() {
    return (
        <div className="dark min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    <PriceListHero />
                    <PriceList />
                    <section className="bg-neutral-950 px-[clamp(20px,5vw,48px)] pb-24 text-center">
                        <p className="mb-4 text-[10px] font-bold tracking-[3px] text-primary">NOT SURE WHICH STYLE?</p>
                        <button
                            onClick={() => navigate("try-on")}
                            className="cursor-pointer rounded-[4px] bg-primary px-8 py-[15px] text-[11px] font-bold tracking-[2px] text-primary-foreground hover:brightness-110 active:brightness-90"
                        >
                            TRY ON A STYLE →
                        </button>
                    </section>
                </motion.div>
            </main>
            <Footer />
        </div>
    )
}
