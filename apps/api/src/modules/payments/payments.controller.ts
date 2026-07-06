import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import {
    createPayment,
    deletePayment,
    findPaymentById,
    listPayments,
    revenueBreakdown,
    summarizePayments,
    topItemsByPeriod,
    weeklyCommissions,
    type BranchSummary,
    type CreatePaymentInput,
    type MethodSummary,
    type PaymentMethod,
} from "./payments.service"

/** Managers always record at their own branch; owners must name a branch. */
function resolveBranchId(req: Request, bodyBranchId?: string): string {
    const user = req.user!
    if (user.role === "manager") {
        if (!user.branchId) throw new ApiError(400, "Manager account has no branch")
        return user.branchId
    }
    if (!bodyBranchId) throw new ApiError(400, "branchId is required for owner accounts")
    return bodyBranchId
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as Omit<CreatePaymentInput, "branchId" | "cashier"> & { branchId?: string }
        const payment = await createPayment({
            ...body,
            branchId: resolveBranchId(req, body.branchId),
            cashier: req.user!.username,
        })
        res.status(201).json({ payment })
    } catch (error) {
        next(error)
    }
}

export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const user = req.user!
        const branchId =
            user.role === "manager"
                ? (user.branchId ?? undefined)
                : typeof req.query.branchId === "string"
                  ? req.query.branchId
                  : undefined
        const from = typeof req.query.from === "string" ? req.query.from : undefined
        const to = typeof req.query.to === "string" ? req.query.to : undefined
        for (const value of [from, to]) {
            if (value && !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
                throw new ApiError(400, "from/to must be YYYY-MM-DD")
            }
        }
        res.json({ payments: await listPayments({ branchId, from, to }) })
    } catch (error) {
        next(error)
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid payment id")

        const existing = await findPaymentById(id)
        if (!existing) throw new ApiError(404, "Payment not found")

        const user = req.user!
        if (user.role === "manager" && existing.branchId !== user.branchId) {
            throw new ApiError(403, "Cannot delete payments for another branch")
        }

        await deletePayment(id)
        res.json({ ok: true })
    } catch (error) {
        next(error)
    }
}

/** This week's per-barber commissions — managers scoped to their branch, owners all (optional ?branchId=). */
export async function commissions(req: Request, res: Response, next: NextFunction) {
    try {
        const user = req.user!
        const branchId =
            user.role === "manager"
                ? (user.branchId ?? undefined)
                : typeof req.query.branchId === "string"
                  ? req.query.branchId
                  : undefined
        res.json(await weeklyCommissions(branchId))
    } catch (error) {
        next(error)
    }
}

/** Top services/products by revenue since ?since= (YYYY-MM-DD, default month start) — managers scoped to their branch, owners all (optional ?branchId=). */
export async function breakdown(req: Request, res: Response, next: NextFunction) {
    try {
        const user = req.user!
        const branchId =
            user.role === "manager"
                ? (user.branchId ?? undefined)
                : typeof req.query.branchId === "string"
                  ? req.query.branchId
                  : undefined
        const since = typeof req.query.since === "string" ? req.query.since : undefined
        if (since && !/^\d{4}-\d{2}-\d{2}$/.test(since)) {
            throw new ApiError(400, "since must be YYYY-MM-DD")
        }
        res.json(await revenueBreakdown(branchId, since))
    } catch (error) {
        next(error)
    }
}

function emptyMethods(): Record<PaymentMethod, MethodSummary> {
    return {
        mpamba: { amount: 0, count: 0 },
        airtel: { amount: 0, count: 0 },
        bank: { amount: 0, count: 0 },
        cash: { amount: 0, count: 0 },
    }
}

export async function summary(req: Request, res: Response, next: NextFunction) {
    try {
        const user = req.user!
        const branchId =
            user.role === "manager"
                ? (user.branchId ?? undefined)
                : typeof req.query.branchId === "string"
                  ? req.query.branchId
                  : undefined
        const [branches, topServices, topProducts] = await Promise.all([
            summarizePayments(branchId),
            topItemsByPeriod("service", branchId),
            topItemsByPeriod("product", branchId),
        ])

        const totals: Omit<BranchSummary, "branchId"> = {
            today: 0,
            week: 0,
            month: 0,
            countMonth: 0,
            product: { today: 0, week: 0, month: 0 },
            methods: emptyMethods(),
        }
        for (const branch of branches) {
            totals.today += branch.today
            totals.week += branch.week
            totals.month += branch.month
            totals.countMonth += branch.countMonth
            totals.product.today += branch.product.today
            totals.product.week += branch.product.week
            totals.product.month += branch.product.month
            for (const method of Object.keys(totals.methods) as PaymentMethod[]) {
                totals.methods[method].amount += branch.methods[method].amount
                totals.methods[method].count += branch.methods[method].count
            }
        }

        res.json({ branches, totals, topServices, topProducts })
    } catch (error) {
        next(error)
    }
}
