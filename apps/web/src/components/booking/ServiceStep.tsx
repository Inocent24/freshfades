import { cn } from "@/lib/utils"
import { BOOKABLE_OUTDOOR_SERVICES, BOOKABLE_SERVICES } from "@/constants/services"
import { parsePriceLabel, type BookableService } from "@/lib/services"
import { BackButton, CancelButton, ContinueButton } from "@/components/booking/StepControls"
import { formatMK } from "@/lib/money"

/** Converts a constants-based service list to BookableService (numeric amount parsed from its price label). */
function toBookable(list: { name: string; price: string }[]): BookableService[] {
    return list.map((service) => ({ name: service.name, price: service.price, amount: parsePriceLabel(service.price) }))
}

/** Sum of the selected services' amounts, formatted "MK10000"; "From " prefix when any selected service has no fixed price (amount 0) or is a range ("–" in its price label). */
function formatTotal(selected: BookableService[]): string {
    const sum = selected.reduce((total, service) => total + service.amount, 0)
    const approximate = selected.some((service) => service.amount === 0 || service.price.includes("–"))
    return `${approximate ? "From " : ""}${formatMK(sum)}`
}

export function ServiceStep({
    mobile = false,
    selected,
    onToggle,
    onBack,
    onContinue,
    services: servicesProp,
}: {
    /** Barber-on-the-Go flow: outdoor services only. */
    mobile?: boolean
    selected: BookableService[]
    onToggle: (service: BookableService) => void
    /** Omitted when this is the first step of the flow. */
    onBack?: () => void
    onContinue: () => void
    /** Services sourced from the API for the current flow; falls back to the constants when undefined. */
    services?: BookableService[]
}) {
    const services = servicesProp ?? toBookable(mobile ? BOOKABLE_OUTDOOR_SERVICES : BOOKABLE_SERVICES)

    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className={cn("font-condensed text-[clamp(28px,4vw,44px)] uppercase leading-[0.92] text-foreground", mobile ? "mb-2" : "mb-8")}>
                    {mobile ? "Choose an Outdoor Service" : "Choose Your Services"}
                </h2>
                {mobile && (
                    <p className="mb-9 text-sm text-muted-foreground">
                        Barber-on-the-Go · Travel fees quoted by distance (within 20km radius)
                    </p>
                )}
                <div className={cn("flex flex-col gap-2.5", selected.length > 0 ? "mb-4" : "mb-10")}>
                    {services.map((service) => {
                        const active = selected.some((s) => s.name === service.name)
                        return (
                            <button
                                type="button"
                                key={service.name}
                                onClick={() => onToggle(service)}
                                aria-pressed={active}
                                className={cn(
                                    "flex w-full cursor-pointer items-center justify-between gap-4 rounded-[20px] px-5 py-4 text-left",
                                    active
                                        ? "border-2 border-ff-ink bg-ff-ink text-ff-beige"
                                        : "border-2 border-ff-ink/20 bg-card text-foreground",
                                )}
                            >
                                <span className="flex items-center gap-2.5 text-[15px] font-medium">
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[6px]",
                                            active ? "bg-ff-beige text-ff-ink" : "border-2 border-ff-ink/40",
                                        )}
                                    >
                                        {active && (
                                            <svg aria-hidden="true" width="10" height="10" viewBox="0 0 16 16" fill="none">
                                                <path
                                                    d="M3 8.5l3.2 3.2L13 5"
                                                    stroke="currentColor"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                />
                                            </svg>
                                        )}
                                    </span>
                                    {service.name}
                                </span>
                                <span className="whitespace-nowrap font-condensed text-lg tabular-nums">
                                    {service.price}
                                </span>
                            </button>
                        )
                    })}
                </div>
                {selected.length > 0 && (
                    <div className="mb-10 flex items-center justify-between gap-4 rounded-[20px] border-2 border-ff-ink bg-ff-electric-violet px-5 py-4">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-ff-porcelain">TOTAL</p>
                        <p className="whitespace-nowrap font-condensed text-2xl tabular-nums text-ff-porcelain">{formatTotal(selected)}</p>
                    </div>
                )}
                <div className="flex gap-3">
                    {onBack && <BackButton onClick={onBack} />}
                    <ContinueButton enabled={selected.length > 0} onClick={onContinue}>
                        CONTINUE →
                    </ContinueButton>
                    <CancelButton />
                </div>
            </div>
        </section>
    )
}
