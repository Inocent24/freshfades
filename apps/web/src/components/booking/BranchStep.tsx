import { cn } from "@/lib/utils"
import { BRANCHES, type Branch } from "@/constants/branches"
import { CancelButton, ContinueButton, StepActions } from "@/components/booking/StepControls"

export function BranchStep({
    selected,
    onSelect,
    onContinue,
    onCancel,
    subline,
}: {
    selected: Branch | null
    onSelect: (branch: Branch) => void
    onContinue: () => void
    onCancel?: () => void
    /** Optional line shown under the heading. */
    subline?: string
}) {
    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className={cn("font-condensed text-[clamp(28px,4vw,44px)] uppercase leading-[0.92] text-foreground", subline ? "mb-2" : "mb-8")}>Choose a Branch</h2>
                {subline && <p className="mb-9 text-sm text-muted-foreground">{subline}</p>}
                <div className="mb-10 flex flex-col gap-3">
                    {BRANCHES.map((branch) => {
                        const active = selected?.id === branch.id
                        return (
                            <button
                                type="button"
                                key={branch.id}
                                onClick={() => onSelect(branch)}
                                aria-pressed={active}
                                className={cn(
                                    "block w-full cursor-pointer rounded-[20px] px-[22px] py-5 text-left",
                                    active
                                        ? "border-2 border-ff-ink bg-ff-ink text-ff-beige"
                                        : "border-2 border-ff-ink/20 bg-card text-foreground",
                                )}
                            >
                                <span className="flex items-center justify-between">
                                    <span className="block">
                                        <span className="mb-1 block font-condensed text-2xl uppercase leading-[0.92]">{branch.name}</span>
                                        <span className={cn("block text-[13px]", active ? "text-ff-beige/80" : "text-muted-foreground")}>{branch.address[0]}</span>
                                    </span>
                                    <span
                                        aria-hidden="true"
                                        className={cn(
                                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                                            active ? "border-ff-beige" : "border-ff-ink/40",
                                        )}
                                    >
                                        {active && <span className="block h-2.5 w-2.5 rounded-full bg-ff-beige" />}
                                    </span>
                                </span>
                            </button>
                        )
                    })}
                </div>
                <StepActions stick={selected !== null}>
                    <ContinueButton enabled={selected !== null} onClick={onContinue}>
                        CONTINUE →
                    </ContinueButton>
                    <CancelButton onCancel={onCancel} />
                </StepActions>
            </div>
        </section>
    )
}
