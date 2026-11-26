import { Router } from "express"
import { z } from "zod"
import { validate } from "../../middleware/validate"
import { requireAuth, requireOwner } from "../../middleware/auth"
import { create, list, remove, summary } from "./expenses.controller"
import { EXPENSE_CATEGORIES, INVENTORY_CATEGORIES } from "./expenses.service"

const dateSchema = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "expenseDate must be YYYY-MM-DD")
    .refine((value) => !Number.isNaN(Date.parse(value)), "expenseDate is not a valid date")

const purchaseSchema = z
    .object({
        inventoryItemId: z.number().int().positive().optional(),
        newProduct: z
            .object({
                name: z.string().trim().min(1, "name is required").max(120),
                category: z.enum(INVENTORY_CATEGORIES),
                price: z.number().int().nonnegative(),
            })
            .optional(),
        quantity: z.number().int().positive(),
        unitCost: z.number().int().nonnegative(),
    })
    .refine(
        (p) => (p.inventoryItemId !== undefined) !== (p.newProduct !== undefined),
        "Provide exactly one of inventoryItemId or newProduct",
    )

const createSchema = z
    .object({
        branchId: z.string().min(1),
        category: z.enum(EXPENSE_CATEGORIES),
        expenseDate: dateSchema,
        description: z.string().max(500).optional(),
        amount: z.number().int().positive().optional(),
        purchase: purchaseSchema.optional(),
    })
    .superRefine((value, ctx) => {
        if (value.category === "Product Purchase") {
            if (!value.purchase) ctx.addIssue({ code: "custom", path: ["purchase"], message: "purchase is required" })
        } else {
            if (value.purchase) ctx.addIssue({ code: "custom", path: ["purchase"], message: "purchase is only for Product Purchase" })
            if (value.amount === undefined) ctx.addIssue({ code: "custom", path: ["amount"], message: "amount is required" })
        }
    })

export const expensesRoutes = Router()

expensesRoutes.use(requireAuth, requireOwner)
expensesRoutes.get("/", list)
expensesRoutes.get("/summary", summary)
expensesRoutes.post("/", validate(createSchema), create)
expensesRoutes.delete("/:id", remove)
