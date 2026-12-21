import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"
import { Badge, Card, Modal } from "@/components/dashboard/primitives"
import { ConfirmDialog } from "@/components/dashboard/ConfirmDialog"
import { BRANCHES } from "@/constants/branches"
import { ApiRequestError } from "@/lib/api"
import {
    createUser,
    fetchUsers,
    resetUserPassword,
    updateUser,
    type CreateUserResult,
    type ManagedUser,
} from "@/lib/users"

const TABLE_GRID = "grid grid-cols-[1.1fr_1.4fr_0.8fr_1.1fr_1.1fr_0.8fr_1.6fr] items-center gap-2"
/** Below xl each user stacks as a card instead of a table row. */
const ROW_STACKED = "max-xl:flex max-xl:flex-wrap max-xl:gap-x-3 max-xl:gap-y-1.5"
const ACTION_SIZE = "max-xl:min-h-9 max-xl:text-xs"

const inputClass =
    "w-full rounded-md border border-border bg-card px-2.5 py-2 text-[13px] text-foreground outline-none placeholder:text-muted-foreground focus:border-primary"

function branchName(branchId: string | null): string {
    if (!branchId) return "All branches"
    return BRANCHES.find((b) => b.id === branchId)?.name ?? branchId
}

function formatLastLogin(lastLoginAt: string | null): string {
    if (!lastLoginAt) return "Never"
    return new Date(lastLoginAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    })
}

/** Confirms an invite/reset email went out; when it failed, shows the one-time link to copy and pass on. */
function LinkSentPanel({ result, kind, onDone }: { result: CreateUserResult; kind: "invite" | "reset"; onDone: () => void }) {
    const [copied, setCopied] = useState(false)
    const link = result.inviteUrl ?? result.resetUrl
    const email = result.user.email ?? result.user.username

    const copy = () => {
        if (!link) return
        navigator.clipboard.writeText(link).then(() => {
            setCopied(true)
            setTimeout(() => setCopied(false), 1500)
        })
    }

    if (result.emailSent || !link) {
        return (
            <div>
                <p className="mb-5 text-[13px] text-muted-foreground">
                    {kind === "invite" ? (
                        <>Invite sent to <strong className="text-foreground">{email}</strong>. The link works for 48 hours.</>
                    ) : (
                        <>Reset link sent to <strong className="text-foreground">{email}</strong>.</>
                    )}
                </p>
                <button
                    onClick={onDone}
                    className="neu-btn-primary w-full cursor-pointer rounded-xl p-3 text-[12px] font-bold"
                >
                    Done
                </button>
            </div>
        )
    }

    return (
        <div>
            <p className="mb-4 text-[13px] text-muted-foreground">
                Email could not be sent. Copy this link and send it to them yourself. It works once.
            </p>
            <div className="mb-4 flex items-center gap-2 rounded-md border border-border bg-muted px-3 py-2.5">
                <input
                    readOnly
                    value={link}
                    aria-label={kind === "invite" ? "Invite link" : "Reset link"}
                    onFocus={(e) => e.currentTarget.select()}
                    className="min-w-0 flex-1 bg-transparent text-[12px] font-bold text-foreground outline-none"
                />
                <button
                    onClick={copy}
                    className="neu-btn cursor-pointer whitespace-nowrap rounded-xl px-2.5 py-1 text-[11px] font-semibold text-foreground"
                >
                    {copied ? "Copied ✓" : "Copy"}
                </button>
            </div>
            <button
                onClick={onDone}
                className="neu-btn-primary w-full cursor-pointer rounded-xl p-3 text-[12px] font-bold"
            >
                Done
            </button>
        </div>
    )
}

interface UserFormState {
    username: string
    email: string
    role: "owner" | "manager"
    branchId: string
    isActive: boolean
}

const EMPTY_FORM: UserFormState = { username: "", email: "", role: "manager", branchId: BRANCHES[0].id, isActive: true }

