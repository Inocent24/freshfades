import { Badge, Card } from "@/components/dashboard/primitives"
import { EmptyState, TableRow } from "@/components/dashboard/table"
import { Button } from "@/components/ui/button"
import { BRANCHES } from "@/constants/branches"
import type { Barber } from "@/lib/staff"

export function BarbersTable({
    title,
    barbers,
    readOnly = false,
    emptyMessage = "No barbers yet.",
    onEdit,
    onDelete,
}: {
    title: string
    barbers: Barber[]
    readOnly?: boolean
    emptyMessage?: string
    onEdit?: (barber: Barber) => void
    onDelete?: (barber: Barber) => void
}) {
    return (
        <Card className="mb-[18px] overflow-hidden">
            <div className="border-b border-border px-5 py-3.5">
                <h3 className="text-[11px] font-bold tracking-[1.5px] text-muted-foreground">{title.toUpperCase()}</h3>
            </div>
            {barbers.length === 0 ? (
                <EmptyState message={emptyMessage} />
            ) : (
                barbers.map((barber, index) => {
                    const branchName = BRANCHES.find((b) => b.id === barber.branchId)?.name ?? barber.branchId
                    return (
                        <TableRow key={barber.id} index={index} className={barber.active ? "" : "opacity-60"}>
                            <div className="flex items-center justify-between gap-4">
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className="truncate text-[13px] font-semibold text-foreground">{barber.name}</span>
                                        <Badge tone={barber.active ? "green" : "neutral"}>
                                            {barber.active ? "ACTIVE" : "INACTIVE"}
                                        </Badge>
                                    </div>
                                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground/70">{branchName}</p>
                                </div>
                                {!readOnly && (
                                    <div className="flex shrink-0 gap-1.5">
                                        <Button variant="outline" size="sm" onClick={() => onEdit?.(barber)}>
                                            Edit
                                        </Button>
                                        <Button variant="ghost" size="sm" onClick={() => onDelete?.(barber)}>
                                            Delete
                                        </Button>
                                    </div>
                                )}
                            </div>
                        </TableRow>
                    )
                })
            )}
        </Card>
    )
}
