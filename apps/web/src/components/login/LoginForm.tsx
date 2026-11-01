import { useState } from "react"
import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { api, ApiRequestError, type LoginResponse } from "@/lib/api"
import { DEMO_ACCOUNTS, type DemoAccount } from "@/constants/demo-accounts"
import { Field } from "@/components/login/Field"

type Mode = "signin" | "forgot"

/** Sign-in panel backed by POST /api/auth/login. */
export function LoginForm() {
    const [mode, setMode] = useState<Mode>("signin")
    const [username, setUsername] = useState("")
    const [password, setPassword] = useState("")
    const [error, setError] = useState<string | null>(null)
    const [loading, setLoading] = useState(false)

    const [forgotEmail, setForgotEmail] = useState("")
    const [forgotMessage, setForgotMessage] = useState<{ text: string; isError: boolean } | null>(null)
    const [forgotLoading, setForgotLoading] = useState(false)

    const ready = username.trim().length > 0 && password.length > 0 && !loading

    const signIn = async (user = username, pass = password) => {
        if (user.trim().length === 0 || pass.length === 0 || loading) return
        setLoading(true)
        setError(null)
        try {
            const { token, user: account } = await api<LoginResponse>("/auth/login", {
                method: "POST",
                body: { username: user.trim(), password: pass },
            })
            localStorage.setItem("ff_token", token)
            localStorage.setItem("ff_user", account.username)
            localStorage.setItem("ff_role", account.role.toUpperCase())
            localStorage.setItem("ff_branch", account.branchId ?? "")
            localStorage.setItem("ff_must_change", account.mustChangePassword ? "1" : "")
            navigate(account.mustChangePassword ? "change-password" : account.role === "owner" ? "owner" : "manager")
        } catch (err) {
            setError(err instanceof ApiRequestError ? err.message : "Something went wrong — try again.")
        } finally {
            setLoading(false)
        }
    }

    const signInAs = (account: DemoAccount) => {
        setUsername(account.user)
        setPassword(account.pass)
        setError(null)
        void signIn(account.user, account.pass)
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
            <div className="flex flex-1 items-center justify-center bg-background p-12 max-md:p-6">
                <motion.div
                    key="forgot"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
                    className="w-full max-w-[420px] rounded-[28px] bg-card p-10 neu-raised max-md:p-7"
                >
                    <h2 className="mb-1.5 font-sans text-[24px] font-semibold tracking-[-0.01em] text-foreground">Forgot password</h2>
                    <p className="mb-8 text-[13px] text-muted-foreground">
                        Enter your account email and we'll send you a reset link
                    </p>

                    {forgotMessage && (
                        <div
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
                            label="EMAIL"
                            type="email"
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
                            "w-full p-3.5 text-[13px] font-bold tracking-[2px]",
                            forgotEmail.trim().length > 0 && !forgotLoading
                                ? "neu-btn-primary cursor-pointer rounded-xl"
                                : "cursor-default rounded-xl neu-inset text-muted-foreground",
                        )}
                    >
                        {forgotLoading ? "SENDING…" : "SEND RESET LINK"}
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
        <div className="flex flex-1 items-center justify-center bg-background p-12 max-md:p-6">
            <motion.div
                key="signin"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, ease: [0.23, 1, 0.32, 1] }}
                className="w-full max-w-[420px] rounded-[28px] bg-card p-10 neu-raised max-md:p-7"
            >
                <h2 className="mb-1.5 font-sans text-[24px] font-semibold tracking-[-0.01em] text-foreground">Sign in</h2>
                <p className="mb-8 text-[13px] text-muted-foreground">
                    Enter your credentials to access the dashboard
                </p>

                {error && (
                    <div className="mb-5 flex items-center gap-2 rounded-xl neu-inset px-3.5 py-3">
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" className="shrink-0">
                            <circle cx="8" cy="8" r="7" className="stroke-destructive" strokeWidth="1.5" />
                            <path d="M8 5v4M8 10.5v.5" className="stroke-destructive" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                        <p className="text-[13px] font-medium text-destructive">{error}</p>
                    </div>
                )}

                <div className="mb-2.5 flex flex-col gap-4">
                    <Field
                        label="USERNAME"
                        value={username}
                        placeholder="Enter username"
                        onChange={(value) => { setUsername(value); setError(null) }}
                    />
                    <div>
                        <Field
                            label="PASSWORD"
                            type="password"
                            value={password}
                            placeholder="Enter password"
                            onChange={(value) => { setPassword(value); setError(null) }}
                            onEnter={() => void signIn()}
                        />
                        <div className="mt-2 flex justify-end">
                            <button
                                onClick={switchToForgot}
                                className="cursor-pointer bg-transparent text-[12px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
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
                        "mt-3.5 w-full p-3.5 text-[13px] font-bold tracking-[2px]",
                        ready
                            ? "neu-btn-primary cursor-pointer rounded-xl"
                            : "cursor-default rounded-xl neu-inset text-muted-foreground",
                    )}
                >
                    {loading ? "SIGNING IN…" : "SIGN IN →"}
                </button>

                <div className="mt-8 border-t border-border/80 pt-6">
                    <p className="mb-3.5 text-[11px] font-bold tracking-[1.5px] text-muted-foreground">
                        DEMO CREDENTIALS
                    </p>
                    <div className="flex flex-col gap-2">
                        {DEMO_ACCOUNTS.map((account) => (
                            <button
                                key={account.user}
                                disabled={loading}
                                onClick={() => signInAs(account)}
                                className="neu-btn flex w-full cursor-pointer items-center justify-between rounded-xl px-4 py-3 text-left"
                            >
                                <div>
                                    <p className="text-xs font-semibold text-foreground">{account.label}</p>
                                    <p className="mt-px text-[11px] text-muted-foreground">
                                        {account.user} / {account.pass}
                                    </p>
                                </div>
                                <span
                                    className={cn(
                                        "rounded-md px-2 py-[3px] text-[11px] font-bold",
                                        account.role === "OWNER"
                                            ? "bg-primary text-primary-foreground"
                                            : "bg-accent text-accent-foreground",
                                    )}
                                >
                                    {account.role}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            </motion.div>
        </div>
    )
}
