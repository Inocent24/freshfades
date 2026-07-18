import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth, requireOwner } from "../../middleware/auth"
import { create, list, listAll, remove, update } from "./services.controller"

const createSchema = z.object({
    name: z.string().min(1).max(120),
    price: z.number().int().min(0),
    priceMax: z.number().int().positive().optional(),
    description: z.string().max(200).optional(),
    category: z.enum(["in-shop", "outdoor"]),
    displayOrder: z.number().int().min(0).optional(),
})

const updateSchema = z.object({
    name: z.string().min(1).max(120).optional(),
    price: z.number().int().min(0).optional(),
    // Nullable so an edit can clear a price range or description (omitting a field leaves it unchanged).
    priceMax: z.number().int().positive().nullable().optional(),
    description: z.string().max(200).nullable().optional(),
    category: z.enum(["in-shop", "outdoor"]).optional(),
    displayOrder: z.number().int().min(0).optional(),
    active: z.boolean().optional(),
})

export const serviceRoutes = Router()

serviceRoutes.get("/", list)
serviceRoutes.get("/all", requireAuth, requireOwner, listAll)
serviceRoutes.post("/", requireAuth, requireOwner, validate(createSchema), create)
serviceRoutes.patch("/:id", requireAuth, requireOwner, validate(updateSchema), update)
serviceRoutes.delete("/:id", requireAuth, requireOwner, remove)
