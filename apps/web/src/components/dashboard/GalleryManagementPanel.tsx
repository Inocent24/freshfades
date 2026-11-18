import { useEffect, useState } from "react"
import { Badge, Card, Skeleton, type BadgeTone } from "@/components/dashboard/primitives"
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog"
import { EmptyState } from "@/components/dashboard/table"
import { Button } from "@/components/ui/button"
import { UploadPhotoModal } from "@/components/gallery/UploadPhotoModal"
import { assetUrl, ApiRequestError } from "@/lib/api"
import { toast } from "@/lib/toast"
import { deleteGalleryPhoto, fetchGalleryPhotos, type GalleryPhoto } from "@/lib/gallery"

const CATEGORY_LABELS: Record<GalleryPhoto["category"], string> = {
    fades: "Fades",
    designs: "Designs",
    "before-after": "Before & After",
}

const CATEGORY_TONES: Record<GalleryPhoto["category"], BadgeTone> = {
    fades: "gold",
    designs: "blue",
    "before-after": "amber",
}

function GalleryCardSkeleton() {
    return (
        <div>
            <Skeleton className="aspect-square w-full rounded-lg" />
            <Skeleton className="mt-2 h-3 w-2/3 rounded-[3px]" />
            <Skeleton className="mt-1.5 h-2.5 w-1/2 rounded-[3px]" />
        </div>
    )
}

/** `branchId` is set for manager dashboards (they may only delete their own branch's uploads); omit for the owner. */
export function GalleryManagementPanel({ branchId }: { branchId?: string }) {
    const [photos, setPhotos] = useState<GalleryPhoto[]>([])
    const [loading, setLoading] = useState(true)
    const [showUpload, setShowUpload] = useState(false)
    const [deleteTarget, setDeleteTarget] = useState<GalleryPhoto | null>(null)

    const refetch = () => {
        fetchGalleryPhotos()
            .then(setPhotos)
            .catch((error: unknown) => {
                toast.error(error instanceof ApiRequestError ? error.message : "Could not load gallery photos.")
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        refetch()
    }, [])

    const confirmDelete = async () => {
        if (!deleteTarget) return
        try {
            await deleteGalleryPhoto(deleteTarget.id)
            toast.success("Photo deleted")
            setDeleteTarget(null)
            refetch()
        } catch (error) {
            toast.error(error instanceof ApiRequestError ? error.message : "Could not delete the photo.")
        }
    }

    return (
        <div>
            <div className="mb-[18px] flex items-center justify-between">
                <div>
                    <h2 className="font-sans text-base font-bold text-foreground">Gallery management</h2>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">
                        Upload and manage photos for the public gallery
                    </p>
                </div>
                <Button variant="default" onClick={() => setShowUpload(true)}>
                    Upload Photo
                </Button>
            </div>

            <Card className="p-5">
                {loading ? (
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                        {Array.from({ length: 8 }).map((_, index) => (
                            <GalleryCardSkeleton key={index} />
                        ))}
                    </div>
                ) : photos.length === 0 ? (
                    <EmptyState message="No gallery photos yet. Upload your first photo to get started." />
                ) : (
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                        {photos.map((photo) => {
                            const uploadedOn = new Date(photo.createdAt).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                            })
                            return (
                                <div key={photo.id} className="group relative">
                                    {photo.category === "before-after" && photo.afterUrl ? (
                                        <div className="flex aspect-square w-full overflow-hidden rounded-lg">
                                            <div className="relative h-full w-1/2">
                                                <img
                                                    src={assetUrl(photo.url)}
                                                    alt={photo.caption ? `${photo.caption} — before` : "Before"}
                                                    className="h-full w-full object-cover"
                                                />
                                                <span className="absolute bottom-1 left-1 rounded bg-black/50 px-1.5 py-0.5 text-[11px] font-bold text-white/80">
                                                    Before
                                                </span>
                                            </div>
                                            <div className="relative h-full w-1/2">
                                                <img
                                                    src={assetUrl(photo.afterUrl)}
                                                    alt={photo.caption ? `${photo.caption} — after` : "After"}
                                                    className="h-full w-full object-cover"
                                                />
                                                <span className="absolute bottom-1 right-1 rounded bg-black/50 px-1.5 py-0.5 text-[11px] font-bold text-white/80">
                                                    After
                                                </span>
                                            </div>
                                        </div>
                                    ) : (
                                        <img
                                            src={assetUrl(photo.url)}
                                            alt={photo.caption ?? CATEGORY_LABELS[photo.category]}
                                            className="aspect-square w-full rounded-lg object-cover"
                                        />
                                    )}
                                    {(branchId === undefined || photo.uploaderBranchId === branchId) && (
                                    <button
                                        onClick={() => setDeleteTarget(photo)}
                                        title="Delete photo"
                                        aria-label="Delete photo"
                                        className="absolute right-1.5 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-none bg-black/50 text-sm leading-none text-white/80 transition-colors hover:bg-black/70 hover:text-destructive"
                                    >
                                        ×
                                    </button>
                                    )}
                                    {!(photo.category === "before-after" && photo.afterUrl) && (
                                        <div className="mt-2 flex items-center gap-1.5">
                                            <Badge tone={CATEGORY_TONES[photo.category]}>{CATEGORY_LABELS[photo.category]}</Badge>
                                        </div>
                                    )}
                                    <p className="mt-1.5 text-[11px] text-muted-foreground">{uploadedOn}</p>
                                </div>
                            )
                        })}
                    </div>
                )}
            </Card>

            {showUpload && (
                <UploadPhotoModal
                    onClose={() => setShowUpload(false)}
                    onUploaded={() => {
                        toast.success("Photo uploaded")
                        refetch()
                    }}
                />
            )}

            {deleteTarget && (
                <ConfirmDialog
                    title="Delete photo?"
                    message="This photo will be permanently removed from the gallery."
                    confirmLabel="Delete"
                    destructive
                    onConfirm={() => void confirmDelete()}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}
        </div>
    )
}
