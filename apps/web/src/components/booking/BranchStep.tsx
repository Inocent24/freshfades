import { cn } from "@/lib/utils"
import { BRANCHES, type Branch } from "@/constants/branches"
import { CancelButton, ContinueButton } from "@/components/booking/StepControls"

export function BranchStep({
    selected,
    onSelect,
    onContinue,
    onCancel,
}: {
    selected: Branch | null
    onSelect: (branch: Branch) => void
    onContinue: () => void
    onCancel?: () => void
}) {
    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className="mb-8 font-condensed text-[clamp(28px,4vw,44px)] uppercase leading-[0.92] text-foreground">Choose a Branch</h2>
                <div className="mb-10 flex flex-col gap-3">
                    {BRANCHES.map((branch) => {
                        const active = selected?.id === branch.id
                        return (
                            <div
                                key={branch.id}
                                onClick={() => onSelect(branch)}
                                className={cn(
                                    "cursor-pointer rounded-[20px] px-[22px] py-5",
                                    active
                                        ? "border-2 border-ff-ink bg-ff-ink text-ff-beige"
                                        : "border-2 border-ff-ink/20 bg-card text-foreground",
                                )}
                            >
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="mb-1 font-condensed text-2xl uppercase leading-[0.92]">{branch.name}</h3>
                                        <p className={cn("text-[13px]", active ? "text-ff-beige/80" : "text-muted-foreground")}>{branch.address[0]}</p>
                                    </div>
                                    <div
                                        className={cn(
                                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                                            active ? "border-ff-beige" : "border-ff-ink/40",
                                        )}
                                    >
                                        {active && <div className="h-2.5 w-2.5 rounded-full bg-ff-beige" />}
                                    </div>
                                </div>
                            </div>
                        )
                    })}
                </div>
                <div className="flex gap-3">
                    <ContinueButton enabled={selected !== null} onClick={onContinue}>
                        CONTINUE →
                    </ContinueButton>
                    <CancelButton onCancel={onCancel} />
                </div>
            </div>
        </section>
    )
}
