import { useEffect, useState } from "react"
import { Badge, Card, Skeleton } from "@/components/dashboard/primitives"
import { EmptyState, TableRow } from "@/components/dashboard/table"
import { Button } from "@/components/ui/button"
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
                <h3 className="text-[11px] font-bold tracking-[1.5px] text-muted-foreground">{title.toUpperCase()}</h3>
            </div>
            {sorted.length === 0 ? (
                <EmptyState message="No services in this category yet." />
            ) : (
                sorted.map((service, index) => (
                    <TableRow key={service.id} index={index} className={service.active ? "" : "opacity-60"}>
                        <div className="flex items-center justify-between gap-4">
                            <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2">
                                    <span className="truncate text-[13px] font-semibold text-foreground">{service.name}</span>
                                    <Badge tone={service.active ? "green" : "neutral"}>
                                        {service.active ? "ACTIVE" : "INACTIVE"}
                                    </Badge>
                                </div>
                                {service.description && (
                                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground/70">{service.description}</p>
                                )}
                            </div>
                            <span className="shrink-0 text-[13px] font-bold tabular-nums text-foreground">
                                {formatServicePrice(service)}
                            </span>
                            <div className="flex shrink-0 gap-1.5">
                                <Button variant="outline" size="sm" onClick={() => onEdit(service)}>
                                    Edit
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => onToggleActive(service)}>
                                    {service.active ? "Deactivate" : "Activate"}
                                </Button>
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

    const inShop = services.filter((s) => s.category === "in-shop")
    const outdoor = services.filter((s) => s.category === "outdoor")

    return (
        <div>
            <div className="mb-[18px] flex items-center justify-between">
                <div>
                    <h2 className="font-serif text-base font-bold text-foreground">Services & Pricing</h2>
                    <p className="mt-0.5 text-[13px] text-muted-foreground">Manage the public price list</p>
                </div>
                <Button variant="default" onClick={() => setShowForm(true)}>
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
                        onToggleActive={(service) => void toggleActive(service)}
                    />
                    <ServiceGroup
                        title="Outdoor / Mobile Services"
                        services={outdoor}
                        onEdit={setEditTarget}
                        onToggleActive={(service) => void toggleActive(service)}
                    />
                </>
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
