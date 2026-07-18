import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { BRANCH_IDS } from "../../constants/directory"
import { resolveWriteBranch } from "../../lib/scope"
import {
    clockStatuses,
    listBarbersByBranch,
    recordClock,
    updateBarberCommission,
    type ClockAction,
} from "./staff.service"

/** Statuses are inherently per-branch — owners must pass ?branchId=. */
export async function clock(req: Request, res: Response, next: NextFunction) {
    try {
        const branchId = resolveWriteBranch(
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
        const branchId = resolveWriteBranch(req, body.branchId)
        const status = await recordClock(branchId, body.barberId, body.action)
        res.status(201).json({ status })
    } catch (error) {
        next(error)
    }
}

/** Staff — managers see only their own branch's barbers; owners any branch. */
export async function getBarbers(req: Request, res: Response, next: NextFunction) {
    try {
        const { branchId } = req.params as { branchId: string }
        if (!BRANCH_IDS.includes(branchId)) throw new ApiError(404, "Unknown branch")

        const user = req.user!
        if (user.role === "manager" && branchId !== user.branchId) {
            throw new ApiError(403, "Cannot view staff for another branch")
        }

        res.json({ barbers: await listBarbersByBranch(branchId) })
    } catch (error) {
        next(error)
    }
}

/** Owner only — update a barber's commission rate. */
export async function setCommission(req: Request, res: Response, next: NextFunction) {
    try {
        const { id } = req.params as { id: string }
        const { commissionRate } = req.body as { commissionRate: number }
        const barber = await updateBarberCommission(id, commissionRate)
        if (!barber) throw new ApiError(404, "Barber not found")
        res.json({ barber })
    } catch (error) {
        next(error)
    }
}
