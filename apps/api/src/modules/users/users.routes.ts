import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth, requireOwner } from "../../middleware/auth"
import { BRANCH_IDS } from "../../constants/directory"
import { getUsers, patchUser, postUser, resetUserPassword } from "./users.controller"

// Managers must always have a real branch — a branchless manager would
// otherwise fall outside every branch-scoping rule.
const branchIdSchema = z.string().refine((id) => BRANCH_IDS.includes(id), "Unknown branch")

const createUserSchema = z.object({
    username: z.string().min(3, "username must be at least 3 characters").trim().toLowerCase(),
    email: z.email(),
    role: z.literal("manager"),
    branchId: branchIdSchema,
})

const updateUserSchema = z.object({
    email: z.email().optional(),
    branchId: branchIdSchema.optional(),
    isActive: z.boolean().optional(),
})

export const usersRoutes = Router()

usersRoutes.use(requireAuth, requireOwner)
usersRoutes.get("/", getUsers)
usersRoutes.post("/", validate(createUserSchema), postUser)
usersRoutes.patch("/:id", validate(updateUserSchema), patchUser)
usersRoutes.patch("/:id/reset-password", resetUserPassword)
