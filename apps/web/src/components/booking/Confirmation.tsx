import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"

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
    return (
        <section className="min-h-[400px] bg-card px-12 py-20 text-center max-md:px-6">
            <div className="mx-auto max-w-[480px]">
                <div className="mx-auto mb-7 flex h-16 w-16 items-center justify-center rounded-[20px] border-2 border-ff-ink bg-ff-teal-light">
                    <svg aria-hidden="true" width="28" height="28" viewBox="0 0 28 28" fill="none">
                        <path d="M6 14L11 19L22 9" className="stroke-ff-ink" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                </div>
                <h2 className="mb-1.5 font-condensed text-[clamp(36px,6vw,64px)] uppercase leading-[0.92] text-foreground">You're Booked!</h2>
                <p className="mb-7 font-sans text-[17px] font-semibold text-foreground">
                    {firstName ? `See you soon, ${firstName}!` : "See you at the lounge!"}
                </p>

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
