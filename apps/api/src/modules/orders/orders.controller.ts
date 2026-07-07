import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import {
    createOrder,
    findOrderById,
    listOrders,
    updateOrderStatus,
    type CreateOrderInput,
    type OrderStatus,
} from "./orders.service"

/** Public — the shop checkout wizard posts here. */
export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const order = await createOrder(req.body as CreateOrderInput)
        res.status(201).json({ order })
    } catch (error) {
        next(error)
    }
}

/** Staff — managers see their branch only; owners see all (optional ?branchId=, ?status=). */
export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const user = req.user!
        const branchId =
            user.role === "manager"
                ? (user.branchId ?? undefined)
                : typeof req.query.branchId === "string"
                  ? req.query.branchId
                  : undefined
        const status = typeof req.query.status === "string" ? (req.query.status as OrderStatus) : undefined
        res.json({ orders: await listOrders({ branchId, status }) })
    } catch (error) {
        next(error)
    }
}

/** Staff — managers may only update orders at their own branch. */
export async function setStatus(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid order id")

        const existing = await findOrderById(id)
        if (!existing) throw new ApiError(404, "Order not found")

        const user = req.user!
        if (user.role === "manager" && existing.branchId !== user.branchId) {
            throw new ApiError(403, "Cannot update orders for another branch")
        }

        const { status } = req.body as { status: OrderStatus }
        res.json({ order: await updateOrderStatus(id, status, user.username) })
    } catch (error) {
        next(error)
    }
}
