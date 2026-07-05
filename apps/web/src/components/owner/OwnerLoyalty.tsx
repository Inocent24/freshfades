import { cn } from "@/lib/utils"
import { Badge, Card } from "@/components/dashboard/primitives"
import { LOYALTY_MEMBERS, LOYALTY_SUMMARY } from "@/components/owner/owner-data"

const MEMBERS_GRID = "grid grid-cols-[28px_1.5fr_1fr_1fr_1fr_1fr] items-center gap-2"

export function OwnerLoyalty() {
    return (
        <div>
            {/* Summary cards */}
            <div className="mb-[22px] grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
                {LOYALTY_SUMMARY.map((item) => (
                    <Card key={item.label} className="p-5">
                        <p className="mb-2.5 text-[10px] font-semibold tracking-[0.5px] text-muted-foreground">{item.label}</p>
                        <p className={cn("font-serif text-[28px] font-bold tabular-nums", item.gold ? "text-primary" : "text-foreground")}>
                            {item.value}
                        </p>
                        <p className={cn("mt-1.5 text-[11px]", item.noteClass)}>{item.note}</p>
                    </Card>
                ))}
            </div>

            {/* How points work (dark banner) */}
            <div className="dark mb-[22px] flex flex-wrap items-center gap-8 rounded-xl bg-background p-6">
                <div>
                    <p className="mb-2 text-[10px] font-bold tracking-[2px] text-primary">HOW POINTS WORK</p>
                    <p className="text-[13px] leading-[1.7] text-muted-foreground">
                        Every visit = <span className="font-semibold text-foreground">10 points</span> · Every MK1,000 tip ={" "}
                        <span className="font-semibold text-foreground">1 point</span>
                        <br />
                        10 visits = <span className="font-semibold text-primary">1 free haircut</span> redeemed at any branch
                    </p>
                </div>
                <div className="ml-auto flex gap-2 max-md:ml-0">
                    <button className="cursor-pointer rounded-md border-none bg-primary px-5 py-2.5 text-[11px] font-bold tracking-[1px] text-primary-foreground">
                        EXPORT MEMBERS
                    </button>
                    <button className="cursor-pointer rounded-md border border-white/[0.12] bg-white/[0.07] px-5 py-2.5 text-[11px] font-semibold tracking-[1px] text-foreground">
                        SEND REMINDER SMS
                    </button>
                </div>
            </div>

            {/* Top loyalty members */}
            <Card className="overflow-hidden">
                <div className="flex items-center justify-between border-b border-border px-[22px] py-[18px]">
                    <h3 className="font-sans text-sm font-bold text-foreground">Top Loyalty Members</h3>
                    <span className="text-[11px] text-muted-foreground">All branches</span>
                </div>
                <div className={`${MEMBERS_GRID} border-b border-border bg-muted px-[22px] py-2.5`}>
                    {["#", "CLIENT", "BRANCH", "VISITS", "POINTS", "STATUS"].map((header) => (
                        <span key={header} className="text-[10px] font-bold tracking-[0.5px] text-muted-foreground">
                            {header}
                        </span>
                    ))}
                </div>
                {LOYALTY_MEMBERS.map((member) => (
                    <div key={member.rank} className={`${MEMBERS_GRID} border-b border-muted px-[22px] py-[13px] last:border-b-0`}>
                        <span className="text-xs font-bold text-muted-foreground">{member.rank}</span>
                        <div className="flex items-center gap-[9px]">
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted">
                                <span className="text-[11px] font-bold text-primary">{member.initial}</span>
                            </div>
                            <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-foreground">{member.name}</p>
                                <p className="truncate text-[10px] text-muted-foreground">{member.phone}</p>
                            </div>
                        </div>
                        <span className="truncate text-xs text-muted-foreground">{member.branch}</span>
                        <span className="text-[13px] font-bold tabular-nums text-foreground">{member.visits}</span>
                        <span className="text-[13px] font-bold tabular-nums text-primary">{member.points} pts</span>
                        <span>
                            <Badge tone={member.statusTone}>{member.status}</Badge>
                        </span>
                    </div>
                ))}
            </Card>
        </div>
    )
}
