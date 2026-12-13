import type { NextFunction, Request, Response } from "express"
import { resolveStrictListBranch, resolveWriteBranch } from "../../lib/scope"
import { createAuditEntry, listAuditEntries } from "./audit.service"

/** Staff — record an action at the caller's branch (owners name one via body). */
export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as { branchId?: string; action: string; description: string }
        const entry = await createAuditEntry({
            branchId: resolveWriteBranch(req, body.branchId),
            actor: req.user!.username,
            action: body.action,
            description: body.description,
        })
        res.status(201).json({ entry })
    } catch (error) {
        next(error)
    }
}

/** Staff — managers their branch only; owners all (optional ?branchId=). */
export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        res.json({ entries: await listAuditEntries(resolveStrictListBranch(req, req.query.branchId)) })
    } catch (error) {
        next(error)
    }
}
