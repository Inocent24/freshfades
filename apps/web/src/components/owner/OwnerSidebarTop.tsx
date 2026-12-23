import { cn } from "@/lib/utils"
import { BRANCHES } from "@/constants/branches"

/** The owner's sidebar block under the logo: the branch switcher. */
export function OwnerSidebarTop({
    activeBranch,
    onSelectBranch,
}: {
    activeBranch: string
    onSelectBranch: (branchId: string) => void
}) {
    return (
        <div className="border-b border-border px-3.5 pb-3 pt-3.5">
            <p className="mb-2 text-xs font-medium text-muted-foreground">Active branch</p>
            {BRANCHES.map((branch) => {
                const active = branch.id === activeBranch
                return (
                    <button
                        key={branch.id}
                        onClick={() => onSelectBranch(branch.id)}
                        className={cn(
                            "mb-0.5 flex w-full cursor-pointer items-center gap-2 rounded-[7px] border-none px-2.5 py-2 text-left max-md:min-h-11",
                            active ? "bg-[rgb(248_247_255/0.1)]" : "bg-transparent hover:bg-[rgb(248_247_255/0.06)]",
                        )}
                    >
                        <div className={cn("h-[7px] w-[7px] shrink-0 rounded-full", active ? "bg-primary" : "bg-foreground/20")} />
                        <span className={cn("text-xs font-medium", active ? "text-foreground" : "text-muted-foreground")}>
                            {branch.name}
                        </span>
                    </button>
                )
            })}
        </div>
    )
}
