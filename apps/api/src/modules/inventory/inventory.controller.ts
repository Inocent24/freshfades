import type { NextFunction, Request, Response } from "express"
import { ApiError } from "../../middleware/errorHandler"
import {
    adjustStock,
    createItem,
    deleteItem,
    findItemById,
    listItems,
    updateItem,
    type InventoryItem,
    type UpdateInventoryItemInput,
} from "./inventory.service"

/** Managers always work at their own branch; owners must name a branch. */
function resolveBranchId(req: Request, bodyBranchId?: string): string {
    const user = req.user!
    if (user.role === "manager") {
        if (!user.branchId) throw new ApiError(400, "Manager account has no branch")
        return user.branchId
    }
    if (!bodyBranchId) throw new ApiError(400, "branchId is required for owner accounts")
    return bodyBranchId
}

/** True when the error is a Postgres unique-violation (duplicate branch/name). */
function isUniqueViolation(error: unknown): boolean {
    return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505"
}

/** Loads the item and enforces manager branch scoping; throws 404/403 as needed. */
async function loadOwnedItem(req: Request, id: number): Promise<InventoryItem> {
    const existing = await findItemById(id)
    if (!existing) throw new ApiError(404, "Item not found")

    const user = req.user!
    if (user.role === "manager" && existing.branchId !== user.branchId) {
        throw new ApiError(403, "Cannot modify items for another branch")
    }
    return existing
}

export async function list(req: Request, res: Response, next: NextFunction) {
    try {
        const user = req.user!
        const branchId =
            user.role === "manager"
                ? (user.branchId ?? undefined)
                : typeof req.query.branchId === "string"
                  ? req.query.branchId
                  : undefined
        res.json({ items: await listItems(branchId) })
    } catch (error) {
        next(error)
    }
}

export async function create(req: Request, res: Response, next: NextFunction) {
    try {
        const body = req.body as {
            name: string
            category: string
            stock: number
            price: number
            branchId?: string
            imageUrl?: string
        }
        const branchId = resolveBranchId(req, body.branchId)
        const item = await createItem({
            branchId,
            name: body.name,
            category: body.category,
            stock: body.stock,
            price: body.price,
            imageUrl: body.imageUrl,
        })
        res.status(201).json({ item })
    } catch (error) {
        next(isUniqueViolation(error) ? new ApiError(409, "Item already exists at this branch") : error)
    }
}

export async function uploadImage(req: Request, res: Response, next: NextFunction) {
    try {
        if (!req.file) throw new ApiError(400, "image file is required")
        const imageUrl = `${req.protocol}://${req.get("host")}/uploads/products/${req.file.filename}`
        res.status(201).json({ imageUrl })
    } catch (error) {
        next(error)
    }
}

export async function update(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid item id")

        await loadOwnedItem(req, id)
        const item = await updateItem(id, req.body as UpdateInventoryItemInput)
        res.json({ item })
    } catch (error) {
        next(isUniqueViolation(error) ? new ApiError(409, "Item already exists at this branch") : error)
    }
}

export async function adjust(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid item id")

        await loadOwnedItem(req, id)
        const { delta } = req.body as { delta: number }
        const item = await adjustStock(id, delta)
        res.json({ item })
    } catch (error) {
        next(error)
    }
}

export async function remove(req: Request, res: Response, next: NextFunction) {
    try {
        const id = Number(req.params.id)
        if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, "Invalid item id")

        await loadOwnedItem(req, id)
        await deleteItem(id)
        res.json({ ok: true })
    } catch (error) {
        next(error)
    }
}
