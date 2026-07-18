import { cn } from "@/lib/utils"
import { BOOKABLE_OUTDOOR_SERVICES, BOOKABLE_SERVICES, type Service } from "@/constants/services"
import { BackButton, CancelButton, ContinueButton } from "@/components/booking/StepControls"

export function ServiceStep({
    mobile = false,
    selected,
    onSelect,
    onBack,
    onContinue,
    services: servicesProp,
}: {
    /** Barber-on-the-Go flow: outdoor services only. */
    mobile?: boolean
    selected: Service | null
    onSelect: (service: Service) => void
    /** Omitted when this is the first step of the flow. */
    onBack?: () => void
    onContinue: () => void
    /** In-shop services sourced from the API; falls back to constants when undefined (mobile flow keeps using constants). */
    services?: Service[]
}) {
    const services = mobile ? BOOKABLE_OUTDOOR_SERVICES : (servicesProp ?? BOOKABLE_SERVICES)

    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className={cn("font-serif text-[26px] text-foreground", mobile ? "mb-2" : "mb-8")}>
                    {mobile ? "Choose an Outdoor Service" : "Choose a Service"}
                </h2>
                {mobile && (
                    <p className="mb-9 text-sm text-muted-foreground/60">
                        Barber-on-the-Go · Travel fees quoted by distance (within 20km radius)
                    </p>
                )}
                <div className="mb-10 flex flex-col gap-2.5">
                    {services.map((service) => {
                        const active = selected?.name === service.name
                        return (
                            <div
                                key={service.name}
                                onClick={() => onSelect(service)}
                                className={cn(
                                    "flex cursor-pointer items-center justify-between gap-4 rounded-xl px-5 py-4",
                                    active
                                        ? "border-2 border-primary bg-primary/[0.08]"
                                        : "border border-white/[0.08] bg-white/[0.025]",
                                )}
                            >
                                <p className="text-[15px] font-medium text-foreground">{service.name}</p>
                                <p className="whitespace-nowrap text-[15px] font-semibold tabular-nums text-primary">
                                    {service.price}
                                </p>
                            </div>
                        )
                    })}
                </div>
                <div className="flex gap-3">
                    {onBack && <BackButton onClick={onBack} />}
                    <ContinueButton enabled={selected !== null} onClick={onContinue}>
                        CONTINUE →
                    </ContinueButton>
                    <CancelButton />
                </div>
            </div>
        </section>
    )
}
