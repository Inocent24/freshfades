import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Badge } from "@/components/dashboard/primitives"
import { fetchAudit } from "@/lib/audit"
import {
    deriveNotifications,
    getLastSeen,
    markAllSeen,
    countUnread,
    CATEGORY_LABEL,
    CATEGORY_TONE,
    type Notification,
} from "@/lib/notifications"

export function NotificationBell({ branchId }: { branchId?: string }) {
    const scopeId = branchId ?? "owner"
    const [open, setOpen] = useState(false)
    // Server-backed audit trail — the API scopes managers to their branch.
    const [notifications, setNotifications] = useState<Notification[]>([])
    const [lastSeen, setLastSeen] = useState<string | null>(() => getLastSeen(scopeId))

    const refresh = () => {
        fetchAudit()
            .then((entries) => {
                setNotifications(deriveNotifications(entries))
                setLastSeen(getLastSeen(scopeId))
            })
            .catch(() => {
                // Bell quietly keeps its last contents if the fetch fails.
            })
    }

    useEffect(refresh, [scopeId])

    const unread = countUnread(notifications, lastSeen)

    const handleOpenChange = (next: boolean) => {
        if (next) refresh()
        setOpen(next)
    }

    const handleMarkAllRead = () => {
        markAllSeen(scopeId, notifications)
        setLastSeen(getLastSeen(scopeId))
    }

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger
                aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
                className="relative cursor-pointer border-none bg-transparent p-0"
            >
                <div className="flex h-10 w-10 items-center justify-center neu-btn rounded-xl">
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                        <path
                            d="M8 2a5 5 0 0 1 5 5v2l1 2H2l1-2V7a5 5 0 0 1 5-5zM6.5 13a1.5 1.5 0 0 0 3 0"
                            className="stroke-muted-foreground"
                            strokeWidth="1.4"
                            strokeLinecap="round"
                        />
                    </svg>
                </div>
                {unread > 0 && (
                    <div aria-hidden="true" className="absolute -right-[5px] -top-[5px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1">
                        <span className="text-[11px] font-bold text-primary-foreground">{unread > 9 ? "9+" : unread}</span>
                    </div>
                )}
            </PopoverTrigger>
            <PopoverContent align="end" sideOffset={8} className="ff-dash ff-solid w-[340px] rounded-2xl p-0">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <h2 className="text-sm font-bold text-foreground">Notifications</h2>
                    <button
                        onClick={handleMarkAllRead}
                        disabled={unread === 0}
                        className="cursor-pointer border-none bg-transparent text-[11px] font-semibold text-primary disabled:cursor-default disabled:opacity-40"
                    >
                        Mark all as read
                    </button>
                </div>
                <div className="max-h-[360px] overflow-y-auto">
                    {notifications.length === 0 && (
                        <p className="px-4 py-8 text-center text-[13px] text-muted-foreground">No notifications yet.</p>
                    )}
                    {notifications.map((n) => {
                        const isUnread = !lastSeen || n.timestamp > lastSeen
                        return (
                            <div
                                key={n.id}
                                className={cn("border-b border-muted px-4 py-3 last:border-b-0", isUnread && "bg-primary/5")}
                            >
                                <div className="mb-1 flex items-center justify-between gap-2">
                                    <Badge tone={CATEGORY_TONE[n.category]}>{CATEGORY_LABEL[n.category]}</Badge>
                                    <span className="shrink-0 text-[11px] text-muted-foreground">
                                        {new Date(n.timestamp).toLocaleString("en-GB", {
                                            day: "2-digit",
                                            month: "short",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </span>
                                </div>
                                <p className="truncate text-[13px] text-foreground" title={n.description}>
                                    {n.description}
                                </p>
                            </div>
                        )
                    })}
                </div>
            </PopoverContent>
        </Popover>
    )
}
