import { cn } from "@/lib/utils"

/** Malawi flag (black, red, green with the red rising sun), drawn so it renders the same on every OS. */
function MalawiFlag({ className }: { className?: string }) {
    const rays = Array.from({ length: 31 }, (_, i) => {
        const angle = Math.PI - (Math.PI * (i + 0.5)) / 31
        const x1 = 15 + Math.cos(angle) * 3.1
        const y1 = 6.9 - Math.sin(angle) * 3.1
        const x2 = 15 + Math.cos(angle) * 5.2
        const y2 = 6.9 - Math.sin(angle) * 5.2
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#ce1126" strokeWidth="0.45" />
    })
    return (
        <svg viewBox="0 0 30 20" className={className} aria-hidden="true">
            <rect width="30" height="6.67" fill="#000" />
            <rect y="6.67" width="30" height="6.67" fill="#ce1126" />
            <rect y="13.33" width="30" height="6.67" fill="#339e35" />
            {rays}
            <path d="M11.9 6.9a3.1 3.1 0 0 1 6.2 0z" fill="#ce1126" />
        </svg>
    )
}

/** The digits typed after the fixed +265, from a stored value like "+265999123456" or "". */
function localPart(value: string) {
    return value.replace(/^\s*(?:\+265|00265)\s*/, "")
}

/**
 * Phone field with a fixed Malawi flag and +265 at the start; the customer types only the local
 * number. `value`/`onChange` carry the full number ("+265…"), or "" while the field is empty, so
 * validation with normalizeMalawiPhone works unchanged. A pasted "+265…"/"00265…"/"265…" prefix
 * and the leading 0 of the local format (0999 123 456) are dropped.
 */
export function MalawiPhoneInput({
    id,
    value,
    onChange,
    onBlur,
    invalid,
    describedBy,
    className,
    prefixClassName,
    inputClassName,
}: {
    id?: string
    value: string
    onChange: (value: string) => void
    onBlur?: () => void
    invalid?: boolean
    describedBy?: string
    /** Wrapper: border, background, radius and focus-within styles of the surrounding form. */
    className?: string
    prefixClassName?: string
    inputClassName?: string
}) {
    const handleChange = (raw: string) => {
        const local = raw
            .replace(/^\s*(?:\+?265|00265)/, "")
            .replace(/[^\d\s-]/g, "")
            .replace(/^\s*0/, "")
        // A Malawi number is exactly 9 digits after +265: stop accepting digits after the ninth
        // (spaces and dashes the person types between them are kept).
        let digits = 0
        let capped = ""
        for (const char of local) {
            if (/\d/.test(char)) {
                if (digits === 9) break
                digits++
            }
            capped += char
        }
        onChange(capped.trim() ? `+265 ${capped.trimStart()}` : "")
    }

    return (
        <div className={cn("flex items-stretch", className)}>
            <span className={cn("flex shrink-0 select-none items-center gap-2 pl-4 pr-3", prefixClassName)}>
                <MalawiFlag className="h-[14px] w-[21px] shrink-0 rounded-[2px] shadow-[0_0_0_1px_rgb(0_0_0/0.12)]" />
                <span className="tabular-nums">+265</span>
            </span>
            <input
                id={id}
                type="tel"
                inputMode="tel"
                autoComplete="tel-national"
                placeholder="999 123 456"
                value={localPart(value)}
                onChange={(event) => handleChange(event.target.value)}
                onBlur={onBlur}
                aria-invalid={invalid ? true : undefined}
                aria-describedby={describedBy}
                aria-label="Phone number after +265"
                className={cn("min-w-0 flex-1 bg-transparent outline-none", inputClassName)}
            />
        </div>
    )
}
