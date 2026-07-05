// Walk-in queue per branch (ff_queue_<branchId>) in localStorage.

export interface QueueEntry {
    id: string
    /** "Walk-in" when no name was given. */
    customer: string
    service: string
    barber: string
    /** ISO datetime. */
    addedAt: string
}

/** Rough per-client service time used for estimated waits. */
export const WAIT_PER_CLIENT_MIN = 25

const storageKey = (branchId: string) => `ff_queue_${branchId}`

export function loadQueue(branchId: string): QueueEntry[] {
    try {
        const saved = localStorage.getItem(storageKey(branchId))
        if (saved) return JSON.parse(saved) as QueueEntry[]
    } catch {
        // corrupt data — start fresh
    }
    return []
}

export function saveQueue(branchId: string, queue: QueueEntry[]) {
    localStorage.setItem(storageKey(branchId), JSON.stringify(queue))
}
