import { BrandPanel, LockPanel, type LoginStatus } from "@/components/login/BrandPanel"
import { LoginForm } from "@/components/login/LoginForm"
import freshFadesLogo from "@/assets/freshfades-logo.png"
import { useEffect, useState } from "react"
import { preloadDashboards } from "@/lib/dashboard-pages"

/**
 * Staff portal sign-in (#/admin, #/login still works): emerald-ink brand side on the left, and on the cool
 * ground one raised neumorphic card holding the padlock panel and the form.
 */
export default function LoginPage() {
    const [status, setStatus] = useState<LoginStatus>("idle")

    // Staff are about to open a dashboard: fetch its code while they type, so it opens straight after sign-in.
    useEffect(() => {
        const timer = window.setTimeout(preloadDashboards, 600)
        return () => window.clearTimeout(timer)
    }, [])

    return (
        <div className="ff-dash flex min-h-screen bg-background font-sans max-lg:flex-col">
            {/* Phones hide the green side, so a slim emerald header carries the name and mark. */}
            <div className="ff-side flex items-center gap-3 bg-background px-6 py-4 lg:hidden">
                <img src={freshFadesLogo} alt="FreshFades" loading="eager" className="h-9 w-auto shrink-0 object-contain" />
                <div>
                    <p className="font-display text-sm font-bold tracking-[1px] text-foreground">FRESHFADES</p>
                    <p className="text-[11px] text-muted-foreground">Management Portal</p>
                </div>
            </div>
            <BrandPanel />
            <div className="flex min-w-0 flex-1 items-center justify-center p-6 max-md:p-4">
                <div className="flex w-full max-w-[460px] flex-col gap-4 rounded-[28px] bg-card p-4 neu-raised max-md:p-3 xl:max-w-[640px] xl:flex-row xl:gap-3">
                    <LockPanel status={status} />
                    <LoginForm status={status} onStatusChange={setStatus} />
                </div>
            </div>
        </div>
    )
}
