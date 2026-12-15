import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { resolveStrictListBranch } from "../../lib/scope"
import { createShiftReport, listShiftReports } from "./shift-reports.service"

/** Managers only — send today's report for their own branch. Totals are computed by the server. */
export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const user = req.user!
        if (user.role !== "manager" || !user.branchId) {
            throw new ApiError(403, "Only managers can send shift reports")
        }
        const body = req.body as { issues?: string; inventoryRequests?: string; notes?: string }
        const report = await createShiftReport({
            branchId: user.branchId,
            submittedBy: user.username,
            issues: body.issues || null,
            inventoryRequests: body.inventoryRequests || null,
            notes: body.notes || null,
        })
        res.status(201).json({ report })
    } catch (error) {
        next(error)
    }
}

/** Managers see their own branch only; owners see all (optional ?branchId=). */
export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        res.json({ reports: await listShiftReports(resolveStrictListBranch(req, req.query.branchId)) })
    } catch (error) {
        next(error)
    }
}
