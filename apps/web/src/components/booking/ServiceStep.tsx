import { cn } from "@/lib/utils"
import { BOOKABLE_SERVICES, type Service } from "@/constants/services"
import { BackButton, CancelButton, ContinueButton } from "@/components/booking/StepControls"

export function ServiceStep({
    selected,
    onSelect,
    onBack,
    onContinue,
}: {
    selected: Service | null
    onSelect: (service: Service) => void
    onBack: () => void
    onContinue: () => void
}) {
    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className="mb-8 font-serif text-[26px] text-foreground">Choose a Service</h2>
                <div className="mb-10 flex flex-col gap-2.5">
                    {BOOKABLE_SERVICES.map((service) => {
                        const active = selected?.name === service.name
                        return (
                            <div
                                key={service.name}
                                onClick={() => onSelect(service)}
                                className={cn(
                                    "flex cursor-pointer items-center justify-between gap-4 rounded-[10px] px-5 py-4",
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
                    <BackButton onClick={onBack} />
                    <ContinueButton enabled={selected !== null} onClick={onContinue}>
                        CONTINUE →
                    </ContinueButton>
                    <CancelButton />
                </div>
            </div>
        </section>
    )
}
