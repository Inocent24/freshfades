import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { BRANCH_IDS } from "../../constants/directory"
import { getBranchSettings, upsertBranchSettings } from "./settings.service"

/** Staff — managers only their own branch; owners any branch. */
export async function getSettings(req: Request, res: Response, next: NextFunction) {
    try {
        const { branchId } = req.params as { branchId: string }
        if (!BRANCH_IDS.includes(branchId)) throw new ApiError(404, "Unknown branch")

        const user = req.user!
        if (user.role === "manager" && branchId !== user.branchId) {
            throw new ApiError(403, "Cannot view settings for another branch")
        }

        res.json({ settings: await getBranchSettings(branchId) })
    } catch (error) {
        next(error)
    }
}

/** Owner only — set or clear (null) the daily revenue target. */
export async function updateSettings(req: Request, res: Response, next: NextFunction) {
    try {
        const { branchId } = req.params as { branchId: string }
        if (!BRANCH_IDS.includes(branchId)) throw new ApiError(404, "Unknown branch")

        const { dailyRevenueTarget } = req.body as { dailyRevenueTarget: number | null }
        const settings = await upsertBranchSettings(branchId, dailyRevenueTarget, req.user!.username)
        res.json({ settings })
    } catch (error) {
        next(error)
    }
}
