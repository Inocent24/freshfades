import { useCallback, useRef, useState } from "react"

const PREFIX = "ff_draft:"

/** Whether a stored value still looks like `initial`. Lists in drafts hold strings only. */
function sameShape(value: unknown, initial: unknown): boolean {
    if (Array.isArray(initial)) return Array.isArray(value) && value.every((item) => typeof item === "string")
    if (typeof initial !== "object" || initial === null) return typeof value === typeof initial
    if (typeof value !== "object" || value === null) return false
    const record = value as Record<string, unknown>
    return Object.entries(initial).every(([name, part]) => sameShape(record[name], part))
}

function read<T>(key: string, initial: T): T {
    try {
        const raw = sessionStorage.getItem(PREFIX + key)
        if (raw === null) return initial
        const stored: unknown = JSON.parse(raw)
        return sameShape(stored, initial) ? (stored as T) : initial
    } catch {
        return initial
    }
}

/**
 * Form state that survives view changes and refresh. Returns the value, its setter, and `clear`, which drops the
 * stored copy and leaves the screen as it is, and `restore`, which stores the value on screen again (for when saving
 * failed after `clear`). Pass a constant as `initial`.
 */
export function useDraft<T>(key: string, initial: T): [T, (value: T | ((prev: T) => T)) => void, () => void, () => void] {
    const [state, setState] = useState(() => ({ key, value: read(key, initial) }))
    if (state.key !== key) setState({ key, value: read(key, initial) })
    const latest = useRef(state)

    // Stores at once rather than on render, so `clear` called straight afterwards always wins.
    const set = useCallback(
        (next: T | ((prev: T) => T)) => {
            const prev = latest.current.key === key ? latest.current.value : read(key, initial)
            const value = typeof next === "function" ? (next as (prev: T) => T)(prev) : next
            latest.current = { key, value }
            try {
                sessionStorage.setItem(PREFIX + key, JSON.stringify(value))
            } catch {
                // Storage unavailable: the value is still kept on screen.
            }
            setState({ key, value })
        },
        [key, initial],
    )

    const clear = useCallback(() => {
        try {
            sessionStorage.removeItem(PREFIX + key)
        } catch {
            // Storage unavailable: nothing was stored.
        }
    }, [key])

    const restore = useCallback(() => set((current) => current), [set])

    return [state.value, set, clear, restore]
}

export function clearAllDrafts() {
    try {
        Object.keys(sessionStorage)
            .filter((key) => key.startsWith(PREFIX))
            .forEach((key) => sessionStorage.removeItem(key))
    } catch {
        // Storage unavailable: nothing was stored.
    }
}
