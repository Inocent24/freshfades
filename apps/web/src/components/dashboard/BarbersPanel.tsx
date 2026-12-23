import { useEffect, useRef, useState } from "react"
import { Modal, Skeleton } from "@/components/dashboard/primitives"
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog"
import { Button } from "@/components/ui/button"
import { BarbersTable } from "@/components/dashboard/BarbersTable"
import { BarberFormModal } from "@/components/dashboard/BarberFormModal"
import { BRANCHES } from "@/constants/branches"
import { ApiRequestError } from "@/lib/api"
import { toast } from "@/lib/toast"
import { formatBookingDay } from "@/lib/bookings"
import { deleteBarberApi, fetchBarbers, type Barber, type CustomerToCall } from "@/lib/staff"

/**
 * Barber management. The manager passes their `branchId`: they see and edit only that branch's barbers (new ones are
 * locked to it). The owner leaves it out and manages one list of every branch's barbers.
 */
export function BarbersPanel({ branchId }: { branchId?: string }) {
    const branch = BRANCHES.find((b) => b.id === branchId)
    const [barbers, setBarbers] = useState<Barber[]>([])
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [editTarget, setEditTarget] = useState<Barber | null>(null)
    const [removeTarget, setRemoveTarget] = useState<Barber | null>(null)
    const [toCall, setToCall] = useState<CustomerToCall[]>([])
    const removing = useRef(new Set<string>())

    const refetch = () => {
        const request =
            branchId === undefined
                ? Promise.all(BRANCHES.map((b) => fetchBarbers(b.id))).then((results) => results.flat())
                : fetchBarbers(branchId)
        request
            .then(setBarbers)
            .catch((error: unknown) => {
                toast.error(error instanceof ApiRequestError ? error.message : "Could not load barbers.")
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        refetch()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [branchId])

    const remove = async (barber: Barber) => {
        setRemoveTarget(null)
        if (removing.current.has(barber.id)) return
        removing.current.add(barber.id)
        try {
            const bookings = await deleteBarberApi(barber.id)
            const { moved } = bookings
            toast.success(
                moved > 0
                    ? `Barber removed. ${moved} ${moved === 1 ? "booking" : "bookings"} changed to Any Available.`
                    : "Barber removed",
            )
            setToCall(bookings.toCall)
            refetch()
        } catch (error) {
            toast.error(error instanceof ApiRequestError ? error.message : "Could not remove the barber.")
        } finally {
            removing.current.delete(barber.id)
        }
    }

    return (
        <div>
            <div className="mb-[18px] flex items-center justify-between">
                <div>
                    <h2 className="font-sans text-base font-bold text-foreground">Barbers</h2>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">
                        {branch ? `Manage barbers at ${branch.name}` : "Manage barbers across all branches"}
                    </p>
                </div>
                <Button className="max-md:min-h-11" variant="default" onClick={() => setShowForm(true)}>
                    Add Barber
                </Button>
            </div>

            {loading ? (
                <div className="space-y-2.5">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <Skeleton key={index} className="h-12 w-full" />
                    ))}
                </div>
            ) : (
                <BarbersTable
                    title={branch ? branch.name : "All barbers"}
                    barbers={barbers}
                    onEdit={setEditTarget}
                    onDelete={setRemoveTarget}
                />
            )}

            {showForm && (
                <BarberFormModal
                    lockedBranchId={branchId}
                    onClose={() => setShowForm(false)}
                    onSaved={() => {
                        toast.success("Barber added")
                        refetch()
                    }}
                />
            )}

            {editTarget && (
                <BarberFormModal
                    barber={editTarget}
                    lockedBranchId={branchId}
                    onClose={() => setEditTarget(null)}
                    onSaved={(bookings) => {
                        toast.success("Barber updated")
                        setToCall(bookings.toCall)
                        refetch()
                    }}
                />
            )}

            {removeTarget && (
                <ConfirmDialog
                    title={`Remove ${removeTarget.name}?`}
                    message="Customers can no longer book them. Any upcoming bookings they have will change to Any Available, and customers keep the same time."
                    confirmLabel="Remove"
                    destructive
                    onConfirm={() => void remove(removeTarget)}
                    onCancel={() => setRemoveTarget(null)}
                />
            )}

            {toCall.length > 0 && (
                <Modal title="Customers to call" onClose={() => setToCall([])}>
                    <p className="text-[13px] leading-relaxed text-muted-foreground">
                        There are now more bookings than barbers at these times. Please call these customers to agree a new
                        time.
                    </p>
                    <ul className="mt-4 max-h-[50vh] divide-y divide-border overflow-y-auto">
                        {toCall.map((call) => (
                            <li key={call.id} className="py-2.5">
                                <p className="break-words text-[13px] font-semibold text-foreground">{call.customerName}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground">
                                    {formatBookingDay(call.bookingDate)}, {call.timeSlot}
                                </p>
                                {call.customerPhone ? (
                                    <a href={`tel:${call.customerPhone}`} className="text-xs font-semibold text-primary underline max-md:inline-flex max-md:min-h-11 max-md:items-center">
                                        {call.customerPhone}
                                    </a>
                                ) : (
                                    <p className="text-xs text-muted-foreground">No phone number</p>
                                )}
                            </li>
                        ))}
                    </ul>
                    <div className="mt-5 flex justify-end">
                        <Button className="max-md:min-h-11" onClick={() => setToCall([])}>Done</Button>
                    </div>
                </Modal>
            )}
        </div>
    )
}
