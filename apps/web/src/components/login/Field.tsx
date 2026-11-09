import { useId } from "react"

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
}) {
    const errorId = useId()
    const describedIds = [error ? errorId : undefined, describedBy].filter(Boolean).join(" ") || undefined
    return (
        <div>
            <label className="block">
                <span className="mb-[7px] block text-[13px] font-medium text-muted-foreground">{label}</span>
                <input
                    type={type}
                    value={value}
                    placeholder={placeholder}
                    autoComplete={autoComplete}
                    onChange={(event) => onChange(event.target.value)}
                    onKeyDown={(event) => event.key === "Enter" && onEnter?.()}
                    aria-invalid={error ? true : undefined}
                    aria-describedby={describedIds}
                    className="w-full rounded-xl border-none bg-background px-4 py-3 text-sm text-foreground outline-none neu-inset placeholder:text-muted-foreground/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                />
            </label>
            {error && (
                <p id={errorId} role="alert" className="mt-1.5 text-[13px] font-medium text-destructive">
                    {error}
                </p>
            )}
        </div>
    )
}
