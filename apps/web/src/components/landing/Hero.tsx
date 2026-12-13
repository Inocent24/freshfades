import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { HeroPanels } from "./HeroPanels"
import { HERO_COPY } from "./hero.config"
import { FocusWord } from "./FocusWord"

const STATS = [
    { value: String(BRANCHES.length), label: "Branches" },
    { value: "14+", label: "Services" },
]

export function Hero() {
    return (
        <section className="relative min-h-[calc(100svh-68px)] overflow-hidden bg-background">
            <div className="mx-auto grid min-h-[calc(100svh-68px)] max-w-[1400px] items-center gap-10 px-6 py-12 md:px-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
                <div className="flex flex-col items-start text-left">
                    <h1 className="mb-0 font-condensed text-[calc((100vw-48px)/5)] font-normal uppercase leading-[0.88] tracking-[-0.02em] text-foreground md:text-[calc((100vw-96px)/5)] lg:text-[calc((min(100vw,1400px)-136px)/12)]">
                        {HERO_COPY.headline[0]} <FocusWord text={HERO_COPY.headlineAccent} className="text-ff-teal-text" />
                        <br />
                        {HERO_COPY.headline[1]}
                    </h1>
                    <p className="mt-6 max-w-[34ch] text-lg leading-[1.55] text-foreground md:text-xl lg:mt-8 lg:text-[clamp(18px,1.5vw,22px)]">
                        {HERO_COPY.subheading}
                    </p>
                </div>

                <HeroPanels className="h-[max(40svh,calc(var(--pw)*2.1))] lg:h-[calc(var(--pw)*2.15)] lg:left-[calc(var(--pw)*0.5)]" />

                <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6 lg:col-span-2">
                    <button
                        onClick={() => navigate("book")}
                        className="min-h-[48px] cursor-pointer rounded-[14px] bg-ff-cobalt px-10 py-4 font-condensed text-lg uppercase tracking-[0.06em] text-ff-porcelain transition-[transform,filter] duration-150 hover:-translate-y-0.5 hover:brightness-95 active:translate-y-0"
                    >
                        {HERO_COPY.cta}
                    </button>
                    {/* The stats stay together, so on narrow phones they wrap as one group under the button. */}
                    <div className="flex items-center gap-10">
                        {STATS.map((stat) => (
                            <div key={stat.label}>
                                <div className="font-condensed text-3xl uppercase leading-none text-foreground">{stat.value}</div>
                                <div className="mt-1.5 text-sm font-semibold text-foreground">
                                    {stat.label}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </section>
    )
}
