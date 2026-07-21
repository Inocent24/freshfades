import { useEffect, useState } from "react"
import { Skeleton } from "@/components/dashboard/primitives"
import { Button } from "@/components/ui/button"
import { BarbersTable } from "@/components/dashboard/BarbersTable"
import { BarberFormModal } from "@/components/dashboard/BarberFormModal"
import { BRANCHES, type Branch } from "@/constants/branches"
import { ApiRequestError } from "@/lib/api"
import { toast } from "@/lib/toast"
import { deleteBarberApi, fetchActiveBarbersForBranch, fetchBarbers, type Barber } from "@/lib/staff"

export function ManagerBarbers({ branch }: { branch: Branch }) {
    const [ownBarbers, setOwnBarbers] = useState<Barber[]>([])
    const [otherBarbers, setOtherBarbers] = useState<Record<string, Barber[]>>({})
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [editTarget, setEditTarget] = useState<Barber | null>(null)

    const otherBranches = BRANCHES.filter((b) => b.id !== branch.id)

    const refetch = () => {
        Promise.all([
            fetchBarbers(branch.id),
            Promise.all(otherBranches.map((b) => fetchActiveBarbersForBranch(b.id))),
        ])
            .then(([own, others]) => {
                setOwnBarbers(own)
                const map: Record<string, Barber[]> = {}
                otherBranches.forEach((b, index) => {
                    map[b.id] = others[index]
                })
                setOtherBarbers(map)
            })
            .catch((error: unknown) => {
                toast.error(error instanceof ApiRequestError ? error.message : "Could not load barbers.")
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        refetch()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [branch.id])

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
                    <p className="mt-0.5 text-[13px] text-muted-foreground">Manage barbers at {branch.name}</p>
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
                <>
                    <BarbersTable
                        title={branch.name}
                        barbers={ownBarbers}
                        onEdit={setEditTarget}
                        onDelete={(barber) => void remove(barber)}
                    />
                    {otherBranches.map((b) => (
                        <BarbersTable
                            key={b.id}
                            title={`${b.name} (view only)`}
                            barbers={otherBarbers[b.id] ?? []}
                            readOnly
                            emptyMessage="No active barbers."
                        />
                    ))}
                </>
            )}

            {showForm && (
                <BarberFormModal
                    lockedBranchId={branch.id}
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
                    lockedBranchId={branch.id}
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
