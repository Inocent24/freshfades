import { useEffect, useState } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { HERO_SLIDES } from "@/constants/images"
import { HeroMarquee } from "@/components/landing/Marquee"

const SLIDE_INTERVAL_MS = 4000

const STATS = [
    { value: String(BRANCHES.length), label: "BRANCHES" },
    { value: "14+", label: "SERVICES" },
    { value: "AI", label: "POWERED" },
]

// "︎" forces text (non-emoji) rendering for ✂ and ⚡ so text-primary gold applies;
// 💈 is emoji-only and relies on opacity alone.
const FLOATING_ICONS = [
    { glyph: "✂︎", className: "right-[6%] top-[12%] text-[150px]", animation: "float-1 6s ease-in-out infinite" },
    { glyph: "\u{1F488}", className: "bottom-[18%] left-[4%] text-[170px]", animation: "float-2 8s ease-in-out infinite" },
    { glyph: "⚡︎", className: "left-[8%] top-[38%] text-[120px]", animation: "float-3 7s ease-in-out infinite" },
] as const

export function Hero() {
    const [slide, setSlide] = useState(0)

    useEffect(() => {
        const timer = setInterval(() => {
            setSlide((current) => (current + 1) % HERO_SLIDES.length)
        }, SLIDE_INTERVAL_MS)
        return () => clearInterval(timer)
    }, [])

    return (
        <section className="relative flex min-h-[calc(100vh-68px)] flex-col items-center justify-center overflow-hidden bg-background px-6 pb-[160px] pt-[60px] text-center">
            {HERO_SLIDES.map((heroSlide, index) => {
                const active = index === slide
                return (
                    <motion.div
                        key={heroSlide.image}
                        aria-hidden
                        className="pointer-events-none absolute inset-0"
                        initial={false}
                        animate={{ opacity: active ? 1 : 0, scale: active ? 1 : 1.12 }}
                        transition={{
                            opacity: { duration: 1.6, ease: "easeInOut" },
                            scale: active ? { duration: 4.5, ease: "easeOut" } : { duration: 0.1 },
                        }}
                    >
                        <div className={cn("absolute inset-0 bg-gradient-to-br", heroSlide.placeholderClass)} />
                        <div
                            className="absolute inset-0 bg-cover bg-center"
                            style={{ backgroundImage: `url('${heroSlide.image}')` }}
                        />
                    </motion.div>
                )
            })}

            <div className="pointer-events-none absolute inset-0 bg-[rgba(0,0,0,0.55)]" />

            {FLOATING_ICONS.map((icon) => (
                <span
                    key={icon.glyph}
                    aria-hidden="true"
                    className={cn(
                        "pointer-events-none absolute z-0 hidden select-none leading-none text-primary opacity-[0.06] will-change-transform md:block",
                        icon.className,
                    )}
                    style={{ animation: icon.animation }}
                >
                    {icon.glyph}
                </span>
            ))}

            <div className="relative z-[2] flex w-full flex-col items-center">
                <motion.div
                    className="mb-7"
                    animate={{
                        filter: [
                            "drop-shadow(0 0 10px rgba(201,168,76,.65)) drop-shadow(0 0 28px rgba(201,168,76,.28))",
                            "drop-shadow(0 0 22px rgba(201,168,76,.95)) drop-shadow(0 0 60px rgba(201,168,76,.48))",
                            "drop-shadow(0 0 10px rgba(201,168,76,.65)) drop-shadow(0 0 28px rgba(201,168,76,.28))",
                        ],
                    }}
                    transition={{ duration: 4, ease: "easeInOut", repeat: Infinity }}
                >
                    <svg viewBox="0 0 240 240" className="h-[186px] w-[186px]">
                        <circle cx="120" cy="120" r="113" fill="none" stroke="#C9A84C" strokeWidth="1.5" opacity=".65" />
                        <circle cx="120" cy="120" r="104" fill="none" stroke="#C9A84C" strokeWidth=".7" opacity=".32" />
                        <text x="120" y="140" textAnchor="middle" fontFamily="Georgia,serif" fontSize="58" fontStyle="italic" fill="#C9A84C" opacity=".83">Fade</text>
                    </svg>
                </motion.div>

                <p className="mb-5 text-[11px] font-semibold tracking-[5px] text-primary">FRESHFADES</p>
                <motion.h1
                    initial={{ opacity: 0, y: 26 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.15, ease: "easeOut" }}
                    className="mb-[22px] max-w-[820px] font-serif text-[clamp(38px,6vw,74px)] font-bold leading-[1.07] text-foreground"
                >
                    Crafting Confidence<br />One at a Time.
                </motion.h1>
                <div className="mb-[22px] h-px w-full max-w-[660px] bg-gradient-to-r from-transparent via-primary/40 to-transparent" />
                <p className="mb-[42px] max-w-[450px] text-base leading-[1.72] text-muted-foreground">
                    Great hair doesn't happen by chance. Book your appointment and elevate your style.
                </p>
                <motion.button
                    onClick={() => navigate("book")}
                    animate={{
                        boxShadow: [
                            "0 0 0 rgba(201,168,76,0)",
                            "0 0 26px rgba(201,168,76,.30)",
                            "0 0 0 rgba(201,168,76,0)",
                        ],
                    }}
                    transition={{ duration: 3.5, ease: "easeInOut", repeat: Infinity }}
                    whileHover={{ y: -2 }}
                    className="cursor-pointer rounded-[4px] bg-primary px-[54px] py-4 text-xs font-bold tracking-[2.5px] text-primary-foreground hover:brightness-110 active:brightness-90"
                >
                    BOOK NOW
                </motion.button>
            </div>

            <div className="absolute bottom-[68px] flex items-center gap-10">
                {STATS.map((stat, index) => (
                    <div key={stat.label} className="flex items-center gap-10">
                        {index > 0 && <div className="h-9 w-px bg-white/[0.08]" />}
                        <div className="text-center">
                            <div className="font-serif text-3xl font-bold text-primary">{stat.value}</div>
                            <div className="mt-[3px] text-[9px] tracking-[2.5px] text-muted-foreground/40">{stat.label}</div>
                        </div>
                    </div>
                ))}
            </div>

            <HeroMarquee />
        </section>
    )
}
