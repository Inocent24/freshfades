import { cn } from "@/lib/utils"

/** The manager's sidebar block under the logo: their branch and the shift controls. */
export function ManagerSidebarTop({
    branchName,
    shiftOpen,
    shopClosed,
    shiftNotStarted = false,
    shiftLoaded,
    onToggleShift,
    onMarkShopClosed,
}: {
    branchName: string
    shiftOpen: boolean
    shopClosed: boolean
    /** Nothing recorded for today yet (not the same as a closed shop). */
    shiftNotStarted?: boolean
    shiftLoaded: boolean
    onToggleShift: () => void
    onMarkShopClosed: () => void
}) {
    return (
        <>
            <div className="border-b border-border px-3.5 pb-3 pt-3.5">
                <p className="mb-2 text-xs font-medium text-muted-foreground">Your branch</p>
                <div className="flex items-center gap-2 rounded-[7px] bg-[rgb(248_247_255/0.1)] px-2.5 py-2">
                    <div className="h-[7px] w-[7px] shrink-0 rounded-full bg-primary" />
                    <span className="text-xs font-semibold text-foreground">{branchName}</span>
                </div>
            </div>

            <div className="border-b border-border px-3.5 py-3">
                <div className="mb-2 flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">Shift</p>
                    <span
                        className={cn(
                            "rounded-[3px] px-2 py-[3px] text-[12px] font-bold",
                            shiftOpen ? "bg-ok-soft text-ok" : "bg-muted text-muted-foreground",
                        )}
                    >
                        {shopClosed ? "Shop closed" : shiftOpen ? "Open" : shiftNotStarted ? "Not open" : "Ended"}
                    </span>
                </div>
                <button
                    onClick={onToggleShift}
                    disabled={!shiftLoaded}
                    className={cn(
                        "w-full cursor-pointer rounded-[5px] border-none p-2 text-[12px] font-bold disabled:opacity-60 max-md:min-h-11",
                        shiftOpen ? "bg-danger-soft text-destructive" : "bg-ok-soft text-ok",
                    )}
                >
                    {shiftOpen ? "Close shift" : "Open shift"}
                </button>
                {!shopClosed && (
                    <button
                        onClick={onMarkShopClosed}
                        disabled={!shiftLoaded}
                        className="mt-1.5 w-full cursor-pointer rounded-[5px] border-none bg-transparent p-1.5 text-[12px] font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground disabled:opacity-60 max-md:min-h-11"
                    >
                        Shop closed today
                    </button>
                )}
                <p className="mt-1.5 text-[12px] text-muted-foreground">
                    {shopClosed
                        ? "Not trading today — excluded from the forecast"
                        : shiftOpen
                          ? "Shift in progress"
                          : shiftNotStarted
                            ? "Open the shift when the shop starts trading"
                            : "Shift ended for today"}
                </p>
            </div>
        </>
    )
}
