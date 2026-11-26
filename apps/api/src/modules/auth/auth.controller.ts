import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { env } from "../../config/env"
import { sendPasswordResetEmail, sendPasswordSetEmail } from "../../lib/mailer"
import {
    changePassword,
    claimResetToken,
    createResetToken,
    findUserByEmail,
    findUserById,
    findUserByUsername,
    findValidResetToken,
    hasRecentResetToken,
    revokeTokens,
    signToken,
    toAuthUser,
    updateLastLogin,
    verifyPassword,
} from "./auth.service"

// bcrypt hash of a throwaway string, compared when the username is unknown so a miss takes as long as a wrong password.
const DUMMY_PASSWORD_HASH = "$2b$10$5eBzV6P9njVb3p6HJ2KnyeDm1/Tg.xIDDdNtBp595B/O3JuvXrAHC"

const LOGIN_FAILED = "Incorrect email/username or password"

export async function login(req: Request, res: Response, next: NextFunction) {
    try {
        const { username, password } = req.body as { username: string; password: string }
        const identifier = username.trim().toLowerCase()
        // An "@" means email (active accounts only); anything else is a username.
        const user = identifier.includes("@") ? await findUserByEmail(identifier) : await findUserByUsername(identifier)
        if (!user) {
            await verifyPassword(password, DUMMY_PASSWORD_HASH)
            throw new ApiError(401, LOGIN_FAILED)
        }
        if (!(await verifyPassword(password, user.password_hash))) {
            throw new ApiError(401, LOGIN_FAILED)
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

export async function logout(req: Request, res: Response, next: NextFunction) {
    try {
        await revokeTokens(req.user!.sub)
        res.json({ ok: true })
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
        // A link was issued moments ago: do nothing, so earlier links stay valid and no one can flood an inbox.
        if (user && user.email && !(await hasRecentResetToken(user.id))) {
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
        res.json({ valid: true, purpose: row.purpose })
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
        const updated = await changePassword(row.user_id, password)
        // Confirmation only: no secrets in it, and a mail failure must not undo the password change.
        if (updated.email) {
            try {
                await sendPasswordSetEmail(updated.email, updated.username)
            } catch (error) {
                console.error("[auth] password-set confirmation email failed:", error)
            }
        }
        res.json({ ok: true })
    } catch (error) {
        next(error)
    }
}
