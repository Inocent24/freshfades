import { motion } from "motion/react"
import freshFadesLogo from "@/assets/freshfades-logo.png"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { HeroPanels } from "./HeroPanels"
import { HERO_COPY } from "./hero.config"

const STATS = [
    { value: String(BRANCHES.length), label: "BRANCHES" },
    { value: "14+", label: "SERVICES" },
    { value: "Premium", label: "EXPERIENCE" },
]

export function Hero() {
    return (
        <section className="relative min-h-[calc(100svh-68px)] overflow-hidden bg-background">
            <div className="mx-auto grid min-h-[calc(100svh-68px)] max-w-[1400px] items-center gap-10 px-6 py-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:px-12">
                <div className="flex flex-col items-start text-left">
                    <img
                        src={freshFadesLogo}
                        alt="FreshFades"
                        loading="eager"
                        className="mb-6 h-16 w-auto object-contain"
                    />
                    <p className="mb-5 text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground">FRESHFADES</p>
                    <motion.h1
                        initial={{ opacity: 0, y: 26 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, delay: 0.15, ease: "easeOut" }}
                        className="mb-6 font-condensed text-[clamp(52px,7vw,120px)] font-normal uppercase leading-[0.9] text-foreground"
                    >
                        {HERO_COPY.headline[0]}
                        <br />
                        {HERO_COPY.headline[1]}
                    </motion.h1>
                    <p className="mb-9 max-w-[460px] text-base leading-relaxed text-muted-foreground lg:text-lg">
                        {HERO_COPY.subhead}
                    </p>
                    <button
                        onClick={() => navigate("book")}
                        className="min-h-[48px] cursor-pointer rounded-none bg-ff-orange px-10 py-4 font-condensed text-lg uppercase tracking-[0.06em] text-ff-ink transition-[transform,background-color] duration-150 hover:-translate-y-0.5 hover:bg-ff-yellow active:translate-y-0"
                    >
                        {HERO_COPY.cta}
                    </button>

                    <div className="mt-12 flex items-center gap-4 sm:gap-8">
                        {STATS.map((stat, index) => (
                            <div key={stat.label} className="flex items-center gap-4 sm:gap-8">
                                {index > 0 && <div className="h-9 w-px bg-ff-ink" />}
                                <div>
                                    <div className="font-condensed text-3xl uppercase leading-none text-foreground">{stat.value}</div>
                                    <div className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                                        {stat.label}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <HeroPanels className="h-[max(46svh,calc(var(--pw)*2))] lg:h-[calc(var(--pw)*2.4)]" />
            </div>
        </section>
    )
}
