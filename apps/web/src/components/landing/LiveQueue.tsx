import { cn } from "@/lib/utils"
import { BRANCHES } from "@/constants/branches"
import { useQueueSummary, WAIT_PER_CLIENT_MIN } from "@/lib/queue"

/** Live per-branch walk-in queue from GET /api/queue/summary; hidden until real data arrives. */
export function LiveQueue() {
    const waiting = useQueueSummary()

    if (waiting === null) return null

    return (
        <div className="bg-ff-paper px-12 py-[18px] max-md:px-6">
            <div className="mx-auto flex max-w-[1304px] flex-wrap items-center justify-center gap-4 text-center">
                <p className="mr-2 shrink-0 text-sm font-semibold text-ff-ink">Live queue</p>
                {BRANCHES.map((branch) => {
                    const ahead = waiting[branch.id] ?? 0
                    return (
                        <div
                            key={branch.id}
                            className="flex items-center gap-2.5 rounded-[20px] bg-ff-beige px-4 py-2"
                        >
                            <div
                                className={cn(
                                    "h-[7px] w-[7px] shrink-0 rounded-full",
                                    ahead >= 4 ? "bg-ff-orange" : "bg-ff-teal",
                                )}
                            />
                            <span className="text-sm font-medium text-ff-ink">{branch.name}</span>
                            <span className="text-sm text-ff-ink">·</span>
                            <span className="text-sm font-semibold text-ff-ink">
                                {ahead === 0 ? "no wait" : `${ahead} ahead`}
                            </span>
                            {ahead > 0 && (
                                <span className="text-[13px] text-ff-ink">
                                    ~{ahead * WAIT_PER_CLIENT_MIN} min wait
                                </span>
                            )}
                        </div>
                    )
                })}
                <span className="text-[13px] text-ff-ink">Updates every minute</span>
            </div>
        </div>
    )
}
