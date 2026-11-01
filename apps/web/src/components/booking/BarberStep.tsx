import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { BARBERS, type Barber } from "@/constants/barbers"
import { fetchActiveBarbersForBranch } from "@/lib/staff"
import { BackButton, CancelButton, ContinueButton } from "@/components/booking/StepControls"

const THUMB_CLASSES = ["bg-stone-900", "bg-slate-900", "bg-neutral-900"]

/** Barbers not in the static BARBERS constant (added via the admin Barbers panel) get a generic profile until marketing copy is written for them. */
function toDisplayBarber(id: string, branchId: string, name: string): Barber {
    const known = BARBERS.find((barber) => barber.id === id)
    if (known) return known
    return {
        id,
        branchId,
        name,
        initial: name.trim().charAt(0).toUpperCase() || "?",
        specialty: "Barber",
        rating: 5,
        isSenior: false,
        clientCount: "New",
        gallery: [],
    }
}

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

    useEffect(() => {
        if (!branchId) return
        let cancelled = false
        fetchActiveBarbersForBranch(branchId)
            .then((apiBarbers) => {
                if (cancelled) return
                const anyAvailable = BARBERS.find((barber) => barber.id === "any")
                const mapped = apiBarbers.map((barber) => toDisplayBarber(barber.id, barber.branchId, barber.name))
                setBarbers(anyAvailable ? [anyAvailable, ...mapped] : mapped)
                setLoadedBranchId(branchId)
            })
            .catch(() => {
                if (cancelled) return
                setBarbers([])
                setLoadedBranchId(branchId)
            })
        return () => {
            cancelled = true
        }
    }, [branchId])

    const loading = loadedBranchId !== branchId

    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[760px]">
                <h2 className="mb-2 font-condensed text-[clamp(28px,4vw,44px)] uppercase leading-[0.92] text-foreground">Choose Your Barber</h2>
                <p className="mb-9 text-sm text-muted-foreground">{contextLine}</p>
                <div className="mb-10 flex flex-col gap-3.5">
                    {loading || barbers === null ? (
                        <p className="text-sm text-muted-foreground">Loading barbers…</p>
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
                                                    <span className="rounded-full bg-ff-electric-violet px-[7px] py-[3px] text-[11px] font-bold tracking-[0.5px] text-ff-porcelain">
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
                                        <span className="block shrink-0 text-right">
                                            <span className="mb-1 flex justify-end gap-0.5">
                                                {Array.from({ length: barber.rating }).map((_, index) => (
                                                    <span key={index} className={cn("text-[11px]", active ? "text-ff-beige" : "text-ff-ink")}>★</span>
                                                ))}
                                            </span>
                                            <span className={cn("block text-[11px]", active ? "text-ff-beige/80" : "text-muted-foreground")}>{barber.clientCount} clients</span>
                                        </span>
                                    </span>
                                </button>
                            )
                        })
                    )}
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
