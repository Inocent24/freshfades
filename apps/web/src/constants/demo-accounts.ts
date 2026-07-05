export type StaffRole = "OWNER" | "MANAGER"

export interface DemoAccount {
    user: string
    pass: string
    role: StaffRole
    label: string
    /** Branch id from BRANCHES; null = all branches (owner). */
    branchId: string | null
}

/** Placeholder credentials until real auth is wired. */
export const DEMO_ACCOUNTS: DemoAccount[] = [
    { user: "owner", pass: "owner123", role: "OWNER", label: "Owner Account", branchId: null },
    { user: "mgr-kamuzu", pass: "mgr123", role: "MANAGER", label: "Manager — Kamuzu Road", branchId: "salima-kamuzu" },
    { user: "mgr-market", pass: "mgr123", role: "MANAGER", label: "Manager — Market Branch", branchId: "salima-market" },
    { user: "mgr-mulanje", pass: "mgr123", role: "MANAGER", label: "Manager — Mulanje", branchId: "mulanje" },
]
