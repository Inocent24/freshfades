import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { api, ApiRequestError } from "@/lib/api"
import { Field } from "@/components/login/Field"

function dashboardRoute(): "owner" | "manager" {
    return localStorage.getItem("ff_role") === "OWNER" ? "owner" : "manager"
}

/** #/change-password — forced after first sign-in with a temp password, or voluntary from the sidebar. */
export default function ChangePasswordPage() {
    const forced = localStorage.getItem("ff_must_change") === "1"

    const [currentPassword, setCurrentPassword] = useState("")
    const [newPassword, setNewPassword] = useState("")
    const [confirm, setConfirm] = useState("")
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (!localStorage.getItem("ff_token")) navigate("login")
    }, [])

    const submit = async () => {
        setError(null)
        if (newPassword.length < 8) {
            setError("New password must be at least 8 characters.")
            return
        }
        if (newPassword !== confirm) {
            setError("Passwords do not match.")
            return
        }
        setLoading(true)
        try {
            await api("/auth/change-password", { method: "PATCH", body: { currentPassword, newPassword } })
            localStorage.setItem("ff_must_change", "")
            navigate(dashboardRoute())
        } catch (err) {
            setError(err instanceof ApiRequestError ? err.message : "Something went wrong — try again.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-secondary to-border p-6 font-sans">
            <div className="w-full max-w-[380px] rounded-xl border border-border bg-card p-9 shadow-sm">
                <div className="mb-5 h-0.5 w-7 bg-primary" />
                <h2 className="mb-1.5 font-sans text-[22px] font-bold text-foreground">
                    {forced ? "Set a new password" : "Change password"}
                </h2>
                <p className="mb-8 text-[13px] text-muted-foreground">
                    {forced
                        ? "You're using a temporary password. Set a new one to continue to your dashboard."
                        : "Update the password used to sign in to the staff dashboard."}
                </p>

                {error && (
                    <div className="mb-5 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-3">
                        <p className="text-[13px] font-medium text-destructive">{error}</p>
                    </div>
                )}

                <div className="mb-6 flex flex-col gap-4">
                    <Field
                        label="CURRENT PASSWORD"
                        type="password"
                        value={currentPassword}
                        placeholder="Enter current password"
                        onChange={(value) => { setCurrentPassword(value); setError(null) }}
                    />
                    <Field
                        label="NEW PASSWORD"
                        type="password"
                        value={newPassword}
                        placeholder="At least 8 characters"
                        onChange={(value) => { setNewPassword(value); setError(null) }}
                    />
                    <Field
                        label="CONFIRM NEW PASSWORD"
                        type="password"
                        value={confirm}
                        placeholder="Re-enter new password"
                        onChange={(value) => { setConfirm(value); setError(null) }}
                        onEnter={() => void submit()}
                    />
                </div>

                <button
                    onClick={() => void submit()}
                    disabled={loading}
                    className={cn(
                        "w-full rounded-lg border-none p-3.5 text-[13px] font-bold tracking-[2px] transition-all duration-200",
                        loading
                            ? "cursor-default bg-border text-muted-foreground"
                            : "cursor-pointer bg-foreground text-primary hover:brightness-110 active:brightness-90",
                    )}
                >
                    {loading ? "UPDATING…" : "UPDATE PASSWORD"}
                </button>

                {!forced && (
                    <button
                        onClick={() => navigate(dashboardRoute())}
                        className="mt-5 cursor-pointer bg-transparent text-[12px] text-muted-foreground hover:text-primary"
                    >
                        ← Back to dashboard
                    </button>
                )}
            </div>
        </div>
    )
}
