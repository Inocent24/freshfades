import type { Request } from "express"
import { resolveStrictListBranch } from "../../lib/scope"
import { resolveCommissionPeriod, type ResolvedPeriod } from "../../lib/commission-period"
import { branchName } from "../../constants/directory"
import { createAuditEntryDeduped } from "../audit/audit.service"
import { formatDay } from "../../lib/dates"

/** Shared by the report and the CSV so both enforce the same scope and period rules. Branch is checked first. */
export function resolveCommissionRequest(req: Request): { branchId?: string; period: ResolvedPeriod } {
    const branchId = resolveStrictListBranch(req, req.query.branchId)
    const period = resolveCommissionPeriod(req.query)
    return { branchId, period }
}

/** Server-written audit entry (deduped for 5 minutes); a failed write fails the request. */
export async function logCommissionAccess(
    req: Request,
    action: "commission_viewed" | "commission_exported",
    branchId: string | undefined,
    period: ResolvedPeriod,
): Promise<void> {
    const where = branchId ? branchName(branchId) : "All branches"
    const verb = action === "commission_viewed" ? "Viewed barber commission" : "Exported barber commission CSV"
    await createAuditEntryDeduped({
        branchId: branchId ?? "all",
        actor: req.user!.username,
        action,
        description: `${verb}: ${where}, ${formatDay(period.from)} to ${formatDay(period.to)}`,
    })
}
