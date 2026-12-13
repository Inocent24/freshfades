import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { BRANCH_IDS } from "../../constants/directory"
import { createAuditEntry } from "../audit/audit.service"
import { getToday, setToday, type BranchDayStatus } from "./branch-days.service"

function assertBranchAccess(req: Request): string {
    const { branchId } = req.params as { branchId: string }
    if (!BRANCH_IDS.includes(branchId)) throw new ApiError(404, "Unknown branch")

    const user = req.user!
    if (user.role === "manager" && branchId !== user.branchId) {
        throw new ApiError(403, "Cannot access another branch")
    }
    return branchId
}

/** Staff — managers only their own branch; owners any branch. */
export async function getTodayStatus(req: Request, res: Response, next: NextFunction) {
    try {
        const branchId = assertBranchAccess(req)
        res.json({ day: await getToday(branchId) })
    } catch (error) {
        next(error)
    }
}

/** Staff — records whether the branch trades today. Audit-logged. */
export async function setTodayStatus(req: Request, res: Response, next: NextFunction) {
    try {
        const branchId = assertBranchAccess(req)
        const { status, shiftEnded } = req.body as { status: BranchDayStatus; shiftEnded?: boolean }
        const ended = status === "open" && shiftEnded === true
        const day = await setToday(branchId, status, ended, req.user!.username)

        const action = status === "closed" ? "shop_closed" : ended ? "shift_closed" : "shift_opened"
        const description =
            status === "closed" ? "Marked the shop closed today" : ended ? "Closed the shift" : "Opened the shift"
        void createAuditEntry({ branchId, actor: req.user!.username, action, description }).catch(() => {})

        res.json({ day })
    } catch (error) {
        next(error)
    }
}
