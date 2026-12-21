import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { navigate, resetPasswordToken } from "@/lib/router"
import { api, ApiRequestError } from "@/lib/api"
import { Field } from "@/components/login/Field"

type Status = "checking" | "valid" | "invalid" | "done"

/** #/reset-password/:token — set a new password from an emailed reset link. */
export default function ResetPasswordPage() {
    const token = resetPasswordToken()

    const [purpose, setPurpose] = useState<"reset" | "invite">("reset")
    const [status, setStatus] = useState<Status>(token ? "checking" : "invalid")
    const [password, setPassword] = useState("")
    const [confirm, setConfirm] = useState("")
    const [error, setError] = useState<string | null>(null)
    // Validation messages belong to the field that caused them; API failures use the banner.
    const [passwordError, setPasswordError] = useState<string | undefined>()
    const [confirmError, setConfirmError] = useState<string | undefined>()
    const [loading, setLoading] = useState(false)
    // Counts submits, so every password box goes back to hidden.
    const [attempt, setAttempt] = useState(0)

    useEffect(() => {
        if (!token) return
        api<{ valid: boolean; purpose?: "reset" | "invite" }>(`/auth/reset-password/${token}`)
            .then((res) => {
                setPurpose(res.purpose === "invite" ? "invite" : "reset")
                setStatus("valid")
            })
            .catch(() => setStatus("invalid"))
    }, [token])

    const submit = async () => {
        setAttempt((count) => count + 1)
        setError(null)
        setPasswordError(undefined)
        setConfirmError(undefined)
        if (password.length < 8) {
            setPasswordError("Password must be at least 8 characters.")
            return
        }
        if (password !== confirm) {
            setConfirmError("Passwords do not match.")
            return
        }
        setLoading(true)
        try {
            await api(`/auth/reset-password/${token}`, { method: "POST", body: { password } })
            setStatus("done")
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

                {status === "checking" && (
                    <p className="text-[13px] text-muted-foreground">Checking your reset link…</p>
                )}

                {status === "invalid" && (
                    <>
                        <h1 className="mb-1.5 font-sans text-[22px] font-bold text-foreground">Link expired</h1>
                        <p className="mb-8 text-[13px] text-muted-foreground">
                            This reset link is invalid or has expired. Request a new one from the sign-in page.
                        </p>
                        <button
                            onClick={() => navigate("admin")}
                            className="neu-btn-primary w-full cursor-pointer rounded-xl p-3.5 text-[13px] font-bold"
                        >
                            Request a new link
                        </button>
                    </>
                )}

                {status === "valid" && (
                    <>
                        <h1 className="mb-1.5 font-sans text-[22px] font-bold text-foreground">
                            {purpose === "invite" ? "Set your password" : "Reset your password"}
                        </h1>
                        <p className="mb-8 text-[13px] text-muted-foreground">
                            {purpose === "invite"
                                ? "Choose a password to finish setting up your FreshFades account."
                                : "Choose a new password to sign in with."}
                        </p>

                        {error && (
                            <div role="alert" className="mb-5 flex items-center gap-2 rounded-xl neu-inset px-3.5 py-3">
                                <p className="text-[13px] font-medium text-destructive">{error}</p>
                            </div>
                        )}

                        <div className="mb-6 flex flex-col gap-4">
                            <Field
                                label="New password"
                                type="password"
                                hideKey={attempt}
                                autoComplete="new-password"
                                error={passwordError}
                                value={password}
                                placeholder="At least 8 characters"
                                onChange={(value) => { setPassword(value); setError(null); setPasswordError(undefined) }}
                            />
                            <Field
                                label="Confirm password"
                                type="password"
                                hideKey={attempt}
                                autoComplete="new-password"
                                error={confirmError}
                                value={confirm}
                                placeholder="Re-enter password"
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
                            {loading ? (purpose === "invite" ? "Saving…" : "Updating…") : purpose === "invite" ? "Set password" : "Update password"}
                        </button>
                    </>
                )}

                {status === "done" && (
                    <>
                        <h1 className="mb-1.5 font-sans text-[22px] font-bold text-foreground">Password updated</h1>
                        <p className="mb-8 text-[13px] text-muted-foreground">
                            Your password has been changed. Sign in with your new password.
                        </p>
                        <button
                            onClick={() => navigate("admin")}
                            className="neu-btn-primary w-full cursor-pointer rounded-xl p-3.5 text-[13px] font-bold"
                        >
                            Sign in
                        </button>
                    </>
                )}
            </div>
        </div>
    )
}
