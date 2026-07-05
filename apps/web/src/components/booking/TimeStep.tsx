import { cn } from "@/lib/utils"
import { BackButton, CancelButton, ContinueButton } from "@/components/booking/StepControls"

/** 1-hour slots from 9:00 AM to 6:00 PM (placeholder availability until live schedules are wired). */
export const TIME_SLOTS = [
    "9:00 AM",
    "10:00 AM",
    "11:00 AM",
    "12:00 PM",
    "1:00 PM",
    "2:00 PM",
    "3:00 PM",
    "4:00 PM",
    "5:00 PM",
    "6:00 PM",
]

export function TimeStep({
    contextLine,
    selected,
    onSelect,
    onBack,
    onContinue,
}: {
    /** "Branch · Service · Barber" summary shown under the heading. */
    contextLine: string
    selected: string | null
    onSelect: (time: string) => void
    onBack: () => void
    onContinue: () => void
}) {
    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className="mb-2 font-serif text-[26px] text-foreground">Choose a Time</h2>
                <p className="mb-9 text-sm text-muted-foreground/60">{contextLine}</p>
                <div className="mb-10 grid grid-cols-4 gap-2.5 max-sm:grid-cols-2">
                    {TIME_SLOTS.map((slot) => {
                        const active = selected === slot
                        return (
                            <button
                                key={slot}
                                onClick={() => onSelect(slot)}
                                className={cn(
                                    "cursor-pointer rounded-[10px] py-3.5 text-center font-sans text-[15px] font-medium tabular-nums",
                                    active
                                        ? "border-2 border-primary bg-primary/[0.08] text-foreground"
                                        : "border border-white/[0.08] bg-white/[0.025] text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {slot}
                            </button>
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
