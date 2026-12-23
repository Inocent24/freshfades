import { useState } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { ApiRequestError } from "@/lib/api"
import { createBarberApi, updateBarberApi, NO_RELEASED_BOOKINGS, type Barber, type ReleasedBookings } from "@/lib/staff"
import { BRANCHES } from "@/constants/branches"
import { useEscapeClose } from "@/lib/use-escape"

const inputClass =
    "mb-[22px] w-full rounded-[10px] border border-input bg-white/70 px-4 py-[13px] font-sans text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"

export function BarberFormModal({
    barber,
    lockedBranchId,
    onClose,
    onSaved,
}: {
    /** When present, the modal edits this barber (PATCH); otherwise it creates a new one (POST). */
    barber?: Barber
    /** Manager use: branch is fixed and the dropdown is hidden. */
    lockedBranchId?: string
    onClose: () => void
    onSaved: (bookings: ReleasedBookings) => void
}) {
    useEscapeClose(onClose)
    const [name, setName] = useState(barber?.name ?? "")
    const [branchId, setBranchId] = useState(barber?.branchId ?? lockedBranchId ?? BRANCHES[0].id)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const nameOk = name.trim().length > 0
    const canSubmit = nameOk && !submitting

    const submit = async () => {
        if (!canSubmit) return
        setSubmitting(true)
        setError(null)
        try {
            let bookings = NO_RELEASED_BOOKINGS
            if (barber) {
                ;({ bookings } = await updateBarberApi(barber.id, { name: name.trim(), branchId: lockedBranchId ?? branchId }))
            } else {
                await createBarberApi({ name: name.trim(), branchId: lockedBranchId ?? branchId })
            }
            onSaved(bookings)
            onClose()
        } catch (err) {
            setError(err instanceof ApiRequestError ? err.message : "Something went wrong — try again.")
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={onClose}
                className="fixed inset-0 z-[1100] bg-black/60"
            />
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="fixed left-1/2 top-1/2 z-[1101] w-[min(480px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-popover p-8 neu-raised"
            >
                <div className="mb-1.5 flex items-center justify-between">
                    <h2 className="font-sans text-2xl text-foreground">{barber ? "Edit barber" : "Add barber"}</h2>
                    <button
                        title="Close"
                        aria-label="Close"
                        onClick={onClose}
                        className="neu-btn flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl text-[15px] leading-none text-muted-foreground hover:text-foreground max-md:min-w-11"
                    >
                        ✕
                    </button>
                </div>
                <p className="mb-6 text-[13px] text-muted-foreground">
                    {barber ? "Update this barber's details." : "Add a new barber to the roster."}
                </p>

                {error && (
                    <div className="mb-5 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-3">
                        <p className="text-[13px] font-medium text-destructive">{error}</p>
                    </div>
                )}

                <p className="mb-2.5 text-xs font-medium text-primary">Name</p>
                <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. David Banda"
                    className={inputClass}
                />

                {!lockedBranchId && (
                    <>
                        <p className="mb-2.5 text-xs font-medium text-primary">Branch</p>
                        <select aria-label="Branch"
                            value={branchId}
                            onChange={(event) => setBranchId(event.target.value)}
                            className={cn(inputClass, "cursor-pointer")}
                        >
                            {BRANCHES.map((branch) => (
                                <option key={branch.id} value={branch.id}>
                                    {branch.name}
                                </option>
                            ))}
                        </select>
                        {barber && branchId !== barber.branchId && (
                            <p className="-mt-4 mb-[22px] text-xs text-muted-foreground">
                                Their upcoming bookings at {BRANCHES.find((b) => b.id === barber.branchId)?.name ?? barber.branchId} will change to Any Available.
                            </p>
                        )}
                    </>
                )}

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="neu-btn flex-1 cursor-pointer rounded-xl p-4 font-sans text-[13px] font-bold text-muted-foreground hover:text-foreground"
                    >
                        Cancel
                    </button>
                    <button
                        disabled={!canSubmit}
                        onClick={() => void submit()}
                        className={cn(
                            "flex-1 rounded-xl border-none p-4 font-sans text-[13px] font-bold transition-all duration-200",
                            canSubmit
                                ? "neu-btn-primary cursor-pointer"
                                : "cursor-not-allowed bg-muted text-muted-foreground",
                        )}
                    >
                        {submitting ? "Saving…" : barber ? "Save" : "Add barber"}
                    </button>
                </div>
            </motion.div>
        </>
    )
}
