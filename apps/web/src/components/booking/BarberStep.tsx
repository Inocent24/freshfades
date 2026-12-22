import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { BARBERS, toDisplayBarber, type Barber } from "@/constants/barbers"
import { fetchActiveBarbersForBranch } from "@/lib/staff"
import { BackButton, CancelButton, ContinueButton, StepActions } from "@/components/booking/StepControls"

const THUMB_CLASSES = ["bg-stone-900", "bg-slate-900", "bg-neutral-900"]

export function BarberStep({
    contextLine,
    branchId,
    selected,
    onSelect,
    onBack,
    onContinue,
}: {
    /** "Branch · Service" summary shown under the heading. */
    contextLine: string
    /** Only this branch's barbers (plus "Any Available") are offered. */
    branchId: string
    selected: Barber | null
    onSelect: (barber: Barber) => void
    onBack: () => void
    onContinue: () => void
}) {
    const [barbers, setBarbers] = useState<Barber[] | null>(null)
    // Which branchId `barbers` was loaded for — lets the render below show a loading
    // state on branch change without setState-ing synchronously inside the effect.
    const [loadedBranchId, setLoadedBranchId] = useState<string | null>(null)
    const [failed, setFailed] = useState(false)
    // Bumped by TRY AGAIN to run the fetch again.
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        if (!branchId) return
        let cancelled = false
        fetchActiveBarbersForBranch(branchId)
            .then((apiBarbers) => {
                if (cancelled) return
                const anyAvailable = BARBERS.find((barber) => barber.id === "any")
                const mapped = apiBarbers.map((barber) => toDisplayBarber(barber.id, barber.branchId, barber.name))
                setBarbers(anyAvailable && mapped.length > 0 ? [anyAvailable, ...mapped] : mapped)
                setFailed(false)
                setLoadedBranchId(branchId)
            })
            .catch(() => {
                if (cancelled) return
                setFailed(true)
                setLoadedBranchId(branchId)
            })
        return () => {
            cancelled = true
        }
    }, [branchId, attempt])

    const loading = loadedBranchId !== branchId
    // "Any Available" is only listed alongside real barbers, so an empty list means the branch has none.
    const noBarbers = !loading && !failed && barbers?.length === 0

    const retry = () => {
        setFailed(false)
        setLoadedBranchId(null)
        setAttempt((current) => current + 1)
    }

    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[760px]">
                <h2 className="mb-2 font-condensed text-[clamp(28px,4vw,44px)] uppercase leading-[0.92] text-foreground">Choose Your Barber</h2>
                <p className="mb-9 text-sm text-muted-foreground">{contextLine}</p>
                <div className="mb-10 flex flex-col gap-3.5">
                    {loading ? (
                        <p role="status" className="text-sm text-muted-foreground">Loading barbers…</p>
                    ) : failed || barbers === null ? (
                        <div>
                            <p role="alert" className="mb-4 text-sm font-medium text-destructive">
                                We couldn't load the barbers. Check your connection and try again.
                            </p>
                            <button
                                type="button"
                                onClick={retry}
                                className="min-h-[44px] cursor-pointer rounded-[14px] bg-ff-cobalt px-7 py-3.5 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-transform duration-150 hover:-translate-y-0.5"
                            >
                                TRY AGAIN
                            </button>
                        </div>
                    ) : noBarbers ? (
                        <p role="status" className="text-sm text-foreground">
                            This branch has no barbers available right now. Please choose another branch or call the shop.
                        </p>
                    ) : (
                        barbers.map((barber) => {
                            const active = selected?.id === barber.id
                            return (
                                <button
                                    type="button"
                                    key={barber.id}
                                    onClick={() => onSelect(barber)}
                                    aria-pressed={active}
                                    className={cn(
                                        "block w-full cursor-pointer rounded-[20px] px-5 py-[18px] text-left",
                                        active
                                            ? "border-2 border-ff-ink bg-ff-ink text-ff-beige"
                                            : "border-2 border-ff-ink/20 bg-card text-foreground",
                                    )}
                                >
                                    <span className="flex items-center gap-[18px]">
                                        <span
                                            className={cn(
                                                "flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-[10px] border-2 bg-ff-teal",
                                                active ? "border-ff-beige" : "border-ff-ink",
                                            )}
                                        >
                                            <span className="font-condensed text-2xl text-ff-ink">{barber.initial}</span>
                                        </span>
                                        <span className="block min-w-0 flex-1">
                                            <span className="mb-[3px] flex items-center gap-2">
                                                <span className="block font-condensed text-xl uppercase leading-[0.92]">{barber.name}</span>
                                                {barber.isSenior && (
                                                    <span className="rounded-full bg-ff-teal px-[7px] py-[3px] text-[11px] font-bold tracking-[0.5px] text-ff-ink">
                                                        SENIOR
                                                    </span>
                                                )}
                                            </span>
                                            <span className={cn("mb-2 block text-xs", active ? "text-ff-beige/80" : "text-muted-foreground")}>{barber.specialty}</span>
                                            <span className="flex gap-[5px] max-sm:hidden">
                                                {barber.gallery.map((label, index) => (
                                                    <span
                                                        key={label}
                                                        className={cn(
                                                            "flex h-[52px] w-[68px] shrink-0 items-end justify-start rounded-[10px] border border-ff-beige/15 px-[5px] py-1",
                                                            THUMB_CLASSES[index % THUMB_CLASSES.length],
                                                        )}
                                                    >
                                                        <span className="text-[11px] tracking-[0.5px] text-ff-beige/80">{label}</span>
                                                    </span>
                                                ))}
                                            </span>
                                        </span>
                                    </span>
                                </button>
                            )
                        })
                    )}
                </div>
                <StepActions>
                    <BackButton onClick={onBack} />
                    <ContinueButton enabled={selected !== null && !noBarbers} onClick={onContinue}>
                        CONTINUE →
                    </ContinueButton>
                    <CancelButton />
                </StepActions>
            </div>
        </section>
    )
}
