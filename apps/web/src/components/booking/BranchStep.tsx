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
                <h2 className="mb-8 font-serif text-[26px] text-foreground">Choose a Branch</h2>
                <div className="mb-10 flex flex-col gap-3">
                    {BRANCHES.map((branch) => {
                        const active = selected?.id === branch.id
                        return (
                            <div
                                key={branch.id}
                                onClick={() => onSelect(branch)}
                                className={cn(
                                    "cursor-pointer rounded-xl px-[22px] py-5",
                                    active
                                        ? "border-2 border-primary bg-primary/[0.08]"
                                        : "border border-white/[0.08] bg-white/[0.025]",
                                )}
                            >
                                <div className="flex items-center justify-between">
                                    <div>
                                        <h3 className="mb-1 font-serif text-lg text-foreground">{branch.name}</h3>
                                        <p className="text-[13px] text-muted-foreground/60">{branch.address[0]}</p>
                                    </div>
                                    <div
                                        className={cn(
                                            "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2",
                                            active ? "border-primary" : "border-white/20",
                                        )}
                                    >
                                        {active && <div className="h-2.5 w-2.5 rounded-full bg-primary" />}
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
