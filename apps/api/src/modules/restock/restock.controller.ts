import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import {
    createRestockRequest,
    listRestockRequests,
    reviewRestockRequest,
    type RestockStatus,
} from "./restock.service"

/** Managers only — submit a restock request for a product at their own branch. */
export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const user = req.user!
        if (user.role !== "manager" || !user.branchId) {
            throw new ApiError(403, "Only managers can submit restock requests")
        }
        const { productName, requestedQuantity, reason } = req.body as {
            productName: string
            requestedQuantity: number
            reason?: string
        }
        const request = await createRestockRequest({
            branchId: user.branchId,
            requestedBy: user.username,
            productName,
            requestedQuantity,
            reason,
        })
        res.status(201).json({ request })
    } catch (error) {
        next(error)
    }
}

/** Managers see only their own branch's requests; owners see all (optional ?branchId=, ?status=). */
export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const user = req.user!
        const branchId =
            user.role === "manager"
                ? (user.branchId ?? undefined)
                : typeof req.query.branchId === "string"
                  ? req.query.branchId
                  : undefined
        const status = typeof req.query.status === "string" ? (req.query.status as RestockStatus) : undefined
        res.json({ requests: await listRestockRequests({ branchId, status }) })
    } catch (error) {
        next(error)
    }
}

/** Owner only — approve or reject, with an optional review note. */
export async function review(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid restock request id")

        const { status, reviewNote } = req.body as { status: "approved" | "rejected"; reviewNote?: string }
        const request = await reviewRestockRequest(id, status, req.user!.username, reviewNote)
        res.json({ request })
    } catch (error) {
        next(error)
    }
}
