import { LockPanel, type LoginStatus } from "@/components/login/BrandPanel"
import { LoginForm } from "@/components/login/LoginForm"
import { useEffect, useState } from "react"
import { preloadDashboards } from "@/lib/dashboard-pages"

/**
 * Staff portal sign-in (#/admin, #/login still works): one raised neumorphic card holding the padlock panel and the form.
 */
export default function LoginPage() {
    const [status, setStatus] = useState<LoginStatus>("idle")

    // Staff are about to open a dashboard: fetch its code while they type, so it opens straight after sign-in.
    useEffect(() => {
        const timer = window.setTimeout(preloadDashboards, 600)
        return () => window.clearTimeout(timer)
    }, [])

    return (
        <div className="ff-dash flex min-h-screen bg-background font-sans">
            <div className="flex min-w-0 flex-1 items-center justify-center p-6 max-md:p-4">
                <div className="flex w-full max-w-[460px] flex-col gap-4 lg:max-w-[960px] lg:flex-row lg:gap-3 rounded-[28px] bg-card p-4 neu-raised max-md:p-3">
                    <LockPanel status={status} />
                    <LoginForm status={status} onStatusChange={setStatus} />
                </div>
            </div>
        </div>
    )
}
