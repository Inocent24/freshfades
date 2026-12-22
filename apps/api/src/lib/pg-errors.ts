/** True when the error is a Postgres unique-violation. */
export function isUniqueViolation(error: unknown): boolean {
    return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505"
}
