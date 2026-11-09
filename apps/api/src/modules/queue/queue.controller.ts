import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { resolveStrictListBranch, resolveWriteBranch } from "../../lib/scope"
import { addToQueue, findEntryById, listQueue, resolveEntry, summarizeQueue } from "./queue.service"

/** Public — per-branch waiting counts for the landing page's live queue card. */
export async function publicSummary(_req: Request, res: Response, next: NextFunction) {
    try {
        res.json({ waiting: await summarizeQueue() })
    } catch (error) {
        next(error)
    }
}

/** Managers see their branch only; owners see all waiting entries (optional ?branchId=). */
export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        res.json({ entries: await listQueue(resolveStrictListBranch(req, req.query.branchId)) })
    } catch (error) {
        next(error)
    }
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as { customer?: string; service: string; barberId: string; branchId?: string }
        const entry = await addToQueue({
            branchId: resolveWriteBranch(req, body.branchId),
            customer: body.customer,
            service: body.service,
            barberId: body.barberId,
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
