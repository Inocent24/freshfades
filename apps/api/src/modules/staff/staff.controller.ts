import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { BRANCH_IDS } from "../../constants/directory"
import { resolveWriteBranch } from "../../lib/scope"
import {
    clockStatuses,
    createBarber,
    deactivateBarber,
    findBarberById,
    listBarbersByBranch,
    recordClock,
    updateBarber,
    type ClockAction,
    type CreateBarberInput,
    type UpdateBarberInput,
} from "./staff.service"

/** Statuses are inherently per-branch — owners must pass ?branchId=. */
export async function clock(req: Request, res: Response, next: NextFunction) {
    try {
        const branchId = resolveWriteBranch(
            req,
            typeof req.query.branchId === "string" ? req.query.branchId : undefined,
        )
        res.json({ statuses: await clockStatuses(branchId) })
    } catch (error) {
        next(error)
    }
}

export async function recordClockEvent(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as { barberId: string; action: ClockAction; branchId?: string }
        const branchId = resolveWriteBranch(req, body.branchId)
        const status = await recordClock(branchId, body.barberId, body.action, req.user!.username)
        res.status(201).json({ status })
    } catch (error) {
        next(error)
    }
}

/** Staff — managers see only their own branch's barbers; owners any branch. */
export async function getBarbers(req: Request, res: Response, next: NextFunction) {
    try {
        const { branchId } = req.params as { branchId: string }
        if (!BRANCH_IDS.includes(branchId)) throw new ApiError(404, "Unknown branch")

        const user = req.user!
        if (user.role === "manager" && branchId !== user.branchId) {
            throw new ApiError(403, "Cannot view staff for another branch")
        }

        res.json({ barbers: await listBarbersByBranch(branchId) })
    } catch (error) {
        next(error)
    }
}

/** True when the error is a Postgres unique-violation (duplicate barber name at a branch). */
function isUniqueViolation(error: unknown): boolean {
    return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505"
}

/** Public — active barbers only, for the booking wizard. */
export async function listPublicBarbers(req: Request, res: Response, next: NextFunction) {
    try {
        const { branchId } = req.params as { branchId: string }
        if (!BRANCH_IDS.includes(branchId)) throw new ApiError(404, "Unknown branch")
        res.json({ barbers: await listBarbersByBranch(branchId, { activeOnly: true }) })
    } catch (error) {
        next(error)
    }
}

/** Owner: any branch (branchId required in body). Manager: forced to their own branch. */
export async function createBarberHandler(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as CreateBarberInput
        const branchId = resolveWriteBranch(req, body.branchId)
        const barber = await createBarber({ name: body.name, branchId })
        res.status(201).json({ barber })
    } catch (error) {
        next(isUniqueViolation(error) ? new ApiError(409, "A barber with this name already exists at this branch") : error)
    }
}

/** Owner: any barber, can move branches. Manager: only their own branch's barbers, cannot move branches. */
export async function updateBarberHandler(req: Request, res: Response, next: NextFunction) {
    try {
        const { id } = req.params as { id: string }
        const existing = await findBarberById(id)
        if (!existing) throw new ApiError(404, "Barber not found")

        const user = req.user!
        const body = req.body as UpdateBarberInput
        if (user.role === "manager") {
            if (existing.branchId !== user.branchId) throw new ApiError(403, "Cannot edit staff for another branch")
            if (body.branchId !== undefined && body.branchId !== user.branchId) {
                throw new ApiError(403, "Managers cannot move a barber to another branch")
            }
        } else if (body.branchId !== undefined && !BRANCH_IDS.includes(body.branchId)) {
            throw new ApiError(400, "Unknown branch")
        }

        const updated = await updateBarber(id, body, user.username)
        if (!updated) throw new ApiError(404, "Barber not found")
        res.json(updated)
    } catch (error) {
        next(isUniqueViolation(error) ? new ApiError(409, "A barber with this name already exists at this branch") : error)
    }
}

/** Soft-delete (active = false). Same branch-ownership rule as update. */
export async function deleteBarberHandler(req: Request, res: Response, next: NextFunction) {
    try {
        const { id } = req.params as { id: string }
        const existing = await findBarberById(id)
        if (!existing) throw new ApiError(404, "Barber not found")

        const user = req.user!
        if (user.role === "manager" && existing.branchId !== user.branchId) {
            throw new ApiError(403, "Cannot delete staff for another branch")
        }

        const bookings = await deactivateBarber(id, user.username)
        res.json({ ok: true, bookings })
    } catch (error) {
        next(error)
    }
}
