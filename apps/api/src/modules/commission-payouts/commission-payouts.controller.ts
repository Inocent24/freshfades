import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { resolveWriteBranch } from "../../lib/scope"
import { findPayout, markPaid, voidPayout } from "./commission-payouts.service"

/** Staff — marks one barber's finished pay week as paid. Amounts are always computed server-side. */
export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const { barberId, weekStart, branchId, expectedAmount } = req.body as {
            barberId: string
            weekStart: string
            branchId?: string
            expectedAmount: number
        }
        const branch = resolveWriteBranch(req, branchId)
        const payout = await markPaid({ barberId, branchId: branch, weekStart, actor: req.user!.username, expectedAmount })
        res.status(201).json(payout)
    } catch (error) {
        next(error)
    }
}

/** Staff — undoes a payout (kept in history, marked void). Managers only for their own branch. */
export async function voidOne(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid payout id")
        const existing = await findPayout(id)
        if (!existing) throw new ApiError(404, "Payout not found")
        const user = req.user!
        if (user.role === "manager" && existing.branchId !== user.branchId) {
            throw new ApiError(403, "Cannot access another branch")
        }
        res.json(await voidPayout(id, user.username))
    } catch (error) {
        next(error)
    }
}
