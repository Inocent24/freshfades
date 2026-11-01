import { useState } from "react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"

// Placeholder loyalty balance until accounts are wired.
const POINTS_EARNED = 10
const POINTS_TOTAL = 40

const TIP_OPTIONS = [
    { value: 0, label: "No tip" },
    { value: 1000, label: "MK1000" },
    { value: 2000, label: "MK2000" },
    { value: 3000, label: "MK3000" },
]

function DetailRow({ label, value, gold = false, last = false }: { label: string; value: string; gold?: boolean; last?: boolean }) {
    return (
        <div className={cn("flex justify-between", !last && "border-b border-ff-ink/15 pb-3")}>
            <span className="text-[13px] text-muted-foreground">{label}</span>
            <span className={gold ? "text-[13px] font-semibold text-ff-ink" : "text-[13px] font-medium text-foreground"}>
                {value}
            </span>
        </div>
    )
}

export function Confirmation({
    firstName,
    summary,
}: {
    firstName: string
    summary: { branch: string; services: { name: string; price: string }[]; barber: string; time: string; total: string }
}) {
    const [tip, setTip] = useState(0)

    return (
        <section className="min-h-[400px] bg-card px-12 py-20 text-center max-md:px-6">
            <div className="mx-auto max-w-[480px]">
                <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-[20px] border-2 border-ff-ink bg-ff-lime">
                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                        <path d="M6 14L11 19L22 9" className="stroke-ff-ink" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </div>
                <h2 className="mb-1.5 font-condensed text-[clamp(36px,6vw,64px)] uppercase leading-[0.92] text-foreground">You're Booked!</h2>
                <p className="mb-7 font-sans text-[17px] font-semibold text-foreground">
                    {firstName ? `See you soon, ${firstName}!` : "See you at the lounge!"}
                </p>

                <div className="mb-5 flex items-center gap-3.5 rounded-[20px] border-2 border-ff-ink bg-ff-electric-violet px-5 py-4">
                    <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] bg-ff-ink">
                        <span className="text-base font-bold text-ff-beige">✦</span>
                    </div>
                    <div className="flex-1 text-left">
                        <p className="mb-0.5 text-xs font-bold tracking-[0.5px] text-ff-porcelain">LOYALTY POINTS EARNED</p>
                        <p className="font-condensed text-[28px] tabular-nums text-ff-porcelain">+{POINTS_EARNED} pts</p>
                        <p className="mt-0.5 text-[11px] text-ff-porcelain">
                            {POINTS_TOTAL} pts total · 10 visits = free cut
                        </p>
                    </div>
                </div>

                <div className="mb-7 rounded-[20px] border-2 border-ff-ink bg-card p-[22px] text-left">
                    <div className="flex flex-col gap-3">
                        {summary.services.map((service) => (
                            <DetailRow key={service.name} label={service.name} value={service.price} />
                        ))}
                        <DetailRow label="Branch" value={summary.branch} />
                        <DetailRow label="Barber" value={summary.barber} />
                        <DetailRow label="Time" value={summary.time} />
                        <DetailRow label="Total" value={summary.total} gold last />
                    </div>
                </div>

                <div className="mb-7 rounded-[20px] border-2 border-ff-ink bg-card px-[22px] py-5">
                    <p className="mb-3.5 text-left text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                        ADD A TIP FOR YOUR BARBER
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {TIP_OPTIONS.map((option) => (
                            <button
                                key={option.value}
                                onClick={() => setTip(option.value)}
                                className={cn(
                                    "min-h-[44px] cursor-pointer rounded-[14px] px-[18px] py-[9px] font-condensed text-base uppercase tracking-[0.06em]",
                                    tip === option.value
                                        ? "border-2 border-ff-ink bg-ff-ink text-ff-beige"
                                        : "border-2 border-ff-ink/20 bg-card text-foreground hover:border-ff-ink",
                                )}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>

                <p className="mx-auto mb-9 max-w-[360px] text-sm leading-[1.7] text-muted-foreground">
                    See you at the lounge — come fresh, leave fresher.
                </p>
                <button
                    onClick={() => navigate("home")}
                    className="min-h-[44px] cursor-pointer rounded-[14px] bg-ff-cobalt px-11 py-3.5 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-transform duration-150 hover:-translate-y-0.5"
                >
                    BACK TO HOME
                </button>
            </div>
        </section>
    )
}
