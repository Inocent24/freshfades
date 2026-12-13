import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import { env } from "../../config/env"
import { sendAccountInviteEmail, sendPasswordResetEmail } from "../../lib/mailer"
import { createResetToken } from "../auth/auth.service"
import { createUser, listUsers, revokeUserAccess, updateUser, type CreateUserInput, type UpdateUserInput } from "./users.service"

function linkFor(token: string): string {
    return `${env.WEB_URL}/#/reset-password/${token}`
}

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
        const user = await createUser(req.body as CreateUserInput)
        const inviteUrl = linkFor(await createResetToken(user.id, { purpose: "invite" }))

        try {
            await sendAccountInviteEmail(user.email!, user.username, inviteUrl)
        } catch (error) {
            console.error("[users] invite email failed:", error)
            // The link only travels in the response when the email failed, so the owner can pass it on.
            res.status(201).json({ user, emailSent: false, inviteUrl })
            return
        }
        res.status(201).json({ user, emailSent: true })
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
        const user = await revokeUserAccess(id)
        if (!user.email) throw new ApiError(400, "This user has no email address to send a reset link to")
        const resetUrl = linkFor(await createResetToken(user.id, { purpose: "reset" }))

        try {
            await sendPasswordResetEmail(user.email, resetUrl)
        } catch (error) {
            console.error("[users] reset email failed:", error)
            res.json({ user, emailSent: false, resetUrl })
            return
        }
        res.json({ user, emailSent: true })
    } catch (error) {
        next(error)
    }
}
