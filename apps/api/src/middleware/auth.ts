import type { NextFunction, Request, Response } from "express"
import jwt from "jsonwebtoken"
import { env } from "../config/env"
import { pool } from "../config/db"
import { ApiError } from "./errorHandler"
import type { AuthTokenPayload } from "../types"

/**
 * Requires a valid "Authorization: Bearer <jwt>" header; sets req.user.
 * Re-reads `is_active`, `role`, and `branch_id` on every request — tokens are
 * otherwise stateless, so a deactivated account, role change, or branch
 * reassignment would not take effect until the token expired (up to 24h).
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
    const header = req.headers.authorization
    if (!header?.startsWith("Bearer ")) {
        next(new ApiError(401, "Missing bearer token"))
        return
    }
    try {
        const payload = jwt.verify(header.slice("Bearer ".length), env.JWT_SECRET, {
            algorithms: ["HS256"],
        }) as unknown as AuthTokenPayload
        const result = await pool.query<{ is_active: boolean; role: AuthTokenPayload["role"]; branch_id: string | null; token_version: number }>(
            "SELECT is_active, role, branch_id, token_version FROM users WHERE id = $1",
            [payload.sub],
        )
        const row = result.rows[0]
        if (!row?.is_active) {
            next(new ApiError(401, "Invalid or expired token"))
            return
        }
        if ((payload.ver ?? 0) !== row.token_version) {
            next(new ApiError(401, "Session expired — please sign in again"))
            return
        }
        req.user = { ...payload, role: row.role, branchId: row.branch_id }
        next()
    } catch {
        next(new ApiError(401, "Invalid or expired token"))
    }
}

/** Requires the authenticated user to be an owner; use after requireAuth. */
export function requireOwner(req: Request, _res: Response, next: NextFunction) {
    if (req.user!.role !== "owner") {
        next(new ApiError(403, "Owner access required"))
        return
    }
    next()
}
