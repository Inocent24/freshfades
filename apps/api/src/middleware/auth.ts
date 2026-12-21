import type { NextFunction, Request, Response } from "express"
import jwt from "jsonwebtoken"
import { env } from "../config/env"
import { pool } from "../config/db"
import { ApiError } from "./errorHandler"
import type { AuthTokenPayload } from "../types"

/**
 * Requires a valid "Authorization: Bearer <jwt>" header; sets req.user.
 * Re-reads `is_active`, `role`, `branch_id`, `token_version` and
 * `must_change_password` on every request — tokens are otherwise stateless,
 * so a deactivated account, role change, branch reassignment, or password
 * change would not take effect until the token expired (up to 24h).
 * A user still on a temporary password gets 403 everywhere except
 * PATCH /auth/change-password (see requireAuthAllowingPasswordChange).
 */
async function verifyBearer(header: string, allowTemporaryPassword: boolean): Promise<NonNullable<Request["user"]>> {
    let payload: AuthTokenPayload
    try {
        payload = jwt.verify(header.slice("Bearer ".length), env.JWT_SECRET, {
            algorithms: ["HS256"],
        }) as unknown as AuthTokenPayload
    } catch {
        throw new ApiError(401, "Invalid or expired token")
    }
    const result = await pool.query<{
        is_active: boolean
        role: AuthTokenPayload["role"]
        branch_id: string | null
        token_version: number
        must_change_password: boolean
    }>("SELECT is_active, role, branch_id, token_version, must_change_password FROM users WHERE id = $1", [
        payload.sub,
    ])
    const row = result.rows[0]
    if (!row?.is_active) throw new ApiError(401, "Invalid or expired token")
    if ((payload.ver ?? 0) !== row.token_version) throw new ApiError(401, "Session expired — please sign in again")
    if (row.must_change_password && !allowTemporaryPassword) {
        throw new ApiError(403, "You must change your temporary password before continuing.")
    }
    return { ...payload, role: row.role, branchId: row.branch_id }
}

function authenticate(allowTemporaryPassword: boolean) {
    return async (req: Request, _res: Response, next: NextFunction) => {
        const header = req.headers.authorization
        if (!header?.startsWith("Bearer ")) {
            next(new ApiError(401, "Missing bearer token"))
            return
        }
        try {
            req.user = await verifyBearer(header, allowTemporaryPassword)
            next()
        } catch (error) {
            if (error instanceof ApiError) {
                next(error)
                return
            }
            // Not the token's fault (bad tokens are ApiErrors), so don't send staff to sign in again.
            console.error("Could not check the sign-in:", error instanceof Error ? error.message : error)
            next(new ApiError(503, "We could not reach the database. Please try again in a moment."))
        }
    }
}

export const requireAuth = authenticate(false)

/**
 * For public endpoints that behave differently for signed-in staff. Runs the same
 * verification as requireAuth and sets req.user when the bearer token is valid;
 * a missing, stale or invalid token just continues as an anonymous public request.
 */
export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
    const header = req.headers.authorization
    if (header?.startsWith("Bearer ")) {
        try {
            req.user = await verifyBearer(header, false)
        } catch {
            // Treated as a public request.
        }
    }
    next()
}

/** Same checks as requireAuth minus the temporary-password block — use ONLY on PATCH /auth/change-password. */
export const requireAuthAllowingPasswordChange = authenticate(true)

/** Requires the authenticated user to be an owner; use after requireAuth. */
export function requireOwner(req: Request, _res: Response, next: NextFunction) {
    if (req.user!.role !== "owner") {
        next(new ApiError(403, "Owner access required"))
        return
    }
    next()
}