export function OwnerManageUsers() {
    const [users, setUsers] = useState<ManagedUser[] | null>(null)
    const [failed, setFailed] = useState(false)

    const [modal, setModal] = useState<"add" | "edit" | null>(null)
    const [editingUser, setEditingUser] = useState<ManagedUser | null>(null)
    const [form, setForm] = useState<UserFormState>(EMPTY_FORM)
    const [formError, setFormError] = useState<string | null>(null)
    const [saving, setSaving] = useState(false)

    const [resetTarget, setResetTarget] = useState<ManagedUser | null>(null)
    const [resetting, setResetting] = useState(false)

    const [deactivateTarget, setDeactivateTarget] = useState<ManagedUser | null>(null)

    const [linkResult, setLinkResult] = useState<{ result: CreateUserResult; kind: "invite" | "reset" } | null>(null)

    const refresh = () => {
        fetchUsers()
            .then((rows) => { setUsers(rows); setFailed(false) })
            .catch(() => setFailed(true))
    }

    useEffect(refresh, [])

    const openAdd = () => {
        setForm(EMPTY_FORM)
        setFormError(null)
        setModal("add")
    }

    const openEdit = (user: ManagedUser) => {
        setEditingUser(user)
        setForm({ username: user.username, email: user.email ?? "", role: user.role, branchId: user.branchId ?? BRANCHES[0].id, isActive: user.isActive })
        setFormError(null)
        setModal("edit")
    }

    const closeModal = () => {
        setModal(null)
        setEditingUser(null)
    }

    const submitForm = async () => {
        setFormError(null)
        if (modal === "add" && form.username.trim().length < 3) {
            setFormError("Username must be at least 3 characters.")
            return
        }
        if (!form.email.trim()) {
            setFormError("Email is required.")
            return
        }
        setSaving(true)
        try {
            if (modal === "add") {
                const result = await createUser({
                    username: form.username.trim(),
                    email: form.email.trim(),
                    role: form.role,
                    ...(form.role === "manager" ? { branchId: form.branchId } : {}),
                })
                closeModal()
                setLinkResult({ result, kind: "invite" })
                refresh()
            } else if (modal === "edit" && editingUser) {
                await updateUser(editingUser.id, {
                    email: form.email.trim(),
                    branchId: form.branchId,
                    isActive: form.isActive,
                })
                closeModal()
                refresh()
            }
        } catch (err) {
            setFormError(err instanceof ApiRequestError ? err.message : "Something went wrong — try again.")
        } finally {
            setSaving(false)
        }
    }

    const toggleActive = async (user: ManagedUser) => {
        try {
            await updateUser(user.id, { isActive: !user.isActive })
            refresh()
        } catch {
            // Surfaced implicitly — the row simply won't change; refresh() below keeps state consistent.
            refresh()
        }
    }

    const confirmReset = async () => {
        if (!resetTarget) return
        setResetting(true)
        try {
            const result = await resetUserPassword(resetTarget.id)
            setResetTarget(null)
            setLinkResult({ result, kind: "reset" })
            refresh()
        } catch {
            setResetTarget(null)
        } finally {
            setResetting(false)
        }
    }

    return (
        <Card className="mb-6 p-[22px]">
            <div className="mb-[18px] flex items-center justify-between">
                <h2 className="font-sans text-sm font-bold text-foreground">Manage users</h2>
                <button
                    onClick={openAdd}
                    className="neu-btn-primary cursor-pointer rounded-xl px-4 py-[7px] text-[11px] font-bold"
                >
                    Add user
                </button>
            </div>

            {failed && <p className="text-[13px] text-muted-foreground">User list unavailable.</p>}

            {!failed && !users && <p className="text-[13px] text-muted-foreground">Loading…</p>}

            {!failed && users && (
                <div className="overflow-x-auto">
                    <div className="xl:min-w-[820px]">
                        <div className={cn(TABLE_GRID, "rounded-t-lg bg-muted px-4 py-2.5 max-xl:hidden")}>
                            {["Username", "Email", "Role", "Branch", "Last login", "Status", "Actions"].map((header) => (
                                <span key={header} className="text-xs font-medium text-muted-foreground">
                                    {header}
                                </span>
                            ))}
                        </div>
                        {users.map((user) => (
                            <div key={user.id} className={cn(TABLE_GRID, ROW_STACKED, "border-b border-muted px-4 py-3.5 last:border-b-0")}>
                                <span className="text-[13px] font-semibold text-foreground max-xl:order-1 max-xl:min-w-0 max-xl:flex-1 max-xl:break-words xl:truncate">{user.username}</span>
                                <span className="text-[13px] text-muted-foreground max-xl:order-3 max-xl:basis-full max-xl:break-words xl:truncate">{user.email ?? "—"}</span>
                                <span className="text-[13px] capitalize text-foreground max-xl:order-4">{user.role}</span>
                                <span className="text-[13px] text-foreground max-xl:order-5 max-xl:min-w-0 max-xl:break-words xl:truncate">{branchName(user.branchId)}</span>
                                <span className="text-[13px] text-muted-foreground max-xl:order-6 max-xl:basis-full">
                                    <span className="xl:hidden">Last login: </span>
                                    {formatLastLogin(user.lastLoginAt)}
                                </span>
                                <span className="max-xl:order-2">
                                    <Badge tone={user.isActive ? "green" : "neutral"}>
                                        {user.isActive ? "Active" : "Inactive"}
                                    </Badge>
                                </span>
                                <span className="flex flex-wrap gap-2 max-xl:order-7 max-xl:basis-full">
                                    {user.role === "owner" ? (
                                        <span className="text-[13px] text-muted-foreground">—</span>
                                    ) : (
                                        <>
                                            <button
                                                onClick={() => openEdit(user)}
                                                className={cn("neu-btn cursor-pointer rounded-xl px-2 py-1 text-[11px] font-semibold text-foreground", ACTION_SIZE)}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                onClick={() => setResetTarget(user)}
                                                className={cn("neu-btn cursor-pointer rounded-xl px-2 py-1 text-[11px] font-semibold text-foreground", ACTION_SIZE)}
                                            >
                                                Reset password
                                            </button>
                                            <button
                                                onClick={() => (user.isActive ? setDeactivateTarget(user) : void toggleActive(user))}
                                                className={cn(
                                                    "cursor-pointer rounded-[4px] border px-2 py-1 text-[11px] font-semibold",
                                                    ACTION_SIZE,
                                                    user.isActive
                                                        ? "border-destructive/30 bg-danger-soft text-destructive"
                                                        : "border-ok/30 bg-ok-soft text-ok",
                                                )}
                                            >
                                                {user.isActive ? "Deactivate" : "Reactivate"}
                                            </button>
                                        </>
                                    )}
                                </span>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {(modal === "add" || modal === "edit") && (
                <Modal title={modal === "add" ? "Add User" : `Edit ${editingUser?.username}`} onClose={closeModal}>
                    {formError && (
                        <p className="mb-4 rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-[12px] font-medium text-destructive">
                            {formError}
                        </p>
                    )}
                    <div className="flex flex-col gap-3.5">
                        {modal === "add" && (
                            <div>
                                <p className="mb-[5px] text-xs font-medium text-muted-foreground">Username</p>
                                <input
                                    value={form.username}
                                    onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))}
                                    placeholder="e.g. mgr-newbranch"
                                    className={inputClass}
                                />
                            </div>
                        )}
                        <div>
                            <p className="mb-[5px] text-xs font-medium text-muted-foreground">Email</p>
                            <input
                                value={form.email}
                                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                                placeholder="name@example.com" type="email"
                                className={inputClass}
                            />
                        </div>
                        <div>
                            <p className="mb-[5px] text-xs font-medium text-muted-foreground">Role</p>
                            {modal === "add" ? (
                                <select aria-label="Role"
                                    value={form.role}
                                    onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as "owner" | "manager" }))}
                                    className={cn(inputClass, "cursor-pointer")}
                                >
                                    <option value="manager">Manager</option>
                                    <option value="owner">Owner</option>
                                </select>
                            ) : (
                                <input value={form.role === "owner" ? "Owner" : "Manager"} disabled className={cn(inputClass, "cursor-not-allowed opacity-60")} />
                            )}
                        </div>
                        {form.role === "manager" && (
                        <div>
                            <p className="mb-[5px] text-xs font-medium text-muted-foreground">Branch</p>
                            <select aria-label="Branch"
                                value={form.branchId}
                                onChange={(e) => setForm((f) => ({ ...f, branchId: e.target.value }))}
                                className={cn(inputClass, "cursor-pointer")}
                            >
                                {BRANCHES.map((branch) => (
                                    <option key={branch.id} value={branch.id}>{branch.name}</option>
                                ))}
                            </select>
                        </div>
                        )}
                        {modal === "edit" && (
                            <label className="flex cursor-pointer items-center gap-2 text-[13px] text-foreground">
                                <input
                                    type="checkbox"
                                    checked={form.isActive}
                                    onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                                />
                                Active
                            </label>
                        )}
                        <button
                            onClick={() => void submitForm()}
                            disabled={saving}
                            className="neu-btn-primary mt-1.5 w-full cursor-pointer rounded-xl p-3 text-[12px] font-bold disabled:opacity-60"
                        >
                            {saving ? "Saving…" : modal === "add" ? "Send invite" : "Save changes"}
                        </button>
                    </div>
                </Modal>
            )}

            {resetTarget && (
                <Modal title="Reset password" onClose={() => setResetTarget(null)}>
                    <p className="mb-5 text-[13px] text-muted-foreground">
                        Email a password reset link to <strong className="text-foreground">{resetTarget.username}</strong>? The link
                        works for 1 hour and signs them out everywhere.
                    </p>
                    <div className="flex gap-2.5">
                        <button
                            onClick={() => void confirmReset()}
                            disabled={resetting}
                            className="neu-btn-primary flex-1 cursor-pointer rounded-xl p-3 text-[12px] font-bold disabled:opacity-60"
                        >
                            {resetting ? "Sending…" : "Send link"}
                        </button>
                        <button
                            onClick={() => setResetTarget(null)}
                            className="neu-btn flex-1 cursor-pointer rounded-xl p-3 text-[12px] font-semibold text-muted-foreground"
                        >
                            Cancel
                        </button>
                    </div>
                </Modal>
            )}

            {deactivateTarget && (
                <ConfirmDialog
                    destructive
                    title="Deactivate this user?"
                    message={`${deactivateTarget.username} will no longer be able to sign in. You can reactivate the account at any time.`}
                    confirmLabel="Deactivate"
                    onCancel={() => setDeactivateTarget(null)}
                    onConfirm={() => {
                        setDeactivateTarget(null)
                        void toggleActive(deactivateTarget)
                    }}
                />
            )}

            {linkResult && (
                <Modal title={linkResult.kind === "invite" ? "Invite" : "Reset link"} onClose={() => setLinkResult(null)}>
                    <LinkSentPanel result={linkResult.result} kind={linkResult.kind} onDone={() => setLinkResult(null)} />
                </Modal>
            )}
        </Card>
    )
}
