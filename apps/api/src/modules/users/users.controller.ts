import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { sendPasswordWasResetEmail, sendWelcomeEmail } from "../../lib/mailer"
import { createUser, listUsers, resetPassword, updateUser, type UpdateUserInput } from "./users.service"

function parseId(req: Request): number {
    const id = Number.parseInt(String(req.params.id), 10)
    if (!Number.isInteger(id)) throw new ApiError(400, "Invalid user id")
    return id
}

export async function getUsers(_req: Request, res: Response, next: NextFunction) {
    try {
        res.json({ users: await listUsers() })
    } catch (error) {
        next(error)
    }
}

export async function postUser(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as { username: string; email: string; role: "manager"; branchId: string }
        const { user, tempPassword } = await createUser(body)

        let emailSent = true
        try {
            if (user.email) await sendWelcomeEmail(user.email, user.username, tempPassword)
        } catch (error) {
            console.error("[users] welcome email failed:", error)
            emailSent = false
        }

        // The temp password only travels in the response when the email failed, so the owner can pass it on.
        res.status(201).json(emailSent ? { user, emailSent } : { user, tempPassword, emailSent })
    } catch (error) {
        next(error)
    }
}

export async function patchUser(req: Request, res: Response, next: NextFunction) {
    try {
        const id = parseId(req)
        const body = req.body as UpdateUserInput

        if (req.user!.sub === id && body.isActive === false) {
            throw new ApiError(400, "You cannot deactivate your own account")
        }

        const user = await updateUser(id, body)
        res.json({ user })
    } catch (error) {
        next(error)
    }
}

export async function resetUserPassword(req: Request, res: Response, next: NextFunction) {
    try {
        const id = parseId(req)
        const { user, tempPassword } = await resetPassword(id)

        let emailSent = true
        try {
            if (user.email) await sendPasswordWasResetEmail(user.email, user.username, tempPassword)
        } catch (error) {
            console.error("[users] password-reset email failed:", error)
            emailSent = false
        }

        res.json(emailSent ? { user, emailSent } : { user, tempPassword, emailSent })
    } catch (error) {
        next(error)
    }
}
