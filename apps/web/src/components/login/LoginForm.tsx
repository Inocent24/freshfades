import { useState } from "react"
import { motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { api, ApiRequestError, type LoginResponse } from "@/lib/api"
import { Field } from "@/components/login/Field"
import type { LoginStatus } from "@/components/login/BrandPanel"

type Mode = "signin" | "forgot"

/** Sign-in panel backed by POST /api/auth/login. */
export function LoginForm({ status, onStatusChange }: { status: LoginStatus; onStatusChange: (status: LoginStatus) => void }) {
    const reduced = useReducedMotion()
    const succeeded = status === "success"
    const [mode, setMode] = useState<Mode>("signin")
    const [username, setUsername] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)
    // Counts submits, so every password box goes back to hidden.
    const [attempt, setAttempt] = useState(0)

    const [forgotEmail, setForgotEmail] = useState("")
    const [forgotMessage, setForgotMessage] = useState<{ text: string; isError: boolean } | null>(null)
    const [forgotLoading, setForgotLoading] = useState(false)

    const ready = username.trim().length > 0 && password.length > 0 && !loading && !succeeded

    const signIn = async () => {
        if (!ready) return
        setAttempt((count) => count + 1)
        setLoading(true)
        setError(null)
        try {
            const { token, user: account } = await api<LoginResponse>("/auth/login", {
                method: "POST",
                body: { username: username.trim(), password },
            })
            localStorage.setItem("ff_token", token)
            localStorage.setItem("ff_user", account.username)
            localStorage.setItem("ff_role", account.role.toUpperCase())
            localStorage.setItem("ff_branch", account.branchId ?? "")
            localStorage.setItem("ff_must_change", account.mustChangePassword ? "1" : "")
            onStatusChange("success")
            const target = account.mustChangePassword ? "change-password" : account.role === "owner" ? "owner" : "manager"
            window.setTimeout(() => navigate(target), reduced ? 400 : 1400)
        } catch (err) {
            setError(err instanceof ApiRequestError ? err.message : "Something went wrong — try again.")
        } finally {
            setLoading(false)
        }
    }

    const switchToForgot = () => {
        setMode("forgot")
        setError(null)
        setForgotMessage(null)
        setForgotEmail(username.includes("@") ? username : "")
    }

    const switchToSignIn = () => {
        setMode("signin")
        setForgotMessage(null)
    }

    const sendResetLink = async () => {
        if (forgotEmail.trim().length === 0 || forgotLoading) return
        setForgotLoading(true)
        setForgotMessage(null)
        try {
            const { message } = await api<{ ok: boolean; message: string }>("/auth/forgot-password", {
                method: "POST",
                body: { email: forgotEmail.trim() },
            })
            setForgotMessage({ text: message, isError: false })
        } catch (err) {
            setForgotMessage({
                text: err instanceof ApiRequestError ? err.message : "Something went wrong — try again.",
                isError: true,
            })
        } finally {
            setForgotLoading(false)
        }
    }

    if (mode === "forgot") {
        return (
            <div className="flex min-w-0 flex-1 items-center justify-center px-4 py-8 max-lg:p-7 lg:w-1/2 lg:flex-none">
                <motion.div
                    key="forgot"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
                    className="w-full max-w-[380px]"
                >
                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">Staff portal</p>
                    <h1 className="mb-1.5 font-sans text-[28px] font-semibold tracking-[-0.02em] text-foreground">Forgot password</h1>
                    <p className="mb-8 text-[13px] text-muted-foreground">
                        Enter your account email and we'll send you a reset link
                    </p>

                    {forgotMessage && (
                        <div
                            id="forgot-message"
                            role={forgotMessage.isError ? "alert" : "status"}
                            className={cn(
                                "mb-5 flex items-center gap-2 rounded-xl neu-inset px-3.5 py-3",
                            )}
                        >
                            <p
                                className={cn(
                                    "text-[13px] font-medium",
                                    forgotMessage.isError ? "text-destructive" : "text-green-700",
                                )}
                            >
                                {forgotMessage.text}
                            </p>
                        </div>
                    )}

                    <div className="mb-6 flex flex-col gap-4">
                        <Field
                            label="Email"
                            type="email"
                            autoComplete="email"
                            describedBy={forgotMessage ? "forgot-message" : undefined}
                            value={forgotEmail}
                            placeholder="you@example.com"
                            onChange={(value) => { setForgotEmail(value); setForgotMessage(null) }}
                            onEnter={() => void sendResetLink()}
                        />
                    </div>

                    <button
                        onClick={() => void sendResetLink()}
                        disabled={forgotEmail.trim().length === 0 || forgotLoading}
                        className={cn(
                            "w-full p-3.5 text-[13px] font-bold",
                            forgotEmail.trim().length > 0 && !forgotLoading
                                ? "neu-btn-primary cursor-pointer rounded-xl"
                                : "cursor-default rounded-xl neu-inset text-muted-foreground",
                        )}
                    >
                        {forgotLoading ? "Sending…" : "Send reset link"}
                    </button>

                    <button
                        onClick={switchToSignIn}
                        className="mt-5 cursor-pointer bg-transparent text-[12px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    >
                        ← Back to sign in
                    </button>
                </motion.div>
            </div>
        )
    }

    return (
        <div className="flex min-w-0 flex-1 items-center justify-center px-4 py-8 max-lg:p-7 lg:w-1/2 lg:flex-none">
            <motion.div
                key="signin"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
                className="w-full max-w-[380px]"
            >
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.22em] text-primary">Staff portal</p>
                <h1 className="mb-1.5 font-sans text-[28px] font-semibold tracking-[-0.02em] text-foreground">Sign in</h1>
                <p className="mb-8 text-[13px] text-muted-foreground">
                    Enter your credentials to access the dashboard
                </p>

                {error && (
                    <div id="login-error" role="alert" className="mb-5 flex items-center gap-2 rounded-xl neu-inset px-3.5 py-3">
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
                            <circle cx="8" cy="8" r="7" className="stroke-destructive" strokeWidth="1.5" />
                            <path d="M8 5v4M8 10.5v.5" className="stroke-destructive" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                        <p className="text-[13px] font-medium text-destructive">{error}</p>
                    </div>
                )}

                <div className="mb-2.5 flex flex-col gap-4">
                    <Field
                        label="Email or username"
                        autoComplete="username"
                        describedBy={error ? "login-error" : undefined}
                        value={username}
                        placeholder="you@example.com or username"
                        onChange={(value) => { setUsername(value); setError(null) }}
                    />
                    <div>
                        <Field
                            label="Password"
                            type="password"
                            hideKey={attempt}
                            autoComplete="current-password"
                            describedBy={error ? "login-error" : undefined}
                            value={password}
                            placeholder="Enter password"
                            onChange={(value) => { setPassword(value); setError(null) }}
                            onEnter={() => void signIn()}
                        />
                        <div className="mt-2 flex justify-end">
                            <button
                                onClick={switchToForgot}
                                className="inline-flex min-h-6 cursor-pointer items-center bg-transparent text-[12px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                            >
                                Forgot password?
                            </button>
                        </div>
                    </div>
                </div>

                <button
                    onClick={() => void signIn()}
                    disabled={!ready}
                    className={cn(
                        "mt-3.5 w-full p-3.5 text-[13px] font-bold",
                        ready
                            ? "neu-btn-primary cursor-pointer rounded-xl"
                            : "cursor-default rounded-xl neu-inset text-muted-foreground",
                    )}
                >
                    {loading ? "Signing in…" : "Sign in"}
                </button>

                <div className="mt-4 min-h-5">
                    {succeeded && (
                        <motion.p
                            role="status"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: reduced ? 0.05 : 0.2 }}
                            className="flex items-center gap-2 text-[12px] font-semibold text-green-800"
                        >
                            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-green-600" />
                            Signed in, opening your dashboard
                        </motion.p>
                    )}
                </div>

            </motion.div>
        </div>
    )
}
