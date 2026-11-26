import { api } from "@/lib/api"

// Owner-only user management — source of truth is the API's users table.

export interface ManagedUser {
    id: number
    username: string
    email: string | null
    role: "owner" | "manager"
    branchId: string | null
    isActive: boolean
    mustChangePassword: boolean
    lastLoginAt: string | null
    createdAt: string
}

export interface CreateUserResult {
    user: ManagedUser
    emailSent: boolean
    /** Only present when the invite email could not be sent. */
    inviteUrl?: string
    /** Only present when the reset email could not be sent. */
    resetUrl?: string
}

export async function fetchUsers(): Promise<ManagedUser[]> {
    const { users } = await api<{ users: ManagedUser[] }>("/users")
    return users
}

export async function createUser(payload: {
    username: string
    email: string
    role: "owner" | "manager"
    branchId?: string
}): Promise<CreateUserResult> {
    return api<CreateUserResult>("/users", { method: "POST", body: payload })
}

export async function updateUser(
    id: number,
    payload: { email?: string; branchId?: string | null; isActive?: boolean },
): Promise<ManagedUser> {
    const { user } = await api<{ user: ManagedUser }>(`/users/${id}`, { method: "PATCH", body: payload })
    return user
}

export async function resetUserPassword(id: number): Promise<CreateUserResult> {
    return api<CreateUserResult>(`/users/${id}/reset-password`, { method: "PATCH" })
}
