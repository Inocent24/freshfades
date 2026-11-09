import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { isRealDate } from "../../lib/booking-date"
import { resolveStrictListBranch, resolveWriteBranch } from "../../lib/scope"
import { attachPayouts, paymentInPaidWeek } from "../commission-payouts/commission-payouts.service"
import { resolveCommissionRequest, logCommissionAccess } from "./commission-request"
import {
    commissionReport,
    createPayment,
    deletePayment,
    findPaymentById,
    listPayments,
    previewPaymentDeletion,
    revenueBreakdown,
    summarizePayments,
    topItemsByPeriod,
    weeklyCommissions,
    type BranchSummary,
    type CreatePaymentInput,
    type MethodSummary,
    type PaymentMethod,
} from "./payments.service"

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as Omit<CreatePaymentInput, "branchId" | "cashier"> & { branchId?: string }
        const payment = await createPayment({
            ...body,
            branchId: resolveWriteBranch(req, body.branchId),
            cashier: req.user!.username,
        })
        res.status(201).json({ payment })
    } catch (error) {
        next(error)
    }
}

export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const branchId = resolveStrictListBranch(req, req.query.branchId)
        const from = typeof req.query.from === "string" ? req.query.from : undefined
        const to = typeof req.query.to === "string" ? req.query.to : undefined
        for (const value of [from, to]) {
            if (value && !isRealDate(value)) {
                throw new ApiError(400, "from/to must be YYYY-MM-DD")
            }
        }
        res.json({ payments: await listPayments({ branchId, from, to }) })
    } catch (error) {
        next(error)
    }
}

/** Parses :id and applies the 404 / manager-branch 403 rules shared by delete and delete-preview. */
async function loadDeletablePayment(req: Request): Promise<number> {
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid payment id")

    const existing = await findPaymentById(id)
    if (!existing) throw new ApiError(404, "Payment not found")

    const user = req.user!
    if (user.role === "manager" && existing.branchId !== user.branchId) {
        throw new ApiError(403, "Cannot delete payments for another branch")
    }
    return id
}

/** Describes exactly what DELETE /:id will reverse (payments, order, stock), without changing anything. */
export async function deletePreview(req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await previewPaymentDeletion(await loadDeletablePayment(req)))
    } catch (error) {
        next(error)
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        const id = await loadDeletablePayment(req)
        if (req.user!.role === "manager" && (await paymentInPaidWeek(id))) {
            throw new ApiError(403, "This week has been marked paid. Ask the owner to delete this payment.")
        }
        await deletePayment(id, req.user!.username)
        res.json({ ok: true })
    } catch (error) {
        next(error)
    }
}

/** This week's per-barber commissions — managers scoped to their branch, owners all (optional ?branchId=). */
export async function commissions(req: Request, res: Response, next: NextFunction) {
    try {
        const branchId = resolveStrictListBranch(req, req.query.branchId)
        res.json(await weeklyCommissions(branchId))
    } catch (error) {
        next(error)
    }
}

/** Commission report for a pay period; ?logView=1 records a deduped "viewed" audit entry. */
export async function commissionsReport(req: Request, res: Response, next: NextFunction) {
    try {
        const { branchId, period } = resolveCommissionRequest(req)
        const report = await attachPayouts(
            await commissionReport({ branchId, from: period.from, to: period.to }),
            period.from,
            period.to,
            branchId,
        )
        if (req.query.logView === "1") await logCommissionAccess(req, "commission_viewed", branchId, period)
        res.json({ period: period.period, from: period.from, to: period.to, branchId: branchId ?? null, ...report })
    } catch (error) {
        next(error)
    }
}

/** Top services/products by revenue since ?since= (YYYY-MM-DD, default month start) — managers scoped to their branch, owners all (optional ?branchId=). */
export async function breakdown(req: Request, res: Response, next: NextFunction) {
    try {
        const branchId = resolveStrictListBranch(req, req.query.branchId)
        const since = typeof req.query.since === "string" ? req.query.since : undefined
        if (since && !isRealDate(since)) {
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
        const branchId = resolveStrictListBranch(req, req.query.branchId)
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
