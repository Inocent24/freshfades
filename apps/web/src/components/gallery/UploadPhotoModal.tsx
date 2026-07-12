import { useState } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { ApiRequestError } from "@/lib/api"
import { uploadGalleryPhoto } from "@/lib/gallery"
import { BRANCHES } from "@/constants/branches"
import type { GalleryCategory } from "@/constants/gallery"

const MAX_FILE_BYTES = 5 * 1024 * 1024

const CATEGORY_OPTIONS: { value: GalleryCategory; label: string }[] = [
    { value: "fades", label: "Fades" },
    { value: "designs", label: "Designs" },
    { value: "before-after", label: "Before & After" },
]

export function UploadPhotoModal({
    onClose,
    onUploaded,
}: {
    onClose: () => void
    onUploaded: () => void
}) {
    const role = localStorage.getItem("ff_role")
    const managerBranchId = localStorage.getItem("ff_branch")
    const managerBranch = BRANCHES.find((branch) => branch.id === managerBranchId)

    const [file, setFile] = useState<File | null>(null)
    const [fileError, setFileError] = useState<string | null>(null)
    const [category, setCategory] = useState<GalleryCategory | "">("")
    const [caption, setCaption] = useState("")
    const [branchId, setBranchId] = useState(role === "MANAGER" ? (managerBranchId ?? "") : "")
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const canSubmit = file !== null && category !== "" && !submitting

    const onFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const selected = event.target.files?.[0] ?? null
        setFileError(null)
        if (!selected) {
            setFile(null)
            return
        }
        if (selected.size > MAX_FILE_BYTES) {
            setFileError("That image is larger than 5MB — please choose a smaller file.")
            setFile(null)
            return
        }
        setFile(selected)
    }

    const submit = async () => {
        if (!file || category === "" || submitting) return
        setSubmitting(true)
        setError(null)
        try {
            await uploadGalleryPhoto({
                image: file,
                category,
                caption: caption.trim() || undefined,
                branchId: role === "OWNER" ? (branchId || undefined) : undefined,
            })
            onUploaded()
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
                    <h3 className="font-serif text-2xl text-foreground">Upload Photo</h3>
                    <button
                        title="Close"
                        aria-label="Close"
                        onClick={onClose}
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/5 text-[15px] leading-none text-muted-foreground hover:text-foreground"
                    >
                        ✕
                    </button>
                </div>
                <p className="mb-6 text-[13px] text-muted-foreground">Add a new photo to the portfolio gallery.</p>

                {error && (
                    <div className="mb-5 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-3">
                        <p className="text-[13px] font-medium text-destructive">{error}</p>
                    </div>
                )}

                <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">PHOTO</p>
                <label className="mb-[22px] flex cursor-pointer items-center justify-between gap-3 rounded-[10px] border border-white/[0.13] bg-white/5 px-4 py-[13px] font-sans text-sm text-muted-foreground hover:border-primary">
                    <span className="truncate text-foreground">{file ? file.name : "Choose an image…"}</span>
                    <span className="shrink-0 rounded-full bg-primary/15 px-3 py-1 text-[10px] font-bold tracking-[1px] text-primary">
                        BROWSE
                    </span>
                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={onFileChange}
                        className="hidden"
                    />
                </label>
                {fileError && <p className="-mt-4 mb-[22px] text-xs text-destructive">{fileError}</p>}

                <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">CATEGORY</p>
                <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value as GalleryCategory)}
                    className="mb-[22px] w-full rounded-[10px] border border-white/[0.13] bg-white/5 px-4 py-[13px] font-sans text-sm text-foreground outline-none focus:border-primary"
                >
                    <option value="" disabled>
                        Select a category…
                    </option>
                    {CATEGORY_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>

                <div className="mb-2.5 flex items-center justify-between">
                    <p className="text-[10px] font-semibold tracking-[2px] text-primary">CAPTION (OPTIONAL)</p>
                    <p className="text-[11px] text-muted-foreground/60">{caption.length}/100</p>
                </div>
                <input
                    value={caption}
                    onChange={(event) => setCaption(event.target.value)}
                    maxLength={100}
                    placeholder="e.g. Waves Fade + Design"
                    className="mb-[22px] w-full rounded-[10px] border border-white/[0.13] bg-white/5 px-4 py-[13px] font-sans text-sm text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"
                />

                <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">BRANCH</p>
                {role === "MANAGER" ? (
                    <div className="mb-6 w-full cursor-not-allowed rounded-[10px] border border-white/[0.13] bg-white/[0.03] px-4 py-[13px] font-sans text-sm text-muted-foreground">
                        {managerBranch?.name ?? "Your branch"}
                    </div>
                ) : (
                    <select
                        value={branchId}
                        onChange={(event) => setBranchId(event.target.value)}
                        className="mb-6 w-full rounded-[10px] border border-white/[0.13] bg-white/5 px-4 py-[13px] font-sans text-sm text-foreground outline-none focus:border-primary"
                    >
                        <option value="">No specific branch / General</option>
                        {BRANCHES.map((branch) => (
                            <option key={branch.id} value={branch.id}>
                                {branch.name}
                            </option>
                        ))}
                    </select>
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
                        {submitting ? "UPLOADING…" : "UPLOAD"}
                    </button>
                </div>
            </motion.div>
        </>
    )
}
