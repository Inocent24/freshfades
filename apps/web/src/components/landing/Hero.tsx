import freshFadesLogo from "@/assets/freshfades-logo.png"
import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { HeroPanels } from "./HeroPanels"
import { HERO_COPY } from "./hero.config"

const STATS = [
    { value: String(BRANCHES.length), label: "Branches" },
    { value: "14+", label: "Services" },
    { value: "Premium", label: "Experience" },
]

export function Hero() {
    return (
        <section className="relative min-h-[calc(100svh-68px)] overflow-hidden bg-background">
            <div className="mx-auto grid min-h-[calc(100svh-68px)] max-w-[1400px] items-center gap-10 px-6 py-12 lg:grid-cols-[minmax(0,6fr)_minmax(0,6fr)] lg:px-12">
                <div className="flex flex-col items-start text-left">
                    <img
                        src={freshFadesLogo}
                        alt="FreshFades"
                        loading="eager"
                        className="mb-6 h-16 w-auto object-contain"
                    />
                    <h1 className="mb-6 font-condensed text-[clamp(56px,8.4vw,128px)] font-normal uppercase leading-[0.88] tracking-[-0.02em] text-foreground">
                        {HERO_COPY.headline[0]}
                        <br />
                        {HERO_COPY.headline[1]}
                    </h1>
                    <p className="mb-9 max-w-[60ch] text-base leading-relaxed text-foreground">
                        {HERO_COPY.subhead}
                    </p>
                    <button
                        onClick={() => navigate("book")}
                        className="min-h-[48px] cursor-pointer rounded-none bg-ff-orange px-10 py-4 font-condensed text-lg uppercase tracking-[0.06em] text-ff-ink transition-[transform,background-color] duration-150 hover:-translate-y-0.5 hover:bg-ff-yellow active:translate-y-0"
                    >
                        {HERO_COPY.cta}
                    </button>

                    <div className="mt-12 flex items-center gap-8 sm:gap-12">
                        {STATS.map((stat) => (
                            <div key={stat.label}>
                                <div>
                                    <div className="font-condensed text-3xl uppercase leading-none text-foreground">{stat.value}</div>
                                    <div className="mt-1.5 text-sm font-semibold text-foreground">
                                        {stat.label}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <HeroPanels className="h-[max(46svh,calc(var(--pw)*2))] lg:h-[calc(var(--pw)*2.4)] lg:translate-x-[calc(var(--pw)*0.5)]" />
            </div>
        </section>
    )
}
