import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { findUserById, findUserByUsername, signToken, toAuthUser, verifyPassword } from "./auth.service"

export async function login(req: Request, res: Response, next: NextFunction) {
    try {
        const { username, password } = req.body as { username: string; password: string }
        const user = await findUserByUsername(username.trim().toLowerCase())
        if (!user || !(await verifyPassword(password, user.password_hash))) {
            throw new ApiError(401, "Incorrect username or password")
        }
        res.json({ token: signToken(user), user: toAuthUser(user) })
    } catch (error) {
        next(error)
    }
}

export async function me(req: Request, res: Response, next: NextFunction) {
    try {
        // req.user is guaranteed by requireAuth; re-read from the DB so revoked users drop out.
        const user = await findUserById(req.user!.sub)
        if (!user) throw new ApiError(401, "User no longer exists")
        res.json({ user })
    } catch (error) {
        next(error)
    }
}
