import type { Request } from "express"
import { ApiError } from "../middleware/errorHandler"
import { BRANCH_IDS } from "../constants/directory"

// Central branch-scope resolution shared by every module. Managers are always
// pinned to their own branch; owners name a branch explicitly. All owner-supplied
// branch ids are validated against BRANCH_IDS so typos can't create or query
// rows for branches that don't exist.

function assertKnownBranch(branchId: string): string {
    if (!BRANCH_IDS.includes(branchId)) throw new ApiError(400, "Unknown branch")
    return branchId
}

/** Branch for a write — managers their own, owners must name a valid one. */
export function resolveWriteBranch(req: Request, bodyBranchId?: string): string {
    const user = req.user!
    if (user.role === "manager") {
        if (!user.branchId) throw new ApiError(403, "Manager account has no branch assigned")
        return user.branchId
    }
    if (!bodyBranchId) throw new ApiError(400, "branchId is required for owner accounts")
    return assertKnownBranch(bodyBranchId)
}

/**
 * Branch filter for a list/report — managers always their own branch (a
 * manager without a branch gets 403, never an unscoped view), owners all
 * branches or a single valid one via query param.
 */
export function resolveListBranch(req: Request, queryBranchId?: unknown): string | undefined {
    const user = req.user!
    if (user.role === "manager") {
        if (!user.branchId) throw new ApiError(403, "Manager account has no branch assigned")
        return user.branchId
    }
    return typeof queryBranchId === "string" && queryBranchId !== "" ? assertKnownBranch(queryBranchId) : undefined
}

/** Like resolveListBranch, but a manager naming another branch gets 403 instead of being silently pinned. */
export function resolveStrictListBranch(req: Request, queryBranchId?: unknown): string | undefined {
    const user = req.user!
    if (user.role === "manager") {
        if (!user.branchId) throw new ApiError(403, "Manager account has no branch assigned")
        if (queryBranchId === undefined || queryBranchId === "" || queryBranchId === user.branchId) return user.branchId
        throw new ApiError(403, "Cannot access another branch")
    }
    if (user.role === "owner") {
        if (queryBranchId === undefined || queryBranchId === "") return undefined
        if (typeof queryBranchId !== "string") throw new ApiError(400, "Unknown branch")
        return assertKnownBranch(queryBranchId)
    }
    throw new ApiError(403, "Access denied")
}
