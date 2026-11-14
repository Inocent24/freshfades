import { useEffect, useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import { navigate, useHashQuery } from "@/lib/router"
import { IN_SHOP_SERVICES, OUTDOOR_SERVICES, type Service } from "@/constants/services"
import { fetchServices, formatServicePrice, isAddonName, stripAddonSuffix, type ApiService } from "@/lib/services"
import { TornPaper } from "@/components/services/TornPaper"

/** One line on a price sheet, from either the live API or the bundled fallback list. */
interface PriceRow {
    key: string
    name: string
    price: string
    addon: boolean
    description?: string | null
}

const fromFallback = (services: Service[]): PriceRow[] =>
    services.map((s) => ({ key: s.name, name: s.name, price: s.price, addon: Boolean(s.addon) }))

const fromApi = (services: ApiService[]): PriceRow[] =>
    services.map((s) => ({
        key: String(s.id),
        name: stripAddonSuffix(s.name),
        price: formatServicePrice(s),
        addon: isAddonName(s.name),
        description: s.description,
    }))

function PriceSheet({
    id,
    seed,
    tilt,
    title,
    note,
    stamp,
    stampClassName,
    tapeClassName,
    rows,
}: {
    id: string
    seed: number
    tilt: number
    title: string
    note: string
    stamp: string
    stampClassName: string
    tapeClassName?: string
    rows: PriceRow[] | null
}) {
    const reduceMotion = useReducedMotion()

    return (
        <motion.section
            id={id}
            aria-labelledby={`${id}-title`}
            className="scroll-mt-28"
            initial={reduceMotion ? false : { opacity: 0, y: 28 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
            <TornPaper seed={seed} tilt={tilt} tapeClassName={tapeClassName}>
                <div className="px-12 pb-14 pt-16 max-sm:px-6 max-sm:pb-12 max-sm:pt-14">
                    <header className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b-2 border-ff-ink pb-5">
                        <div>
                            <p className="mb-1.5 font-mono text-xs tracking-wide text-ff-ink/60">{note}</p>
                            <h2
                                id={`${id}-title`}
                                className="font-condensed text-[clamp(34px,5vw,56px)] uppercase leading-[0.9] text-ff-ink"
                            >
                                {title}
                            </h2>
                        </div>
                        <span
                            className={`-rotate-6 rounded-md border-2 px-2.5 py-1 font-condensed text-sm uppercase tracking-[0.12em] opacity-85 ${stampClassName}`}
                        >
                            {stamp}
                        </span>
                    </header>

                    {rows ? (
                        <ul className="flex flex-col gap-4">
                            {rows.map((row) => (
                                <li key={row.key}>
                                    <div className="flex items-center gap-3">
                                        <div className="min-w-0 max-w-[70%] leading-snug">
                                            <span className="text-[15px] font-medium text-ff-ink sm:text-base">{row.name}</span>
                                            {row.addon && (
                                                <span className="ml-2 inline-block -translate-y-px rounded-full border border-ff-ink/45 px-[7px] py-px align-middle text-[10px] font-semibold tracking-[0.1em] text-ff-ink/70">
                                                    ADD-ON
                                                </span>
                                            )}
                                        </div>
                                        {/* Dotted leader from the name to the price, as on a barbershop board. */}
                                        <span aria-hidden className="min-w-4 flex-1 translate-y-1 border-b-2 border-dotted border-ff-ink/30" />
                                        <span className="max-w-[7.5rem] shrink-0 text-right font-condensed text-[19px] leading-[1.05] sm:max-w-none sm:whitespace-nowrap tabular-nums text-ff-ink sm:text-[26px]">
                                            {row.price}
                                        </span>
                                    </div>
                                    {row.description && <p className="mt-1 text-xs text-ff-ink/60">{row.description}</p>}
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <ul aria-busy="true" aria-label="Loading prices" className="flex flex-col gap-5">
                            {Array.from({ length: 6 }, (_, i) => (
                                <li key={i} className="flex items-center gap-3">
                                    <span className="h-3.5 w-2/5 animate-pulse rounded bg-ff-ink/10" />
                                    <span className="flex-1" />
                                    <span className="h-5 w-20 animate-pulse rounded bg-ff-ink/10" />
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </TornPaper>
        </motion.section>
    )
}

export function PriceList() {
    // "#/services?view=mobile" (Barber-on-the-Go CTA) shows only the outdoor/mobile section.
    const mobileOnly = useHashQuery().get("view") === "mobile"

    const [services, setServices] = useState<ApiService[] | null>(null)
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        fetchServices()
            .then(setServices)
            .catch(() => setFailed(true))
    }, [])

    const inShop = failed
        ? fromFallback(IN_SHOP_SERVICES)
        : services && fromApi(services.filter((s) => s.category === "in-shop"))
    const outdoor = failed
        ? fromFallback(OUTDOOR_SERVICES)
        : services && fromApi(services.filter((s) => s.category === "outdoor"))

    return (
        <section className="relative overflow-hidden bg-ff-obsidian px-12 pb-28 pt-20 max-md:px-5 max-md:pb-20 max-md:pt-14">
            {/* Soft overhead light so the sheets read as pinned to a wall. */}
            <div
                aria-hidden
                className="pointer-events-none absolute inset-0"
                style={{
                    background:
                        "radial-gradient(70% 40% at 50% 0%, rgba(237,230,216,0.10), transparent 70%)," +
                        "radial-gradient(50% 35% at 50% 60%, rgba(201,168,76,0.06), transparent 70%)",
                }}
            />
            <div className="relative mx-auto flex max-w-[860px] flex-col gap-24 max-md:gap-16">
                {!mobileOnly && (
                    <PriceSheet
                        id="in-shop"
                        seed={3}
                        tilt={-0.6}
                        title="In-Shop Services"
                        note="Walk in or book ahead"
                        stamp="All branches"
                        stampClassName="border-ff-orange text-ff-orange"
                        rows={inShop}
                    />
                )}

                <PriceSheet
                    id="mobile"
                    seed={11}
                    tilt={0.7}
                    title="Outdoor / Mobile"
                    note="We come to you"
                    stamp="Within 20 km"
                    stampClassName="border-ff-electric-violet text-ff-electric-violet"
                    tapeClassName="rotate-2 bg-ff-electric-violet/35"
                    rows={outdoor}
                />

                {mobileOnly && (
                    <div className="text-center">
                        <button
                            onClick={() => navigate("services")}
                            className="cursor-pointer bg-transparent font-mono text-xs tracking-[0.15em] text-ff-beige/75 underline-offset-4 hover:text-ff-porcelain hover:underline"
                        >
                            VIEW FULL PRICE LIST
                        </button>
                    </div>
                )}
            </div>
        </section>
    )
}
