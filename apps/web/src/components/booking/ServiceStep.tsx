import { cn } from "@/lib/utils"
import { BOOKABLE_OUTDOOR_SERVICES, BOOKABLE_SERVICES } from "@/constants/services"
import { parsePriceLabel, type BookableService } from "@/lib/services"
import { BackButton, CancelButton, ContinueButton } from "@/components/booking/StepControls"

/** Converts a constants-based service list to BookableService (numeric amount parsed from its price label). */
function toBookable(list: { name: string; price: string }[]): BookableService[] {
    return list.map((service) => ({ name: service.name, price: service.price, amount: parsePriceLabel(service.price) }))
}

/** Sum of the selected services' amounts, formatted "MK10,000"; "From " prefix when any selected service has no fixed price (amount 0) or is a range ("–" in its price label). */
function formatTotal(selected: BookableService[]): string {
    const sum = selected.reduce((total, service) => total + service.amount, 0)
    const approximate = selected.some((service) => service.amount === 0 || service.price.includes("–"))
    return `${approximate ? "From " : ""}MK${sum.toLocaleString("en-US")}`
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
    /** In-shop services sourced from the API; falls back to constants when undefined (mobile flow keeps using constants). */
    services?: BookableService[]
}) {
    const services = mobile ? toBookable(BOOKABLE_OUTDOOR_SERVICES) : (servicesProp ?? toBookable(BOOKABLE_SERVICES))

    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className={cn("font-serif text-[26px] text-foreground", mobile ? "mb-2" : "mb-8")}>
                    {mobile ? "Choose an Outdoor Service" : "Choose Your Services"}
                </h2>
                {mobile && (
                    <p className="mb-9 text-sm text-muted-foreground/60">
                        Barber-on-the-Go · Travel fees quoted by distance (within 20km radius)
                    </p>
                )}
                <div className={cn("flex flex-col gap-2.5", selected.length > 0 ? "mb-4" : "mb-10")}>
                    {services.map((service) => {
                        const active = selected.some((s) => s.name === service.name)
                        return (
                            <div
                                key={service.name}
                                onClick={() => onToggle(service)}
                                role="button"
                                aria-pressed={active}
                                className={cn(
                                    "flex cursor-pointer items-center justify-between gap-4 rounded-xl px-5 py-4",
                                    active
                                        ? "border-2 border-primary bg-primary/[0.08]"
                                        : "border border-white/[0.08] bg-white/[0.025]",
                                )}
                            >
                                <p className="flex items-center gap-2.5 text-[15px] font-medium text-foreground">
                                    <span
                                        className={cn(
                                            "flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full",
                                            active ? "bg-primary text-primary-foreground" : "border border-white/[0.18]",
                                        )}
                                    >
                                        {active && (
                                            <svg width="10" height="10" viewBox="0 0 16 16" fill="none">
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
                                </p>
                                <p className="whitespace-nowrap text-[15px] font-semibold tabular-nums text-primary">
                                    {service.price}
                                </p>
                            </div>
                        )
                    })}
                </div>
                {selected.length > 0 && (
                    <div className="mb-10 flex items-center justify-between gap-4 rounded-xl border border-primary/40 bg-primary/[0.06] px-5 py-4">
                        <p className="text-[11px] font-bold tracking-[2px] text-primary">TOTAL</p>
                        <p className="whitespace-nowrap text-[17px] font-bold tabular-nums text-primary">{formatTotal(selected)}</p>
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
