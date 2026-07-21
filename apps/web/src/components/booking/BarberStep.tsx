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
                <h2 className="mb-2 font-serif text-[26px] text-foreground">Choose Your Barber</h2>
                <p className="mb-9 text-sm text-muted-foreground/60">{contextLine}</p>
                <div className="mb-10 flex flex-col gap-3.5">
                    {loading || barbers === null ? (
                        <p className="text-sm text-muted-foreground/60">Loading barbers…</p>
                    ) : (
                        barbers.map((barber) => {
                            const active = selected?.id === barber.id
                            return (
                                <div
                                    key={barber.id}
                                    onClick={() => onSelect(barber)}
                                    className={cn(
                                        "cursor-pointer rounded-xl px-5 py-[18px]",
                                        active
                                            ? "border-2 border-primary bg-primary/[0.08]"
                                            : "border border-white/[0.08] bg-white/[0.025]",
                                    )}
                                >
                                    <div className="flex items-center gap-[18px]">
                                        <div
                                            className={cn(
                                                "flex h-[58px] w-[58px] shrink-0 items-center justify-center rounded-full border-2 bg-gradient-to-br from-secondary to-accent",
                                                active ? "border-primary" : "border-white/[0.08]",
                                            )}
                                        >
                                            <span className="font-serif text-xl text-primary">{barber.initial}</span>
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <div className="mb-[3px] flex items-center gap-2">
                                                <h3 className="font-serif text-[17px] text-foreground">{barber.name}</h3>
                                                {barber.isSenior && (
                                                    <span className="rounded-[3px] bg-primary/15 px-[7px] py-[3px] text-[9px] font-bold tracking-[0.5px] text-primary">
                                                        SENIOR
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mb-2 text-xs text-muted-foreground/60">{barber.specialty}</p>
                                            <div className="flex gap-[5px] max-sm:hidden">
                                                {barber.gallery.map((label, index) => (
                                                    <div
                                                        key={label}
                                                        className={cn(
                                                            "flex h-[52px] w-[68px] shrink-0 items-end justify-start rounded-[5px] border border-white/[0.08] px-[5px] py-1",
                                                            THUMB_CLASSES[index % THUMB_CLASSES.length],
                                                        )}
                                                    >
                                                        <span className="text-[7px] tracking-[0.5px] text-primary/60">{label}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <div className="mb-1 flex justify-end gap-0.5">
                                                {Array.from({ length: barber.rating }).map((_, index) => (
                                                    <span key={index} className="text-[11px] text-primary">★</span>
                                                ))}
                                            </div>
                                            <p className="text-[11px] text-muted-foreground/60">{barber.clientCount} clients</p>
                                        </div>
                                    </div>
                                </div>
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
