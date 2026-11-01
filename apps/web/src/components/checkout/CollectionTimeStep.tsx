import { cn } from "@/lib/utils"
import { BackButton, CancelButton, ContinueButton } from "@/components/booking/StepControls"

/** 1-hour slots from 9:00 AM to 6:00 PM (placeholder availability until live schedules are wired). */
const TIME_SLOTS = [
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

export function CollectionTimeStep({
    contextLine,
    date,
    onDateChange,
    slot,
    onSlotSelect,
    onBack,
    onContinue,
    onCancel,
}: {
    /** "Branch · MK<total>" summary shown under the heading. */
    contextLine: string
    date: string
    onDateChange: (date: string) => void
    slot: string | null
    onSlotSelect: (slot: string) => void
    onBack: () => void
    onContinue: () => void
    onCancel?: () => void
}) {
    const today = new Date().toISOString().slice(0, 10)

    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className="mb-2 font-condensed text-[clamp(28px,4vw,44px)] uppercase leading-[0.92] text-foreground">Choose a Collection Time</h2>
                <p className="mb-9 text-sm text-muted-foreground">{contextLine}</p>

                <div className="mb-7">
                    <label className="mb-2.5 block text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">COLLECTION DATE</label>
                    <input
                        type="date"
                        min={today}
                        value={date}
                        onChange={(event) => onDateChange(event.target.value)}
                        className="w-full rounded-[14px] border-2 border-ff-ink/70 bg-ff-paper px-4 py-3.5 font-sans text-[15px] text-foreground outline-none focus:border-ff-ink"
                    />
                </div>

                <div className="mb-10 grid grid-cols-4 gap-2.5 max-sm:grid-cols-2">
                    {TIME_SLOTS.map((option) => {
                        const active = slot === option
                        return (
                            <button
                                key={option}
                                onClick={() => onSlotSelect(option)}
                                className={cn(
                                    "cursor-pointer rounded-[14px] py-3.5 text-center font-sans text-[15px] font-medium tabular-nums",
                                    active
                                        ? "border-2 border-ff-ink bg-ff-ink text-ff-beige"
                                        : "border-2 border-ff-ink/20 bg-card text-foreground hover:border-ff-ink",
                                )}
                            >
                                {option}
                            </button>
                        )
                    })}
                </div>

                <div className="flex gap-3">
                    <BackButton onClick={onBack} />
                    <ContinueButton enabled={date !== "" && slot !== null} onClick={onContinue}>
                        CONTINUE →
                    </ContinueButton>
                    <CancelButton onCancel={onCancel} />
                </div>
            </div>
        </section>
    )
}
