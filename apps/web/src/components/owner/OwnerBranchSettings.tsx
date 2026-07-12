import { useEffect, useState } from "react"
import { Card } from "@/components/dashboard/primitives"
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog"
import { formatMk } from "@/components/dashboard/dashboard-data"
import { ApiRequestError } from "@/lib/api"
import { toast } from "@/lib/toast"
import { fetchBranchSettings, updateBranchSettings, type BranchSettings } from "@/lib/settings"

const inputClass =
    "w-full rounded-md border border-border bg-card px-2.5 py-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"

export function OwnerBranchSettings({ branchId, branchName }: { branchId: string; branchName: string }) {
    const [settings, setSettings] = useState<BranchSettings | null>(null)
    const [inputValue, setInputValue] = useState("")
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [confirmRemove, setConfirmRemove] = useState(false)

    useEffect(() => {
        fetchBranchSettings(branchId)
            .then((result) => {
                setSettings(result)
                setInputValue(result.dailyRevenueTarget !== null ? String(result.dailyRevenueTarget) : "")
            })
            .catch((err: unknown) => setError(err instanceof ApiRequestError ? err.message : "Could not load branch settings."))
    }, [branchId])

    const save = async (value: number | null) => {
        setSaving(true)
        setError(null)
        try {
            const updated = await updateBranchSettings(branchId, value)
            setSettings(updated)
            setInputValue(updated.dailyRevenueTarget !== null ? String(updated.dailyRevenueTarget) : "")
            return true
        } catch (err) {
            setError(err instanceof ApiRequestError ? err.message : "Could not update the daily target.")
            return false
        } finally {
            setSaving(false)
        }
    }

    const handleSave = () => {
        const parsed = Number(inputValue)
        if (!inputValue.trim() || !Number.isFinite(parsed) || parsed <= 0) {
            setError("Enter a target amount greater than 0.")
            return
        }
        void save(Math.round(parsed))
    }

    const confirmRemoveTarget = async () => {
        const ok = await save(null)
        setConfirmRemove(false)
        if (ok) toast.success("Target removed")
    }

    const loading = settings === null && !error

    return (
        <div>
            <Card className="max-w-md overflow-hidden">
                <div className="border-b border-border px-[22px] py-[18px]">
                    <h3 className="font-sans text-sm font-bold text-foreground">Daily Revenue Target — {branchName}</h3>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                        Sets the target shown on this branch's manager overview.
                    </p>
                </div>

                <div className="px-[22px] py-5">
                    {loading ? (
                        <p className="text-[13px] text-muted-foreground">Loading branch settings…</p>
                    ) : (
                        <>
                            <div className="mb-4">
                                <p className="mb-[5px] text-[10px] font-semibold text-muted-foreground">CURRENT TARGET</p>
                                <p className="font-serif text-xl font-bold tabular-nums text-foreground">
                                    {settings?.dailyRevenueTarget !== null && settings?.dailyRevenueTarget !== undefined
                                        ? formatMk(settings.dailyRevenueTarget)
                                        : "No target set"}
                                </p>
                            </div>

                            <div className="mb-3">
                                <p className="mb-[5px] text-[10px] font-semibold text-muted-foreground">SET TARGET (MK)</p>
                                <input
                                    type="number"
                                    min={1}
                                    value={inputValue}
                                    onChange={(e) => setInputValue(e.target.value)}
                                    placeholder="e.g. 150000"
                                    className={inputClass}
                                />
                            </div>

                            {error && <p className="mb-3 text-[12px] font-medium text-red-600">{error}</p>}

                            <div className="flex gap-2">
                                <button
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="cursor-pointer whitespace-nowrap rounded-md border-none bg-foreground px-[18px] py-[9px] text-[11px] font-bold text-primary disabled:opacity-50"
                                >
                                    {saving ? "SAVING…" : "SAVE"}
                                </button>
                                {settings?.dailyRevenueTarget !== null && (
                                    <button
                                        onClick={() => setConfirmRemove(true)}
                                        disabled={saving}
                                        className="cursor-pointer whitespace-nowrap rounded-md border border-border bg-transparent px-[18px] py-[9px] text-[11px] font-semibold text-muted-foreground disabled:opacity-50"
                                    >
                                        REMOVE TARGET
                                    </button>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </Card>

            {confirmRemove && (
                <ConfirmDialog
                    title="Remove daily target?"
                    message="This removes the daily revenue target from this branch's manager overview. You can set a new one anytime."
                    confirmLabel="Remove"
                    destructive
                    onConfirm={() => void confirmRemoveTarget()}
                    onCancel={() => setConfirmRemove(false)}
                />
            )}
        </div>
    )
}
