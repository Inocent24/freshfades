import { Badge, Card } from "@/components/dashboard/primitives"
import { EmptyState, TableRow } from "@/components/dashboard/table"
import { Button } from "@/components/ui/button"
import { BRANCHES } from "@/constants/branches"
import type { Barber } from "@/lib/staff"

export function BarbersTable({
    title,
    barbers,
    onEdit,
    onDelete,
}: {
    title: string
    barbers: Barber[]
    onEdit?: (barber: Barber) => void
    onDelete?: (barber: Barber) => void
}) {
    return (
        <Card className="mb-[18px] overflow-hidden">
            <div className="border-b border-border px-5 py-3.5">
                <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
            </div>
            {barbers.length === 0 ? (
                <EmptyState message="No barbers yet." />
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
                                            {barber.active ? "Active" : "Inactive"}
                                        </Badge>
                                    </div>
                                    <p className="mt-0.5 truncate text-[12px] text-muted-foreground">{branchName}</p>
                                </div>
                                <div className="flex shrink-0 gap-1.5">
                                    <Button className="max-md:min-h-11" variant="outline" size="sm" onClick={() => onEdit?.(barber)}>
                                        Edit
                                    </Button>
                                    <Button className="max-md:min-h-11" variant="ghost" size="sm" onClick={() => onDelete?.(barber)}>
                                        Delete
                                    </Button>
                                </div>
                            </div>
                        </TableRow>
                    )
                })
            )}
        </Card>
    )
}
