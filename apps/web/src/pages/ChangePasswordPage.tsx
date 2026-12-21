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
    // Validation messages belong to the field that caused them; API failures use the banner.
    const [newPasswordError, setNewPasswordError] = useState<string | undefined>()
    const [confirmError, setConfirmError] = useState<string | undefined>()
    const [loading, setLoading] = useState(false)
    // Counts submits, so every password box goes back to hidden.
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        if (!localStorage.getItem("ff_token")) navigate("admin")
    }, [])

    const submit = async () => {
        setAttempt((count) => count + 1)
        setError(null)
        setNewPasswordError(undefined)
        setConfirmError(undefined)
        if (newPassword.length < 8) {
            setNewPasswordError("New password must be at least 8 characters.")
            return
        }
        if (newPassword !== confirm) {
            setConfirmError("Passwords do not match.")
            return
        }
        setLoading(true)
        try {
            // The old token stops working once the password changes; the response carries a fresh one.
            const { token } = await api<{ ok: boolean; token: string }>("/auth/change-password", {
                method: "PATCH",
                body: { currentPassword, newPassword },
            })
            localStorage.setItem("ff_token", token)
            localStorage.setItem("ff_must_change", "")
            navigate(dashboardRoute())
        } catch (err) {
            setError(err instanceof ApiRequestError ? err.message : "Something went wrong — try again.")
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="ff-dash flex min-h-screen items-center justify-center bg-background p-6 font-sans">
            <div className="w-full max-w-[420px] rounded-[28px] bg-card p-9 neu-raised">
                <div className="mb-5 h-0.5 w-7 bg-primary" />
                <h1 className="mb-1.5 font-sans text-[22px] font-bold text-foreground">
                    {forced ? "Set a new password" : "Change password"}
                </h1>
                <p className="mb-8 text-[13px] text-muted-foreground">
                    {forced
                        ? "You're using a temporary password. Set a new one to continue to your dashboard."
                        : "Update the password used to sign in to the staff dashboard."}
                </p>

                {error && (
                    <div id="change-password-error" role="alert" className="mb-5 flex items-center gap-2 rounded-xl neu-inset px-3.5 py-3">
                        <p className="text-[13px] font-medium text-destructive">{error}</p>
                    </div>
                )}

                <div className="mb-6 flex flex-col gap-4">
                    <Field
                        label="Current password"
                        type="password"
                        hideKey={attempt}
                        autoComplete="current-password"
                        describedBy={error ? "change-password-error" : undefined}
                        value={currentPassword}
                        placeholder="Enter current password"
                        onChange={(value) => { setCurrentPassword(value); setError(null) }}
                    />
                    <Field
                        label="New password"
                        type="password"
                        hideKey={attempt}
                        autoComplete="new-password"
                        error={newPasswordError}
                        value={newPassword}
                        placeholder="At least 8 characters"
                        onChange={(value) => { setNewPassword(value); setError(null); setNewPasswordError(undefined) }}
                    />
                    <Field
                        label="Confirm new password"
                        type="password"
                        hideKey={attempt}
                        autoComplete="new-password"
                        error={confirmError}
                        value={confirm}
                        placeholder="Re-enter new password"
                        onChange={(value) => { setConfirm(value); setError(null); setConfirmError(undefined) }}
                        onEnter={() => void submit()}
                    />
                </div>

                <button
                    onClick={() => void submit()}
                    disabled={loading}
                    className={cn(
                        "w-full p-3.5 text-[13px] font-bold",
                        loading
                            ? "cursor-default rounded-xl neu-inset text-muted-foreground"
                            : "neu-btn-primary cursor-pointer rounded-xl",
                    )}
                >
                    {loading ? "Updating…" : "Update password"}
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
