import { Badge, Card } from "@/components/dashboard/primitives"
import { RESTOCK_STATUS_LABEL, RESTOCK_STATUS_TONE, type RestockRequest } from "@/lib/restock"
import { formatDayMonth } from "@/lib/dates"

export function ManagerRestockRequests({ requests }: { requests: RestockRequest[] }) {
    return (
        <Card className="overflow-hidden">
            <div className="border-b border-border px-5 py-4">
                <h2 className="font-sans text-sm font-bold text-foreground">My restock requests</h2>
            </div>
            {requests.length === 0 ? (
                <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">No restock requests yet.</p>
            ) : (
                requests.map((request) => (
                    <div key={request.id} className="flex flex-col gap-1.5 border-b border-muted px-5 py-3.5 last:border-b-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[13px] font-semibold text-foreground">
                                {request.productName} · +{request.requestedQuantity}
                            </p>
                            <Badge tone={RESTOCK_STATUS_TONE[request.status]}>
                                {RESTOCK_STATUS_LABEL[request.status]}
                            </Badge>
                        </div>
                        <p className="text-[12px] text-muted-foreground">
                            Requested {formatDayMonth(request.createdAt)}
                            {request.reason && <> · "{request.reason}"</>}
                        </p>
                        {request.status === "rejected" && request.reviewNote && (
                            <p className="text-[12px] font-medium text-destructive">Rejected: {request.reviewNote}</p>
                        )}
                        {request.status === "approved" && request.reviewNote && (
                            <p className="text-[12px] text-ok">Note: {request.reviewNote}</p>
                        )}
                    </div>
                ))
            )}
        </Card>
    )
}
