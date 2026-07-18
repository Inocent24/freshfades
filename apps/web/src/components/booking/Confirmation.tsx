import { useState } from "react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"

// Placeholder loyalty balance until accounts are wired.
const POINTS_EARNED = 10
const POINTS_TOTAL = 40

const TIP_OPTIONS = [
    { value: 0, label: "No tip" },
    { value: 1000, label: "MK1,000" },
    { value: 2000, label: "MK2,000" },
    { value: 3000, label: "MK3,000" },
]

function DetailRow({ label, value, gold = false, last = false }: { label: string; value: string; gold?: boolean; last?: boolean }) {
    return (
        <div className={cn("flex justify-between", !last && "border-b border-white/[0.06] pb-3")}>
            <span className="text-[13px] text-muted-foreground/60">{label}</span>
            <span className={gold ? "text-[13px] font-semibold text-primary" : "text-[13px] font-medium text-foreground"}>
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
                <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-full border-2 border-green-500 bg-green-500/10">
                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                        <path d="M6 14L11 19L22 9" className="stroke-green-500" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </div>
                <h2 className="mb-1.5 font-serif text-[34px] text-foreground">You're Booked!</h2>
                <p className="mb-7 font-serif text-[17px] italic text-primary">
                    {firstName ? `See you soon, ${firstName}!` : "See you at the lounge!"}
                </p>

                <div className="mb-5 flex items-center gap-3.5 rounded-xl border border-primary/30 bg-gradient-to-br from-primary/[0.12] to-primary/5 px-5 py-4">
                    <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full bg-primary">
                        <span className="text-base font-bold text-primary-foreground">✦</span>
                    </div>
                    <div className="flex-1 text-left">
                        <p className="mb-0.5 text-xs font-bold tracking-[0.5px] text-primary">LOYALTY POINTS EARNED</p>
                        <p className="text-[22px] font-bold tabular-nums text-foreground">+{POINTS_EARNED} pts</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground/60">
                            {POINTS_TOTAL} pts total · 10 visits = free cut
                        </p>
                    </div>
                </div>

                <div className="mb-7 rounded-xl border border-white/[0.08] bg-white/[0.03] p-[22px] text-left">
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

                <div className="mb-7 rounded-xl border border-white/[0.08] bg-white/[0.03] px-[22px] py-5">
                    <p className="mb-3.5 text-left text-[10px] font-semibold tracking-[2px] text-muted-foreground">
                        ADD A TIP FOR YOUR BARBER
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {TIP_OPTIONS.map((option) => (
                            <button
                                key={option.value}
                                onClick={() => setTip(option.value)}
                                className={cn(
                                    "cursor-pointer rounded-md px-[18px] py-[9px] font-sans text-[13px] font-semibold",
                                    tip === option.value
                                        ? "border-none bg-primary text-primary-foreground"
                                        : "border border-white/[0.12] bg-white/[0.04] text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {option.label}
                            </button>
                        ))}
                    </div>
                </div>

                <p className="mx-auto mb-9 max-w-[360px] text-sm leading-[1.7] text-muted-foreground/60">
                    See you at the lounge — come fresh, leave fresher.
                </p>
                <button
                    onClick={() => navigate("home")}
                    className="cursor-pointer rounded-[4px] bg-primary px-11 py-3.5 text-xs font-bold tracking-[2px] text-primary-foreground hover:brightness-110 active:brightness-90"
                >
                    BACK TO HOME
                </button>
            </div>
        </section>
    )
}
