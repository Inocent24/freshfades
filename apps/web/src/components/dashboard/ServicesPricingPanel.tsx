import { useEffect, useState } from "react"
import { Badge, Card, Skeleton } from "@/components/dashboard/primitives"
import { EmptyState, TableRow } from "@/components/dashboard/table"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog"
import { ServiceFormModal } from "@/components/dashboard/ServiceFormModal"
import { ApiRequestError } from "@/lib/api"
import { toast } from "@/lib/toast"
import { fetchAllServices, formatServicePrice, updateService, type ApiService } from "@/lib/services"

function ServiceGroup({
    title,
    services,
    onEdit,
    onToggleActive,
}: {
    title: string
    services: ApiService[]
    onEdit: (service: ApiService) => void
    onToggleActive: (service: ApiService) => void
}) {
    const sorted = [...services].sort((a, b) => a.displayOrder - b.displayOrder)

    return (
        <Card className="mb-[18px] overflow-hidden">
            <div className="border-b border-border px-5 py-3.5">
                <h3 className="text-xs font-medium text-muted-foreground">{title}</h3>
            </div>
            {sorted.length === 0 ? (
                <EmptyState message="No services in this category yet." />
            ) : (
                sorted.map((service, index) => (
                    <TableRow key={service.id} index={index} className={service.active ? "" : "opacity-60"}>
                        <div className="flex items-center justify-between gap-4 max-md:flex-col max-md:items-stretch max-md:gap-2.5">
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 max-md:flex-wrap max-md:gap-y-1">
                                    <span className="text-[13px] font-semibold text-foreground md:truncate">{service.name}</span>
                                    <Badge tone={service.active ? "green" : "neutral"}>
                                        {service.active ? "Active" : "Inactive"}
                                    </Badge>
                                </div>
                                {service.description && (
                                    <p className="mt-0.5 text-[12px] text-muted-foreground md:truncate">{service.description}</p>
                                )}
                            </div>
                            <div className="max-md:flex max-md:flex-wrap max-md:items-center max-md:justify-between max-md:gap-x-3 max-md:gap-y-2 md:contents">
                            <span className="shrink-0 whitespace-nowrap text-[13px] font-bold tabular-nums text-foreground">
                                {formatServicePrice(service)}
                            </span>
                            <div className="flex shrink-0 gap-1.5">
                                <Button className="max-md:min-h-11" variant="outline" size="sm" onClick={() => onEdit(service)}>
                                    Edit
                                </Button>
                                <Button className="max-md:min-h-11" variant="ghost" size="sm" onClick={() => onToggleActive(service)}>
                                    {service.active ? "Deactivate" : "Activate"}
                                </Button>
                            </div>
                            </div>
                        </div>
                    </TableRow>
                ))
            )}
        </Card>
    )
}

export function ServicesPricingPanel() {
    const [services, setServices] = useState<ApiService[]>([])
    const [loading, setLoading] = useState(true)
    const [showForm, setShowForm] = useState(false)
    const [editTarget, setEditTarget] = useState<ApiService | null>(null)
    const [deactivateTarget, setDeactivateTarget] = useState<ApiService | null>(null)

    const refetch = () => {
        fetchAllServices()
            .then(setServices)
            .catch((error: unknown) => {
                toast.error(error instanceof ApiRequestError ? error.message : "Could not load services.")
            })
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        refetch()
    }, [])

    const toggleActive = async (service: ApiService) => {
        try {
            await updateService(service.id, { active: !service.active })
            toast.success(service.active ? "Service deactivated" : "Service activated")
            refetch()
        } catch (error) {
            toast.error(error instanceof ApiRequestError ? error.message : "Could not update the service.")
        }
    }

    /** Deactivating asks first; activating is instant. */
    const requestToggle = (service: ApiService) => {
        if (service.active) setDeactivateTarget(service)
        else void toggleActive(service)
    }

    const inShop = services.filter((s) => s.category === "in-shop")
    const outdoor = services.filter((s) => s.category === "outdoor")

    return (
        <div>
            <div className="mb-[18px] flex items-center justify-between">
                <div>
                    <h2 className="font-sans text-base font-bold text-foreground">Services & pricing</h2>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">Manage the public price list</p>
                </div>
                <Button className="max-md:min-h-11" variant="default" onClick={() => setShowForm(true)}>
                    Add Service
                </Button>
            </div>

            {loading ? (
                <div className="space-y-2.5">
                    {Array.from({ length: 5 }).map((_, index) => (
                        <Skeleton key={index} className="h-12 w-full" />
                    ))}
                </div>
            ) : (
                <>
                    <ServiceGroup
                        title="In-Shop Services"
                        services={inShop}
                        onEdit={setEditTarget}
                        onToggleActive={requestToggle}
                    />
                    <ServiceGroup
                        title="Outdoor / Mobile Services"
                        services={outdoor}
                        onEdit={setEditTarget}
                        onToggleActive={requestToggle}
                    />
                </>
            )}

            {deactivateTarget && (
                <ConfirmDialog
                    destructive
                    title="Deactivate this service?"
                    message={`${deactivateTarget.name} will be removed from the price list and online booking. You can activate it again at any time.`}
                    confirmLabel="Deactivate"
                    onCancel={() => setDeactivateTarget(null)}
                    onConfirm={() => {
                        setDeactivateTarget(null)
                        void toggleActive(deactivateTarget)
                    }}
                />
            )}

            {showForm && (
                <ServiceFormModal
                    onClose={() => setShowForm(false)}
                    onSaved={() => {
                        toast.success("Service added")
                        refetch()
                    }}
                />
            )}

            {editTarget && (
                <ServiceFormModal
                    service={editTarget}
                    onClose={() => setEditTarget(null)}
                    onSaved={() => {
                        toast.success("Service updated")
                        refetch()
                    }}
                />
            )}
        </div>
    )
}
