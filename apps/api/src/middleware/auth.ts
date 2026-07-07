import type { NextFunction, Request, Response } from "express"
import jwt from "jsonwebtoken"
import { env } from "../config/env"
import { ApiError } from "./errorHandler"
import type { AuthTokenPayload } from "../types"

/** Requires a valid "Authorization: Bearer <jwt>" header; sets req.user. */
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
    const header = req.headers.authorization
    if (!header?.startsWith("Bearer ")) {
        next(new ApiError(401, "Missing bearer token"))
        return
    }
    try {
        req.user = jwt.verify(header.slice("Bearer ".length), env.JWT_SECRET) as unknown as AuthTokenPayload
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
