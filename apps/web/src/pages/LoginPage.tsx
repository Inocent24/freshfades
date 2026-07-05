import { BrandPanel } from "@/components/login/BrandPanel"
import { LoginForm } from "@/components/login/LoginForm"

/**
 * Staff portal sign-in (#/login) — deliberately spans both themes:
 * dark editorial brand panel, light dashboard-style form.
 */
export default function LoginPage() {
    return (
        <div className="flex min-h-screen font-sans">
            <BrandPanel />
            <LoginForm />
        </div>
    )
}
