import { cn } from "@/lib/utils"

const STEPS = ["BRANCH", "SERVICE", "BARBER", "YOUR NAME"]

/** Page title plus the 1–4 progress indicator (filled up to the current step). */
export function BookingHeader({ step }: { step: number }) {
    return (
        <section className="bg-background px-12 pb-12 pt-[72px] max-md:px-6">
            <div className="mx-auto max-w-[680px] text-center">
                <p className="mb-3.5 text-[10px] font-semibold tracking-[3.5px] text-primary">
                    FRESHFADES BARBERSHOP
                </p>
                <h1 className="mb-3.5 font-serif text-[clamp(30px,5vw,52px)] text-foreground">
                    Book Your Appointment
                </h1>
                <p className="text-[15px] leading-[1.7] text-muted-foreground">
                    Reserve your chair at any of our 3 branches
                </p>
            </div>
            <div className="mx-auto mt-10 flex max-w-[560px] items-center">
                {STEPS.map((label, index) => (
                    <div key={label} className="contents">
                        {index > 0 && <div className="mb-5 h-px flex-1 bg-white/10" />}
                        <div className="flex flex-1 flex-col items-center gap-2">
                            <div
                                className={cn(
                                    "flex h-8 w-8 items-center justify-center rounded-full font-sans text-[13px] font-bold",
                                    step >= index + 1
                                        ? "bg-primary text-primary-foreground"
                                        : "bg-white/[0.08] text-muted-foreground/50",
                                )}
                            >
                                {index + 1}
                            </div>
                            <p className="text-[9px] tracking-[1.5px] text-muted-foreground/60">{label}</p>
                        </div>
                    </div>
                ))}
            </div>
        </section>
    )
}
