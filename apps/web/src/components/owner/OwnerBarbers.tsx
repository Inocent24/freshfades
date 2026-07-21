import { useEffect, useState } from "react"
import { Skeleton } from "@/components/dashboard/primitives"
import { Button } from "@/components/ui/button"
import { BarbersTable } from "@/components/dashboard/BarbersTable"
import { BarberFormModal } from "@/components/dashboard/BarberFormModal"
import { BRANCHES } from "@/constants/branches"
import { ApiRequestError } from "@/lib/api"
import { toast } from "@/lib/toast"
import { deleteBarberApi, fetchBarbers, type Barber } from "@/lib/staff"

export function OwnerBarbers() {
    const [barbers, setBarbers] = useState<Barber[]>([])
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [editTarget, setEditTarget] = useState<Barber | null>(null)

    const refetch = () => {
        Promise.all(BRANCHES.map((branch) => fetchBarbers(branch.id)))
            .then((results) => setBarbers(results.flat()))
            .catch((error: unknown) => {
                toast.error(error instanceof ApiRequestError ? error.message : "Could not load barbers.")
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        refetch()
    }, [])

    const remove = async (barber: Barber) => {
        if (!confirm(`Remove ${barber.name}? This can't be undone from here.`)) return
        try {
            await deleteBarberApi(barber.id)
            toast.success("Barber removed")
            refetch()
        } catch (error) {
            toast.error(error instanceof ApiRequestError ? error.message : "Could not remove the barber.")
        }
    }

    return (
        <div>
            <div className="mb-[18px] flex items-center justify-between">
                <div>
                    <h2 className="font-serif text-base font-bold text-foreground">Barbers</h2>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">Manage barbers across all branches</p>
                </div>
                <Button variant="default" onClick={() => setShowForm(true)}>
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
                    title="All Barbers"
                    barbers={barbers}
                    onEdit={setEditTarget}
                    onDelete={(barber) => void remove(barber)}
                />
            )}

            {showForm && (
                <BarberFormModal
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
                    onClose={() => setEditTarget(null)}
                    onSaved={() => {
                        toast.success("Barber updated")
                        refetch()
                    }}
                />
            )}
        </div>
    )
}
