import { BrandPanel } from "@/components/login/BrandPanel"
import { LoginForm } from "@/components/login/LoginForm"
import freshFadesLogo from "@/assets/freshfades-logo.png"
import { useEffect } from "react"
import { preloadDashboards } from "@/lib/dashboard-pages"

/**
 * Staff portal sign-in (#/admin, #/login still works) — deliberately spans both themes:
 * emerald-ink brand panel, neumorphic form.
 */
export default function LoginPage() {
    // Staff are about to open a dashboard: fetch its code while they type, so it opens straight after sign-in.
    useEffect(() => {
        const timer = window.setTimeout(preloadDashboards, 600)
        return () => window.clearTimeout(timer)
    }, [])

    return (
        <div className="ff-dash flex min-h-screen bg-background font-sans max-lg:flex-col">
            {/* Phones hide the brand panel, so a slim emerald header carries the name and mark. */}
            <div className="ff-side flex items-center gap-3 bg-background px-6 py-4 lg:hidden">
                <img src={freshFadesLogo} alt="FreshFades" loading="eager" className="h-9 w-auto shrink-0 object-contain" />
                <div>
                    <p className="font-display text-sm font-bold tracking-[1px] text-foreground">FRESHFADES</p>
                    <p className="text-[11px] text-muted-foreground">Management Portal</p>
                </div>
            </div>
            <BrandPanel />
            <LoginForm />
        </div>
    )
}
