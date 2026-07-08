import { useState } from "react"
import { Badge, Card } from "@/components/dashboard/primitives"
import { BRANCHES } from "@/constants/branches"
import { RESTOCK_STATUS_LABEL, RESTOCK_STATUS_TONE, type RestockRequest, type RestockStatus } from "@/lib/restock"

export function OwnerRestockRequests({
    requests,
    onReview,
}: {
    requests: RestockRequest[]
    onReview: (request: RestockRequest, status: "approved" | "rejected", reviewNote?: string) => void
}) {
    const [branchFilter, setBranchFilter] = useState<"all" | string>("all")
    const [statusFilter, setStatusFilter] = useState<"all" | RestockStatus>("pending")
    const [rejectingId, setRejectingId] = useState<number | null>(null)
    const [rejectNote, setRejectNote] = useState("")

    const filtered = requests.filter(
        (r) =>
            (branchFilter === "all" || r.branchId === branchFilter) &&
            (statusFilter === "all" || r.status === statusFilter),
    )

    const branchName = (branchId: string) => BRANCHES.find((b) => b.id === branchId)?.name ?? branchId

    const startReject = (id: number) => {
        setRejectingId(id)
        setRejectNote("")
    }

    const confirmReject = (request: RestockRequest) => {
        onReview(request, "rejected", rejectNote.trim() || undefined)
        setRejectingId(null)
    }

    return (
        <Card className="mb-5 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
                <h3 className="font-sans text-sm font-bold text-foreground">Restock Requests</h3>
                <div className="flex items-center gap-2.5">
                    <select
                        value={branchFilter}
                        onChange={(e) => setBranchFilter(e.target.value)}
                        className="cursor-pointer rounded-md border border-border bg-card px-3 py-[7px] text-[13px] text-foreground outline-none focus:border-primary"
                    >
                        <option value="all">All Branches</option>
                        {BRANCHES.map((b) => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                        ))}
                    </select>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value as "all" | RestockStatus)}
                        className="cursor-pointer rounded-md border border-border bg-card px-3 py-[7px] text-[13px] text-foreground outline-none focus:border-primary"
                    >
                        <option value="all">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                    </select>
                </div>
            </div>
            {filtered.length === 0 ? (
                <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">No restock requests.</p>
            ) : (
                filtered.map((request) => (
                    <div key={request.id} className="flex flex-col gap-2 border-b border-muted px-5 py-3.5 last:border-b-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <p className="text-[13px] font-semibold text-foreground">
                                    {request.productName} · {branchName(request.branchId)}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                    {request.currentStock} in stock → requesting +{request.requestedQuantity} ·
                                    by {request.requestedBy} ·{" "}
                                    {new Date(request.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}
                                </p>
                                {request.reason && (
                                    <p className="mt-0.5 text-[11px] italic text-muted-foreground">"{request.reason}"</p>
                                )}
                            </div>
                            <Badge tone={RESTOCK_STATUS_TONE[request.status]}>
                                {RESTOCK_STATUS_LABEL[request.status].toUpperCase()}
                            </Badge>
                        </div>
                        {request.status === "pending" && (
                            rejectingId === request.id ? (
                                <div className="flex items-center gap-2">
                                    <input
                                        value={rejectNote}
                                        onChange={(e) => setRejectNote(e.target.value)}
                                        placeholder="Reason for rejecting (optional)"
                                        className="flex-1 rounded-md border border-border bg-card px-2.5 py-1.5 text-[13px] text-foreground outline-none focus:border-primary"
                                    />
                                    <button
                                        onClick={() => confirmReject(request)}
                                        className="cursor-pointer whitespace-nowrap rounded-[5px] border-none bg-red-500 px-3 py-1.5 text-[11px] font-bold text-white"
                                    >
                                        CONFIRM REJECT
                                    </button>
                                    <button
                                        onClick={() => setRejectingId(null)}
                                        className="cursor-pointer whitespace-nowrap rounded-[5px] border border-border bg-transparent px-3 py-1.5 text-[11px] text-muted-foreground"
                                    >
                                        CANCEL
                                    </button>
                                </div>
                            ) : (
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => onReview(request, "approved")}
                                        className="cursor-pointer rounded-[5px] border-none bg-primary px-3.5 py-[7px] text-[10px] font-bold tracking-[1px] text-primary-foreground hover:brightness-110"
                                    >
                                        APPROVE
                                    </button>
                                    <button
                                        onClick={() => startReject(request.id)}
                                        className="cursor-pointer rounded-[5px] border border-border bg-transparent px-3.5 py-[7px] text-[10px] font-bold tracking-[1px] text-muted-foreground hover:text-red-500"
                                    >
                                        REJECT
                                    </button>
                                </div>
                            )
                        )}
                    </div>
                ))
            )}
        </Card>
    )
}
