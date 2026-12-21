import { Fragment } from "react"
import { cn } from "@/lib/utils"

/** Page title plus the progress indicator (filled up to the current 1-based step). */
export function BookingHeader({
    step,
    labels,
    subtitle = "Reserve your chair at any of our 3 branches",
}: {
    step: number
    labels: string[]
    subtitle?: string
}) {
    return (
        <section className="bg-background px-12 pb-12 pt-[72px] max-md:px-6">
            <div className="mx-auto max-w-[680px] text-center">
                <p className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                    FRESHFADES BARBERSHOP
                </p>
                <h1 className="mb-3.5 font-condensed text-[clamp(44px,7vw,104px)] uppercase leading-[0.92] text-foreground">
                    Book Your Appointment
                </h1>
                <p className="text-[15px] leading-[1.7] text-muted-foreground">
                    {subtitle}
                </p>
            </div>
            <ol aria-label="Booking progress" className="mx-auto mt-10 flex max-w-[560px] items-center">
                {labels.map((label, index) => (
                    <Fragment key={label}>
                        {index > 0 && <li aria-hidden="true" className="mb-5 h-0.5 flex-1 bg-ff-ink/20" />}
                        <li
                            aria-current={step === index + 1 ? "step" : undefined}
                            className="flex flex-1 flex-col items-center gap-2"
                        >
                            <div
                                aria-hidden="true"
                                className={cn(
                                    "flex h-8 w-8 items-center justify-center rounded-[10px] font-condensed text-base",
                                    step >= index + 1
                                        ? "bg-ff-ink text-ff-beige"
                                        : "border-2 border-ff-ink/20 bg-card text-muted-foreground",
                                )}
                            >
                                {index + 1}
                            </div>
                            <p className="text-[11px] tracking-[0.5px] text-muted-foreground">
                                {label}
                                {step > index + 1 && <span className="sr-only"> (completed)</span>}
                            </p>
                        </li>
                    </Fragment>
                ))}
            </ol>
        </section>
    )
}
