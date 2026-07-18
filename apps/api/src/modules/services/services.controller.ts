import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import {
    createService,
    deactivateService,
    findServiceById,
    listServices,
    updateService,
    type CreateServiceInput,
    type UpdateServiceInput,
} from "./services.service"

const CATEGORIES = ["in-shop", "outdoor"]

/** True when the error is a Postgres unique-violation (duplicate service name). */
function isUniqueViolation(error: unknown): boolean {
    return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505"
}

/** Public — active services only. Optional ?category= filter (ignored unless a known category). */
export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const category = typeof req.query.category === "string" && CATEGORIES.includes(req.query.category)
            ? req.query.category
            : undefined
        res.json({ services: await listServices({ category }) })
    } catch (error) {
        next(error)
    }
}

/** Owner only — includes inactive services. */
export async function listAll(_req: Request, res: Response, next: NextFunction) {
    try {
        res.json({ services: await listServices({ includeInactive: true }) })
    } catch (error) {
        next(error)
    }
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const service = await createService(req.body as CreateServiceInput)
        res.status(201).json({ service })
    } catch (error) {
        next(isUniqueViolation(error) ? new ApiError(409, "A service with that name already exists") : error)
    }
}

export async function update(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid service id")

        const existing = await findServiceById(id)
        if (!existing) throw new ApiError(404, "Service not found")

        const service = await updateService(id, req.body as UpdateServiceInput)
        res.json({ service })
    } catch (error) {
        next(isUniqueViolation(error) ? new ApiError(409, "A service with that name already exists") : error)
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid service id")

        const existing = await findServiceById(id)
        if (!existing) throw new ApiError(404, "Service not found")

        await deactivateService(id)
        res.json({ ok: true })
    } catch (error) {
        next(error)
    }
}
