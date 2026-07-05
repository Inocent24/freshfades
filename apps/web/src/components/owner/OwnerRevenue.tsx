import { cn } from "@/lib/utils"
import { Card } from "@/components/dashboard/primitives"
import { BRANCH_REVENUE, REVENUE_SUMMARY } from "@/components/owner/owner-data"

export function OwnerRevenue({ monthLabel }: { monthLabel: string }) {
    return (
        <div>
            {/* Branch revenue comparison */}
            <Card className="mb-[18px] p-6">
                <h3 className="mb-1 font-sans text-sm font-bold text-foreground">All-Branch Revenue — {monthLabel}</h3>
                <p className="mb-6 text-[11px] text-muted-foreground">Comparison across all 3 locations</p>
                <div className="flex flex-col gap-[18px]">
                    {BRANCH_REVENUE.map((branch) => (
                        <div key={branch.name}>
                            <div className="mb-[7px] flex justify-between">
                                <span className="text-[13px] font-semibold text-foreground">{branch.name}</span>
                                <span className="text-[13px] font-bold tabular-nums text-foreground">{branch.revenue}</span>
                            </div>
                            <div className="h-2.5 overflow-hidden rounded-[5px] bg-muted">
                                <div className={cn("h-full rounded-[5px]", branch.barClass)} style={{ width: `${branch.pct}%` }} />
                            </div>
                            <p className="mt-[5px] text-[11px] text-muted-foreground">
                                {branch.clients} clients · avg {branch.avg}/visit
                            </p>
                        </div>
                    ))}
                </div>
            </Card>

            {/* Monthly summary cards */}
            <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5">
                {REVENUE_SUMMARY.map((item) => (
                    <Card key={item.label} className="p-5">
                        <p className="mb-2.5 text-[11px] font-semibold tracking-[0.5px] text-muted-foreground">{item.label}</p>
                        <p className="font-serif text-[26px] font-bold tabular-nums text-foreground">{item.value}</p>
                        <p className={cn("mt-1.5 text-[11px] font-semibold", item.noteClass)}>{item.note}</p>
                    </Card>
                ))}
            </div>
        </div>
    )
}
