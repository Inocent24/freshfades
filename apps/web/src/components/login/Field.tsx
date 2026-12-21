import { useId, type ChangeEvent, type KeyboardEvent, type ReactNode } from "react"
import { PasswordInput } from "@/components/login/PasswordInput"

/** Small labeled input used across the login, reset-password, and change-password panels. */
export function Field({
    label,
    type = "text",
    value,
    placeholder,
    onChange,
    onEnter,
    error,
    describedBy,
    autoComplete,
    hideKey,
}: {
    label: string
    type?: string
    value: string
    placeholder: string
    onChange: (value: string) => void
    onEnter?: () => void
    /** Field-level message shown under the input and announced as an alert. */
    error?: string
    /** Id of a message elsewhere on the page that describes this field (e.g. a form-level error). */
    describedBy?: string
    /** "username", "current-password" or "new-password" so password managers behave. */
    autoComplete?: "username" | "current-password" | "new-password" | "email"
    /** Password fields only: change it to hide the password again after sending. */
    hideKey?: number
}) {
    const errorId = useId()
    const describedIds = [error ? errorId : undefined, describedBy].filter(Boolean).join(" ") || undefined
    const inputProps = {
        value,
        placeholder,
        autoComplete,
        onChange: (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value),
        onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => event.key === "Enter" && onEnter?.(),
        "aria-invalid": error ? true : undefined,
        "aria-describedby": describedIds,
        className: "w-full rounded-xl border-none bg-background px-4 py-3 text-sm text-foreground outline-none neu-inset placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]",
    }
    const labelled = (input: ReactNode) => (
        <label className="block">
            <span className="mb-[7px] block text-[13px] font-medium text-muted-foreground">{label}</span>
            {input}
        </label>
    )
    return (
        <div>
            {type === "password" ? (
                <PasswordInput {...inputProps} hideKey={hideKey} label={labelled} />
            ) : (
                labelled(<input {...inputProps} type={type} />)
            )}
            {error && (
                <p id={errorId} role="alert" className="mt-1.5 text-[13px] font-medium text-destructive">
                    {error}
                </p>
            )}
        </div>
    )
}
