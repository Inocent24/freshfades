import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { BRANCHES, type Branch } from "@/constants/branches"
import { LOCATION_CARD_IMAGE } from "@/constants/images"
import { useQueueSummary, WAIT_PER_CLIENT_MIN } from "@/lib/queue"

function DetailLabel({ children }: { children: React.ReactNode }) {
    return <p className="mb-1.5 text-[10px] tracking-[2px] text-muted-foreground/50">{children}</p>
}

function LocationCard({ branch, waitingAhead }: { branch: Branch; waitingAhead: number | null }) {
    const busy = (waitingAhead ?? 0) >= 4

    return (
        <div className="overflow-hidden rounded-xl border border-white/[0.07] bg-white/[0.03]">
            <div className="relative h-[220px] overflow-hidden">
                <div className={cn("absolute inset-0 bg-gradient-to-br", branch.imagePlaceholderClass)} />
                <div
                    className="ken-burns absolute bg-cover bg-center"
                    style={{
                        backgroundImage: `url('${LOCATION_CARD_IMAGE[branch.id]}')`,
                        top: "-5%",
                        left: "-5%",
                        width: "110%",
                        height: "110%",
                    }}
                />
                <div className="absolute inset-0 bg-[rgba(0,0,0,0.55)]" />
                <span className="absolute right-3.5 top-3.5 rounded-[3px] bg-green-500 px-2.5 py-[5px] text-[9px] font-bold tracking-[1.2px] text-white">
                    OPEN NOW
                </span>
            </div>
            <div className="p-[26px]">
                <div className="mb-[18px] flex items-center gap-[9px]">
                    <svg width="12" height="16" viewBox="0 0 12 16" className="fill-primary">
                        <path d="M6 0C3.24 0 1 2.24 1 5c0 4.25 5 11 5 11s5-6.75 5-11c0-2.76-2.24-5-5-5zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" />
                    </svg>
                    <h3 className="font-serif text-[22px] text-foreground">{branch.name}</h3>
                </div>

                <DetailLabel>BUSINESS HOURS</DetailLabel>
                <p className="mb-3.5 text-sm leading-[1.65] text-muted-foreground">
                    {branch.hours.map((line) => (
                        <span key={line} className="block">{line}</span>
                    ))}
                </p>

                {/* Live queue chip — only when the public summary has loaded */}
                {waitingAhead !== null && (
                    <div
                        className={cn(
                            "mb-5 flex items-center gap-2 rounded-lg border px-[13px] py-[9px]",
                            busy ? "border-amber-500/20 bg-amber-500/5" : "border-green-500/20 bg-green-500/5",
                        )}
                    >
                        <div className={cn("h-[7px] w-[7px] shrink-0 rounded-full", busy ? "bg-amber-500" : "bg-green-500")} />
                        <span className="text-xs text-muted-foreground">Walk-in queue:</span>
                        <span className="text-xs font-bold text-foreground">
                            {waitingAhead === 0 ? "no wait" : `${waitingAhead} ahead`}
                        </span>
                        {waitingAhead > 0 && (
                            <span className="text-[11px] text-muted-foreground/60">
                                · ~{waitingAhead * WAIT_PER_CLIENT_MIN} min
                            </span>
                        )}
                    </div>
                )}

                <button
                    onClick={() => navigate("book")}
                    className="w-full cursor-pointer rounded-[4px] border border-primary/50 bg-transparent py-[13px] text-[11px] font-bold tracking-[2px] text-primary hover:brightness-110"
                >
                    BOOK AT THIS LOCATION
                </button>
            </div>
        </div>
    )
}

export function LocationCards() {
    const waiting = useQueueSummary()

    return (
        <section className="bg-card px-12 py-16 max-md:px-6">
            <div className="mx-auto grid max-w-[1100px] grid-cols-[repeat(auto-fit,minmax(300px,1fr))] items-start gap-5">
                {BRANCHES.map((branch) => (
                    <LocationCard
                        key={branch.id}
                        branch={branch}
                        waitingAhead={waiting === null ? null : (waiting[branch.id] ?? 0)}
                    />
                ))}
            </div>
        </section>
    )
}
