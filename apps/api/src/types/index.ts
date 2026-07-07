export type Role = "owner" | "manager"

/** Public shape of a user, as returned by the API. */
export interface AuthUser {
    id: number
    username: string
    role: Role
    branchId: string | null
    email: string | null
    mustChangePassword: boolean
}

/** Claims carried in the JWT. */
export interface AuthTokenPayload {
    sub: number
    username: string
    role: Role
    branchId: string | null
}

declare global {
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace Express {
        interface Request {
            /** Set by the requireAuth middleware. */
            user?: AuthTokenPayload
        }
    }
}
