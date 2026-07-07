import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { navigate, resetPasswordToken } from "@/lib/router"
import { api, ApiRequestError } from "@/lib/api"
import { Field } from "@/components/login/Field"

type Status = "checking" | "valid" | "invalid" | "done"

/** #/reset-password/:token — set a new password from an emailed reset link. */
export default function ResetPasswordPage() {
    const token = resetPasswordToken()

    const [status, setStatus] = useState<Status>(token ? "checking" : "invalid")
    const [password, setPassword] = useState("")
    const [confirm, setConfirm] = useState("")
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    useEffect(() => {
        if (!token) return
        api<{ valid: boolean }>(`/auth/reset-password/${token}`)
            .then(() => setStatus("valid"))
            .catch(() => setStatus("invalid"))
    }, [token])

    const submit = async () => {
        setError(null)
        if (password.length < 8) {
            setError("Password must be at least 8 characters.")
            return
        }
        if (password !== confirm) {
            setError("Passwords do not match.")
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
        <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-secondary to-border p-6 font-sans">
            <div className="w-full max-w-[380px] rounded-xl border border-border bg-card p-9 shadow-sm">
                <div className="mb-5 h-0.5 w-7 bg-primary" />

                {status === "checking" && (
                    <p className="text-[13px] text-muted-foreground">Checking your reset link…</p>
                )}

                {status === "invalid" && (
                    <>
                        <h2 className="mb-1.5 font-sans text-[22px] font-bold text-foreground">Link expired</h2>
                        <p className="mb-8 text-[13px] text-muted-foreground">
                            This reset link is invalid or has expired. Request a new one from the sign-in page.
                        </p>
                        <button
                            onClick={() => navigate("login")}
                            className="w-full cursor-pointer rounded-lg border-none bg-foreground p-3.5 text-[13px] font-bold tracking-[2px] text-primary hover:brightness-110"
                        >
                            REQUEST A NEW LINK
                        </button>
                    </>
                )}

                {status === "valid" && (
                    <>
                        <h2 className="mb-1.5 font-sans text-[22px] font-bold text-foreground">Reset your password</h2>
                        <p className="mb-8 text-[13px] text-muted-foreground">Choose a new password to sign in with.</p>

                        {error && (
                            <div className="mb-5 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3.5 py-3">
                                <p className="text-[13px] font-medium text-destructive">{error}</p>
                            </div>
                        )}

                        <div className="mb-6 flex flex-col gap-4">
                            <Field
                                label="NEW PASSWORD"
                                type="password"
                                value={password}
                                placeholder="At least 8 characters"
                                onChange={(value) => { setPassword(value); setError(null) }}
                            />
                            <Field
                                label="CONFIRM PASSWORD"
                                type="password"
                                value={confirm}
                                placeholder="Re-enter password"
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
                    </>
                )}

                {status === "done" && (
                    <>
                        <h2 className="mb-1.5 font-sans text-[22px] font-bold text-foreground">Password updated</h2>
                        <p className="mb-8 text-[13px] text-muted-foreground">
                            Your password has been changed. Sign in with your new password.
                        </p>
                        <button
                            onClick={() => navigate("login")}
                            className="w-full cursor-pointer rounded-lg border-none bg-foreground p-3.5 text-[13px] font-bold tracking-[2px] text-primary hover:brightness-110"
                        >
                            SIGN IN →
                        </button>
                    </>
                )}
            </div>
        </div>
    )
}
