/** Small labeled input used across the login, reset-password, and change-password panels. */
export function Field({
    label,
    type = "text",
    value,
    placeholder,
    onChange,
    onEnter,
}: {
    label: string
    type?: string
    value: string
    placeholder: string
    onChange: (value: string) => void
    onEnter?: () => void
}) {
    return (
        <label className="block">
            <span className="mb-[7px] block text-[13px] font-medium text-muted-foreground">{label}</span>
            <input
                type={type}
                value={value}
                placeholder={placeholder}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && onEnter?.()}
                className="w-full rounded-xl border-none bg-background px-4 py-3 text-sm text-foreground outline-none neu-inset placeholder:text-muted-foreground/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
            />
        </label>
    )
}
