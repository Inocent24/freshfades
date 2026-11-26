import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { resolveStrictListBranch, resolveWriteBranch } from "../../lib/scope"
import {
    createExpense,
    deleteExpense,
    listExpenses,
    summarizeExpenses,
    type CreateExpenseInput,
} from "./expenses.service"

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function optionalDate(value: unknown, name: string): string | undefined {
    if (value === undefined || value === "") return undefined
    if (typeof value !== "string" || !DATE_RE.test(value) || Number.isNaN(Date.parse(value))) {
        throw new ApiError(400, `${name} must be YYYY-MM-DD`)
    }
    return value
}

function filtersFrom(req: Request) {
    return {
        branchId: resolveStrictListBranch(req, req.query.branchId),
        from: optionalDate(req.query.from, "from"),
        to: optionalDate(req.query.to, "to"),
    }
}

export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        res.json({ expenses: await listExpenses(filtersFrom(req)) })
    } catch (error) {
        next(error)
    }
}

export async function summary(req: Request, res: Response, next: NextFunction) {
    try {
        res.json(await summarizeExpenses(filtersFrom(req)))
    } catch (error) {
        next(error)
    }
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as Omit<CreateExpenseInput, "actor">
        const branchId = resolveWriteBranch(req, body.branchId)
        const expense = await createExpense({ ...body, branchId, actor: req.user!.username })
        res.status(201).json({ expense })
    } catch (error) {
        next(error)
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid expense id")
        await deleteExpense(id, req.user!.username)
        res.status(204).end()
    } catch (error) {
        next(error)
    }
}
