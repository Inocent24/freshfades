import { navigate, useHashQuery } from "@/lib/router"

const scrollToSheet = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })

const CHIP =
    "min-h-[44px] cursor-pointer rounded-full border border-ff-beige/30 bg-transparent px-5 font-mono text-[13px] tracking-wide text-ff-beige transition-colors duration-150 hover:border-ff-beige hover:bg-ff-beige hover:text-ff-ink focus-visible:border-ff-beige focus-visible:bg-ff-beige focus-visible:text-ff-ink"

export function PriceListHero() {
    const mobileOnly = useHashQuery().get("view") === "mobile"

    return (
        <section className="relative overflow-hidden bg-ff-obsidian px-12 pb-10 pt-24 max-md:px-6 max-md:pt-16">
            <div className="mx-auto max-w-[860px]">
                <p className="mb-5 font-mono text-[13px] tracking-wide text-ff-beige/60">
                    FreshFades Barbershop · Prices in Malawi Kwacha
                </p>
                <h1 className="font-condensed text-[clamp(64px,13vw,168px)] uppercase leading-[0.85] text-ff-porcelain">
                    Price List
                </h1>
                <p className="mt-6 max-w-[520px] text-[17px] leading-relaxed text-ff-beige/80">
                    Cuts, shaves and grooming at our branches in Mulanje and Salima, or at your door within 20 km.
                </p>

                <div className="mt-9 flex flex-wrap items-center gap-3">
                    {!mobileOnly && (
                        <button onClick={() => scrollToSheet("in-shop")} className={CHIP}>
                            In-shop
                        </button>
                    )}
                    <button onClick={() => scrollToSheet("mobile")} className={CHIP}>
                        At your door
                    </button>
                    <button
                        onClick={() => navigate("book")}
                        className="min-h-[44px] cursor-pointer rounded-[14px] bg-ff-cobalt px-[22px] font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-transform duration-150 hover:-translate-y-0.5 sm:ml-auto"
                    >
                        Book now
                    </button>
                </div>
            </div>
        </section>
    )
}
