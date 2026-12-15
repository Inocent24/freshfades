import type { NextFunction, Request, Response } from "express"
import { resolveStrictListBranch } from "../../lib/scope"
import { listAuditEntries } from "./audit.service"

/** Staff — managers their branch only; owners all (optional ?branchId=). */
export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        res.json({ entries: await listAuditEntries(resolveStrictListBranch(req, req.query.branchId)) })
    } catch (error) {
        next(error)
    }
}
