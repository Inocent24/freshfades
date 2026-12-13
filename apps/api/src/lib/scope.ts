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

/**
 * Branch for a write — managers their own (naming a different branch is a 403,
 * never silently pinned), owners must name a valid one.
 */
export function resolveWriteBranch(req: Request, bodyBranchId?: string): string {
    const user = req.user!
    if (user.role === "manager") {
        if (!user.branchId) throw new ApiError(403, "Manager account has no branch assigned")
        if (bodyBranchId && bodyBranchId !== user.branchId) throw new ApiError(403, "Cannot access another branch")
        return user.branchId
    }
    if (!bodyBranchId) throw new ApiError(400, "branchId is required for owner accounts")
    return assertKnownBranch(bodyBranchId)
}

/**
 * Branch filter for a list/report. A manager is always scoped to their own
 * branch (without one: 403, never an unscoped view) and naming another branch is
 * a 403 rather than being silently pinned; owners get all branches, or one valid
 * branch via query param.
 */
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
