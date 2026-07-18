import { useEffect, useState } from "react"
import { api } from "@/lib/api"

// Walk-in queue — source of truth is the API's walkin_queue table.

export interface QueueEntry {
    id: number
    branchId: string
    /** "Walk-in" when no name was given. */
    customer: string
    service: string
    barber: string
    /** ISO datetime. */
    addedAt: string
}

/** Rough per-client service time used for estimated waits. */
export const WAIT_PER_CLIENT_MIN = 25

/**
 * Public per-branch waiting counts from GET /api/queue/summary, refreshed
 * every minute. Null until the first successful load (callers hide the UI).
 */
export function useQueueSummary(refreshMs = 60_000): Record<string, number> | null {
    const [waiting, setWaiting] = useState<Record<string, number> | null>(null)

    useEffect(() => {
        let cancelled = false
        const load = () => {
            api<{ waiting: Record<string, number> }>("/queue/summary")
                .then((response) => {
                    if (!cancelled) setWaiting(response.waiting)
                })
                .catch(() => {
                    // Keep the last value; stays hidden if nothing ever loaded.
                })
        }
        load()
        const timer = setInterval(load, refreshMs)
        return () => {
            cancelled = true
            clearInterval(timer)
        }
    }, [refreshMs])

    return waiting
}

interface ApiQueueEntry {
    id: number
    branchId: string
    customer: string
    service: string
    barber: string
    status: "waiting" | "seated" | "removed"
    addedAt: string
}

function fromApiQueueEntry(entry: ApiQueueEntry): QueueEntry {
    return {
        id: entry.id,
        branchId: entry.branchId,
        customer: entry.customer,
        service: entry.service,
        barber: entry.barber,
        addedAt: entry.addedAt,
    }
}

/** The signed-in manager's branch waiting queue, FIFO order. */
export async function fetchQueue(): Promise<QueueEntry[]> {
    const { entries } = await api<{ entries: ApiQueueEntry[] }>("/queue")
    return entries.map(fromApiQueueEntry)
}

export async function addToQueueApi(input: { customer: string; service: string; barber: string }): Promise<QueueEntry> {
    const { entry } = await api<{ entry: ApiQueueEntry }>("/queue", { method: "POST", body: input })
    return fromApiQueueEntry(entry)
}

export async function seatQueueEntryApi(id: number): Promise<QueueEntry> {
    const { entry } = await api<{ entry: ApiQueueEntry }>(`/queue/${id}/seat`, { method: "POST" })
    return fromApiQueueEntry(entry)
}

export async function removeQueueEntryApi(id: number): Promise<void> {
    await api(`/queue/${id}`, { method: "DELETE" })
}
