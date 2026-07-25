import { useEffect, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import freshFadesLogo from "@/assets/freshfades-logo.png"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { HERO_SLIDES } from "@/constants/images"

// Matches the 6s Ken Burns duration in index.css so the zoom always finishes
// before the next slide takes over, instead of being cut off mid-flight.
const SLIDE_INTERVAL_MS = 6000

const STATS = [
    { value: String(BRANCHES.length), label: "BRANCHES" },
    { value: "14+", label: "SERVICES" },
    { value: "Premium", label: "EXPERIENCE" },
]

export function Hero() {
    const reduceMotion = useReducedMotion()

    // `tick` counts every slide change monotonically; `slide` (which cycle
    // position is on screen) is just tick wrapped by slide count.
    const [tick, setTick] = useState(0)
    const slide = tick % HERO_SLIDES.length

    useEffect(() => {
        const timer = setInterval(() => {
            setTick((current) => current + 1)
        }, SLIDE_INTERVAL_MS)
        return () => clearInterval(timer)
    }, [])

    return (
        <section className="relative flex min-h-[calc(100vh-68px)] flex-col items-center justify-center overflow-hidden bg-background px-6 pb-[110px] pt-[60px] text-center">
            {HERO_SLIDES.map((heroSlide, index) => {
                const active = index === slide
                // The most recent tick at which this slide was active — stable while
                // inactive, so its background layer only remounts (restarting the Ken
                // Burns zoom) when it activates again, never on the way out. Without
                // this it used to snap its transform back to scale(1) mid-crossfade
                // instead of holding its last frame through the fade.
                const lastActiveTick = tick - ((slide - index + HERO_SLIDES.length) % HERO_SLIDES.length)
                return (
                    <motion.div
                        key={heroSlide.image}
                        aria-hidden
                        className="pointer-events-none absolute inset-0 overflow-hidden"
                        initial={false}
                        animate={{ opacity: active ? 1 : 0 }}
                        transition={{ duration: 1.6, ease: "easeInOut" }}
                    >
                        <div className={cn("absolute inset-0 bg-gradient-to-br", heroSlide.placeholderClass)} />
                        <div
                            key={`epoch-${lastActiveTick}`}
                            className={cn("absolute bg-cover bg-center", active && "ken-burns-carousel")}
                            style={{
                                backgroundImage: `url('${heroSlide.image}')`,
                                top: "-1%",
                                left: "-1%",
                                width: "102%",
                                height: "102%",
                            }}
                        />
                    </motion.div>
                )
            })}

            <div className="pointer-events-none absolute inset-0 bg-[rgba(0,0,0,0.55)]" />

            <div className="relative z-[2] flex w-full flex-col items-center">
                <motion.div
                    className="mb-7"
                    animate={
                        reduceMotion
                            ? undefined
                            : {
                                  filter: [
                                      "drop-shadow(0 0 10px rgba(201,168,76,.65)) drop-shadow(0 0 28px rgba(201,168,76,.28))",
                                      "drop-shadow(0 0 22px rgba(201,168,76,.95)) drop-shadow(0 0 60px rgba(201,168,76,.48))",
                                      "drop-shadow(0 0 10px rgba(201,168,76,.65)) drop-shadow(0 0 28px rgba(201,168,76,.28))",
                                  ],
                              }
                    }
                    transition={{ duration: 4, ease: "easeInOut", repeat: Infinity }}
                >
                    <img
                        src={freshFadesLogo}
                        alt="FreshFades"
                        loading="eager"
                        className="h-[186px] w-auto object-contain"
                    />
                </motion.div>

                <p className="mb-5 text-[11px] font-semibold tracking-[5px] text-primary">FRESHFADES</p>
                <motion.h1
                    initial={{ opacity: 0, y: 26 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.15, ease: "easeOut" }}
                    className="mb-[22px] max-w-[820px] font-serif text-[clamp(38px,6vw,74px)] font-bold leading-[1.07] text-foreground"
                >
                    Crafting Confidence<br />One Cut at a Time.
                </motion.h1>
                <div className="mb-[22px] h-px w-full max-w-[660px] bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                <p className="mb-[42px] max-w-[450px] text-base leading-[1.72] text-muted-foreground">
                    Great hair doesn't happen by chance. Book your appointment and elevate your style.
                </p>
                <motion.button
                    onClick={() => navigate("book")}
                    animate={
                        reduceMotion
                            ? undefined
                            : {
                                  boxShadow: [
                                      "0 0 0 rgba(201,168,76,0)",
                                      "0 0 26px rgba(201,168,76,.30)",
                                      "0 0 0 rgba(201,168,76,0)",
                                  ],
                              }
                    }
                    transition={{ duration: 3.5, ease: "easeInOut", repeat: Infinity }}
                    whileHover={{ y: -2 }}
                    className="cursor-pointer rounded-[4px] bg-primary px-[54px] py-4 text-xs font-bold tracking-[2.5px] text-primary-foreground hover:brightness-110 active:brightness-90"
                >
                    BOOK NOW
                </motion.button>
            </div>

            <div className="absolute bottom-6 flex items-center gap-10">
                {STATS.map((stat, index) => (
                    <div key={stat.label} className="flex items-center gap-10">
                        {index > 0 && <div className="h-9 w-px bg-white/[0.08]" />}
                        <div className="text-center">
                            <div className="font-serif text-3xl font-bold text-primary">{stat.value}</div>
                            <div className="mt-[3px] text-[9px] tracking-[2.5px] text-muted-foreground/80">{stat.label}</div>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    )
}
