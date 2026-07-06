import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { clockStatuses, recordClock, type ClockAction } from "./staff.service"

/** Managers always work at their own branch; owners must name a branch. */
function resolveBranchId(req: Request, bodyBranchId?: string): string {
    const user = req.user!
    if (user.role === "manager") {
        if (!user.branchId) throw new ApiError(400, "Manager account has no branch")
        return user.branchId
    }
    if (!bodyBranchId) throw new ApiError(400, "branchId is required for owner accounts")
    return bodyBranchId
}

/** Statuses are inherently per-branch — owners must pass ?branchId=. */
export async function clock(req: Request, res: Response, next: NextFunction) {
    try {
        const branchId = resolveBranchId(
            req,
            typeof req.query.branchId === "string" ? req.query.branchId : undefined,
        )
        res.json({ statuses: await clockStatuses(branchId) })
    } catch (error) {
        next(error)
    }
}

export async function recordClockEvent(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as { barberId: string; action: ClockAction; branchId?: string }
        const branchId = resolveBranchId(req, body.branchId)
        const status = await recordClock(branchId, body.barberId, body.action)
        res.status(201).json({ status })
    } catch (error) {
        next(error)
    }
}
