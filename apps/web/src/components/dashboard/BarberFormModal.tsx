import { useState } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { ApiRequestError } from "@/lib/api"
import { createBarberApi, updateBarberApi, type Barber } from "@/lib/staff"
import { BRANCHES } from "@/constants/branches"
import { useEscapeClose } from "@/lib/use-escape"

const inputClass =
    "mb-[22px] w-full rounded-[10px] border border-white/[0.13] bg-white/5 px-4 py-[13px] font-sans text-sm text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"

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
    onSaved: () => void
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
            if (barber) {
                await updateBarberApi(barber.id, { name: name.trim(), branchId: lockedBranchId ?? branchId })
            } else {
                await createBarberApi({ name: name.trim(), branchId: lockedBranchId ?? branchId })
            }
            onSaved()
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
                className="fixed inset-0 z-[1100] bg-black/70"
            />
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="fixed left-1/2 top-1/2 z-[1101] w-[min(480px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-[18px] border border-primary/25 bg-popover p-8 shadow-[0_32px_80px_rgba(0,0,0,0.6)]"
            >
                <div className="mb-1.5 flex items-center justify-between">
                    <h3 className="font-serif text-2xl text-foreground">{barber ? "Edit Barber" : "Add Barber"}</h3>
                    <button
                        title="Close"
                        aria-label="Close"
                        onClick={onClose}
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/5 text-[15px] leading-none text-muted-foreground hover:text-foreground"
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

                <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">NAME</p>
                <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. David Banda"
                    className={inputClass}
                />

                {!lockedBranchId && (
                    <>
                        <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">BRANCH</p>
                        <select
                            value={branchId}
                            onChange={(event) => setBranchId(event.target.value)}
                            className={`${inputClass} cursor-pointer`}
                        >
                            {BRANCHES.map((branch) => (
                                <option key={branch.id} value={branch.id}>
                                    {branch.name}
                                </option>
                            ))}
                        </select>
                    </>
                )}

                <div className="flex gap-3">
                    <button
                        onClick={onClose}
                        className="flex-1 cursor-pointer rounded-full border border-white/[0.13] bg-white/[0.04] p-4 font-sans text-[13px] font-bold tracking-[2px] text-muted-foreground hover:text-foreground"
                    >
                        CANCEL
                    </button>
                    <button
                        disabled={!canSubmit}
                        onClick={() => void submit()}
                        className={cn(
                            "flex-1 rounded-full border-none p-4 font-sans text-[13px] font-bold tracking-[2px] transition-all duration-200",
                            canSubmit
                                ? "cursor-pointer bg-primary text-primary-foreground hover:brightness-110 active:brightness-90"
                                : "cursor-not-allowed bg-white/[0.07] text-muted-foreground/60",
                        )}
                    >
                        {submitting ? "SAVING…" : barber ? "SAVE" : "ADD BARBER"}
                    </button>
                </div>
            </motion.div>
        </>
    )
}
