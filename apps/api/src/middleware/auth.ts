import type { NextFunction, Request, Response } from "express"
import jwt from "jsonwebtoken"
import { env } from "../config/env"
import { pool } from "../config/db"
import { ApiError } from "./errorHandler"
import type { AuthTokenPayload } from "../types"

/**
 * Requires a valid "Authorization: Bearer <jwt>" header; sets req.user.
 * Also re-checks `is_active` on every request — tokens are otherwise stateless
 * and would keep working for their full lifetime even after an account is
 * deactivated.
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
    const header = req.headers.authorization
    if (!header?.startsWith("Bearer ")) {
        next(new ApiError(401, "Missing bearer token"))
        return
    }
    try {
        const payload = jwt.verify(header.slice("Bearer ".length), env.JWT_SECRET) as unknown as AuthTokenPayload
        const result = await pool.query<{ is_active: boolean }>("SELECT is_active FROM users WHERE id = $1", [
            payload.sub,
        ])
        if (!result.rows[0]?.is_active) {
            next(new ApiError(401, "Invalid or expired token"))
            return
        }
        req.user = payload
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
