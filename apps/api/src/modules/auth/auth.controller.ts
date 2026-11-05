import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { env } from "../../config/env"
import { sendPasswordResetEmail } from "../../lib/mailer"
import {
    changePassword,
    claimResetToken,
    createResetToken,
    findUserByEmail,
    findUserById,
    findUserByUsername,
    findValidResetToken,
    signToken,
    toAuthUser,
    updateLastLogin,
    verifyPassword,
} from "./auth.service"

export async function login(req: Request, res: Response, next: NextFunction) {
    try {
        const { username, password } = req.body as { username: string; password: string }
        const user = await findUserByUsername(username.trim().toLowerCase())
        if (!user || !(await verifyPassword(password, user.password_hash))) {
            throw new ApiError(401, "Incorrect username or password")
        }
        if (!user.is_active) {
            throw new ApiError(403, "This account has been deactivated")
        }
        await updateLastLogin(user.id)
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

export async function changePasswordHandler(req: Request, res: Response, next: NextFunction) {
    try {
        const { currentPassword, newPassword } = req.body as { currentPassword: string; newPassword: string }
        const user = await findUserByUsername((req.user!.username).toLowerCase())
        if (!user || !(await verifyPassword(currentPassword, user.password_hash))) {
            throw new ApiError(401, "Current password is incorrect")
        }
        const updated = await changePassword(user.id, newPassword)
        // Older tokens are now invalid; hand back a fresh one so the caller stays signed in.
        res.json({ ok: true, token: signToken(updated) })
    } catch (error) {
        next(error)
    }
}

export async function forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
        const { email } = req.body as { email: string }
        const user = await findUserByEmail(email)
        if (user && user.email) {
            try {
                const token = await createResetToken(user.id)
                await sendPasswordResetEmail(user.email, `${env.WEB_URL}/#/reset-password/${token}`)
            } catch (error) {
                console.error("[auth] forgot-password email failed:", error)
            }
        }
        res.json({ ok: true, message: "If that email exists, a reset link has been sent" })
    } catch (error) {
        next(error)
    }
}

export async function checkResetToken(req: Request, res: Response, next: NextFunction) {
    try {
        const { token } = req.params as { token: string }
        const row = await findValidResetToken(token)
        if (!row) throw new ApiError(400, "This reset link is invalid or has expired")
        res.json({ valid: true })
    } catch (error) {
        next(error)
    }
}

export async function resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
        const { token } = req.params as { token: string }
        const { password } = req.body as { password: string }
        const row = await claimResetToken(token)
        if (!row) throw new ApiError(400, "This reset link is invalid or has expired")
        await changePassword(row.user_id, password)
        res.json({ ok: true })
    } catch (error) {
        next(error)
    }
}
