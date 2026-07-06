import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth } from "../../middleware/auth"
import { adjust, create, list, remove, update } from "./inventory.controller"

const createSchema = z.object({
    branchId: z.string().min(1).optional(),
    name: z.string().min(1, "name is required"),
    category: z.string().min(1, "category is required"),
    stock: z.number().int().nonnegative(),
    price: z.number().int().nonnegative(),
})

const updateSchema = z.object({
    name: z.string().min(1).optional(),
    category: z.string().min(1).optional(),
    stock: z.number().int().nonnegative().optional(),
    price: z.number().int().nonnegative().optional(),
})

const adjustSchema = z.object({
    delta: z.number().int(),
})

export const inventoryRoutes = Router()

inventoryRoutes.use(requireAuth)
inventoryRoutes.get("/", list)
inventoryRoutes.post("/", validate(createSchema), create)
inventoryRoutes.patch("/:id", validate(updateSchema), update)
inventoryRoutes.post("/:id/adjust", validate(adjustSchema), adjust)
inventoryRoutes.delete("/:id", remove)
