import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth, requireOwner } from "../../middleware/auth"
import { getUsers, patchUser, postUser, resetUserPassword } from "./users.controller"

const createUserSchema = z.object({
    username: z.string().min(3, "username must be at least 3 characters").trim().toLowerCase(),
    email: z.email(),
    role: z.literal("manager"),
    branchId: z.string().min(1, "branchId is required"),
})

const updateUserSchema = z.object({
    email: z.email().optional(),
    branchId: z.string().min(1).nullable().optional(),
    isActive: z.boolean().optional(),
})

export const usersRoutes = Router()

usersRoutes.use(requireAuth, requireOwner)
usersRoutes.get("/", getUsers)
usersRoutes.post("/", validate(createUserSchema), postUser)
usersRoutes.patch("/:id", validate(updateUserSchema), patchUser)
usersRoutes.patch("/:id/reset-password", resetUserPassword)
