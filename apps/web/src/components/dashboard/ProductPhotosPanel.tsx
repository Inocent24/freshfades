import { useEffect, useState } from "react"
import { Badge, Card, Skeleton } from "@/components/dashboard/primitives"
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog"
import { EmptyState } from "@/components/dashboard/table"
import { Button } from "@/components/ui/button"
import { UploadProductPhotoModal } from "@/components/dashboard/UploadProductPhotoModal"
import { assetUrl, ApiRequestError } from "@/lib/api"
import { toast } from "@/lib/toast"
import { deleteServicePhoto, fetchServicePhotos, type ServicePhoto } from "@/lib/servicePhotos"
import { BRANCHES } from "@/constants/branches"

function ServicePhotoCardSkeleton() {
    return (
        <div>
            <Skeleton className="aspect-square w-full rounded-lg" />
            <Skeleton className="mt-2 h-3 w-2/3 rounded-[3px]" />
            <Skeleton className="mt-1.5 h-2.5 w-1/2 rounded-[3px]" />
        </div>
    )
}

export function ProductPhotosPanel() {
    const role = localStorage.getItem("ff_role")
    const managerBranchId = localStorage.getItem("ff_branch")

    const [photos, setPhotos] = useState<ServicePhoto[]>([])
    const [loading, setLoading] = useState(true)
    const [showUpload, setShowUpload] = useState(false)
    const [deleteTarget, setDeleteTarget] = useState<ServicePhoto | null>(null)

    const refetch = () => {
        const filters = role === "MANAGER" ? { branch: managerBranchId ?? undefined } : undefined
        fetchServicePhotos(filters)
            .then(setPhotos)
            .catch((error: unknown) => {
                toast.error(error instanceof ApiRequestError ? error.message : "Could not load service photos.")
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        refetch()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const confirmDelete = async () => {
        if (!deleteTarget) return
        try {
            await deleteServicePhoto(deleteTarget.id)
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
                    <h2 className="font-serif text-base font-bold text-foreground">Product Photos</h2>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">
                        Upload photos of the products you use and sell — shown on the public shop page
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
                            <ServicePhotoCardSkeleton key={index} />
                        ))}
                    </div>
                ) : photos.length === 0 ? (
                    <EmptyState message="No product photos yet. Upload your first photo to get started." />
                ) : (
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                        {photos.map((photo) => {
                            const uploadedOn = new Date(photo.createdAt).toLocaleDateString("en-GB", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                            })
                            const branchName = BRANCHES.find((branch) => branch.id === photo.branchId)?.name ?? "All Branches"
                            return (
                                <div key={photo.id} className="group relative">
                                    <img
                                        src={assetUrl(photo.url)}
                                        alt={photo.serviceName}
                                        className="aspect-square w-full rounded-lg object-cover"
                                    />
                                    <button
                                        onClick={() => setDeleteTarget(photo)}
                                        title="Delete photo"
                                        aria-label="Delete photo"
                                        className="absolute right-1.5 top-1.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-none bg-black/50 text-sm leading-none text-white/80 transition-colors hover:bg-black/70 hover:text-red-500"
                                    >
                                        ×
                                    </button>
                                    <div className="mt-2 flex items-center gap-1.5">
                                        <Badge tone="gold">{photo.serviceName}</Badge>
                                    </div>
                                    <p className="mt-1 text-[11px] text-muted-foreground/70">{branchName}</p>
                                    <p className="mt-0.5 text-[11px] text-muted-foreground/70">{uploadedOn}</p>
                                </div>
                            )
                        })}
                    </div>
                )}
            </Card>

            {showUpload && (
                <UploadProductPhotoModal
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
                    message="This photo will be permanently removed from the public shop page."
                    confirmLabel="Delete"
                    destructive
                    onConfirm={() => void confirmDelete()}
                    onCancel={() => setDeleteTarget(null)}
                />
            )}
        </div>
    )
}
