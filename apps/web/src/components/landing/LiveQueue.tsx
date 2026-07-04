import { cn } from "@/lib/utils"
import { BRANCHES } from "@/constants/branches"

export function LiveQueue() {
    return (
        <div className="border-t border-white/5 bg-neutral-950 px-12 py-[18px] max-md:px-6">
            <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-4">
                <p className="mr-2 shrink-0 text-[9px] font-bold tracking-[3px] text-muted-foreground/40">LIVE QUEUE</p>
                {BRANCHES.map((branch) => (
                    <div
                        key={branch.id}
                        className="flex items-center gap-2.5 rounded-[20px] border border-white/[0.07] bg-white/[0.03] px-4 py-2"
                    >
                        <div
                            className={cn(
                                "h-[7px] w-[7px] shrink-0 rounded-full",
                                branch.queue.status === "busy" ? "bg-amber-500" : "bg-green-500",
                            )}
                        />
                        <span className="text-xs font-medium text-foreground">{branch.name}</span>
                        <span className="text-xs text-muted-foreground">·</span>
                        <span className="text-xs font-semibold text-primary">{branch.queue.ahead} ahead</span>
                        <span className="text-[11px] text-muted-foreground/60">~{branch.queue.waitMinutes} min wait</span>
                    </div>
                ))}
                <span className="ml-auto text-[10px] text-muted-foreground/30">Updates every 5 min</span>
            </div>
        </div>
    )
}
