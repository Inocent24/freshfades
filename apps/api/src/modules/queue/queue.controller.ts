import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { addToQueue, findEntryById, listQueue, resolveEntry } from "./queue.service"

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

/** Managers see their branch only; owners see all waiting entries (optional ?branchId=). */
export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const user = req.user!
        const branchId =
            user.role === "manager"
                ? (user.branchId ?? undefined)
                : typeof req.query.branchId === "string"
                  ? req.query.branchId
                  : undefined
        res.json({ entries: await listQueue(branchId) })
    } catch (error) {
        next(error)
    }
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as { customer?: string; service: string; barber: string; branchId?: string }
        const entry = await addToQueue({
            branchId: resolveBranchId(req, body.branchId),
            customer: body.customer,
            service: body.service,
            barber: body.barber,
        })
        res.status(201).json({ entry })
    } catch (error) {
        next(error)
    }
}

async function loadOwnedEntry(req: Request, id: number) {
    const existing = await findEntryById(id)
    if (!existing) throw new ApiError(404, "Queue entry not found")

    const user = req.user!
    if (user.role === "manager" && existing.branchId !== user.branchId) {
        throw new ApiError(403, "Cannot modify the queue for another branch")
    }
    return existing
}

export async function seat(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid queue entry id")

        await loadOwnedEntry(req, id)
        const entry = await resolveEntry(id, "seated")
        if (!entry) throw new ApiError(409, "Queue entry is no longer waiting")
        res.json({ entry })
    } catch (error) {
        next(error)
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid queue entry id")

        await loadOwnedEntry(req, id)
        const entry = await resolveEntry(id, "removed")
        if (!entry) throw new ApiError(409, "Queue entry is no longer waiting")
        res.json({ ok: true })
    } catch (error) {
        next(error)
    }
}
