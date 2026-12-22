import { useEffect, useState } from "react"
import { fetchAvailableSlots } from "@/lib/bookings"

/**
 * The free times for one branch, barber and day. Nothing is requested while any of them is missing
 * (pass an empty `date` for one that can't be booked). `onEmpty` is called when the answer has no times;
 * `loading` then stays on until the caller asks for another day, so "no times" never flashes. Keep it stable.
 */
export function useAvailableSlots({
    branchId,
    barber,
    date,
    onEmpty,
}: {
    branchId: string
    barber: string
    date: string
    onEmpty?: () => void
}): { slots: string[]; loading: boolean; error: Error | null } {
    const [slots, setSlots] = useState<string[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<Error | null>(null)

    const key = branchId && barber && date ? `${branchId}|${barber}|${date}` : null
    const [requestedFor, setRequestedFor] = useState<string | null>(null)
    if (requestedFor !== key) {
        setRequestedFor(key)
        if (key) {
            setLoading(true)
            setError(null)
        }
    }

    useEffect(() => {
        if (!branchId || !barber || !date) return
        let cancelled = false
        let movingOn = false
        fetchAvailableSlots({ branchId, barber, date })
            .then((result) => {
                if (cancelled) return
                if (result.length === 0 && onEmpty) {
                    movingOn = true
                    onEmpty()
                    return
                }
                setSlots(result)
            })
            .catch((err: unknown) => {
                if (cancelled) return
                setError(err instanceof Error ? err : new Error(String(err)))
            })
            .finally(() => {
                if (cancelled || movingOn) return
                setLoading(false)
            })
        return () => {
            cancelled = true
        }
    }, [branchId, barber, date, onEmpty])

    return { slots, loading, error }
}
