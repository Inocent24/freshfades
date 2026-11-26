import { api } from "@/lib/api"

// Owner-recorded business expenses — source of truth is the API's expenses table.

/** Mirrors EXPENSE_CATEGORIES in the API's expenses module. */
export const EXPENSE_CATEGORIES = [
    "Product Purchase",
    "Rent",
    "Electricity & Water",
    "Wages & Salaries",
    "Equipment",
    "Supplies",
    "Transport",
    "Other",
] as const

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]

export interface Expense {
    id: number
    branchId: string
    category: string
    description: string | null
    amount: number
    /** YYYY-MM-DD */
    expenseDate: string
    inventoryItemId: number | null
    productName: string | null
    quantity: number | null
    unitCost: number | null
    createdBy: string | null
    createdAt: string
}

export interface ExpenseSummary {
    total: number
    byCategory: { category: string; total: number }[]
}

export interface ExpenseFilters {
    branchId?: string
    from?: string
    to?: string
}

export interface CreateExpenseInput {
    branchId: string
    category: ExpenseCategory
    expenseDate: string
    description?: string
    amount?: number
    purchase?: {
        inventoryItemId?: number
        newProduct?: { name: string; category: string; price: number }
        quantity: number
        unitCost: number
    }
}

function queryString(filters: ExpenseFilters): string {
    const params = new URLSearchParams()
    if (filters.branchId) params.set("branchId", filters.branchId)
    if (filters.from) params.set("from", filters.from)
    if (filters.to) params.set("to", filters.to)
    const query = params.toString()
    return query ? `?${query}` : ""
}

export async function fetchExpenses(filters: ExpenseFilters = {}): Promise<Expense[]> {
    const { expenses } = await api<{ expenses: Expense[] }>(`/expenses${queryString(filters)}`)
    return expenses
}

export async function fetchExpenseSummary(filters: ExpenseFilters = {}): Promise<ExpenseSummary> {
    return api<ExpenseSummary>(`/expenses/summary${queryString(filters)}`)
}

export async function createExpense(input: CreateExpenseInput): Promise<Expense> {
    const { expense } = await api<{ expense: Expense }>("/expenses", { method: "POST", body: input })
    return expense
}

export async function deleteExpense(id: number): Promise<void> {
    await api(`/expenses/${id}`, { method: "DELETE" })
}
