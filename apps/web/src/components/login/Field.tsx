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
        <div>
            <p className="mb-[7px] text-[11px] font-semibold tracking-[0.5px] text-muted-foreground">{label}</p>
            <input
                type={type}
                value={value}
                placeholder={placeholder}
                onChange={(event) => onChange(event.target.value)}
                onKeyDown={(event) => event.key === "Enter" && onEnter?.()}
                className="w-full rounded-lg border border-input bg-card px-3.5 py-[11px] text-sm text-foreground outline-none transition-[border,box-shadow] duration-150 placeholder:text-muted-foreground/60 focus:border-primary focus:shadow-[0_0_0_3px_rgba(201,168,76,0.12)]"
            />
        </div>
    )
}
