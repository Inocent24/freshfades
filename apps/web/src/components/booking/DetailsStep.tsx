import { useId, useState } from "react"
import { cn } from "@/lib/utils"
import { MALAWI_PHONE_ERROR, normalizeMalawiPhone } from "@/lib/phone"
import { BackButton, CancelButton, ContinueButton } from "@/components/booking/StepControls"
import { MalawiPhoneInput } from "@/components/MalawiPhoneInput"

function SummaryRow({ label, value, gold = false }: { label: string; value: string; gold?: boolean }) {
    return (
        <div className="flex justify-between gap-4">
            <span className="shrink-0 text-[13px] text-muted-foreground">{label}</span>
            <span className={cn("min-w-0 text-right [overflow-wrap:anywhere]", gold ? "font-condensed text-lg text-ff-ink" : "text-[13px] font-medium text-foreground")}>
                {value}
            </span>
        </div>
    )
}

function Input({
    label,
    type,
    placeholder,
    value,
    onChange,
    onBlur,
    error,
    autoComplete,
    maxLength,
}: {
    label: string
    type: string
    placeholder: string
    value: string
    onChange: (value: string) => void
    onBlur?: () => void
    error?: string
    autoComplete?: string
    maxLength?: number
}) {
    const inputId = useId()
    const errorId = useId()
    return (
        <div>
            <label htmlFor={inputId} className="mb-2.5 block text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">{label}</label>
            <input
                id={inputId}
                type={type}
                autoComplete={autoComplete}
                maxLength={maxLength}
                placeholder={placeholder}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                onBlur={onBlur}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                className="w-full rounded-[14px] border-2 border-ff-ink/70 bg-ff-paper px-4 py-3.5 font-sans text-[15px] text-foreground placeholder:text-muted-foreground focus:border-ff-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ff-ink"
            />
            {error && (
                <p id={errorId} role="alert" className="mt-2 text-[13px] font-medium text-destructive">
                    {error}
                </p>
            )}
        </div>
    )
}

export function DetailsStep({
    contextLine,
    summary,
    name,
    phone,
    onNameChange,
    onPhoneChange,
    mobile = false,
    location,
    onLocationChange,
    onBack,
    onConfirm,
    submitting = false,
    error = null,
}: {
    /** "Branch · Service · Barber" summary shown under the heading. */
    contextLine: string
    summary: { branch: string; service: string; barber: string; time: string; price: string }
    name: string
    phone: string
    onNameChange: (value: string) => void
    onPhoneChange: (value: string) => void
    /** Mobile bookings also ask where the barber should go. */
    mobile?: boolean
    location: string
    onLocationChange: (value: string) => void
    onBack: () => void
    onConfirm: () => void
    /** True while the booking is being posted to the API. */
    submitting?: boolean
    /** API failure message; selections stay intact so the customer can retry. */
    error?: string | null
}) {
    const [phoneTouched, setPhoneTouched] = useState(false)
    const phoneId = useId()
    const phoneErrorId = useId()
    const [confirmAttempted, setConfirmAttempted] = useState(false)
    const phoneValid = normalizeMalawiPhone(phone) !== null
    const phoneError = !phoneValid && (phoneTouched || confirmAttempted) ? MALAWI_PHONE_ERROR : undefined

    const locationValid = !mobile || location.trim().length >= 5

    const handleConfirm = () => {
        setConfirmAttempted(true)
        if (phoneValid && locationValid) onConfirm()
    }

    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className="mb-2 font-condensed text-[clamp(28px,4vw,44px)] uppercase leading-[0.92] text-foreground">Your Details</h2>
                <p className="mb-9 text-sm text-muted-foreground">{contextLine}</p>

                <div className="mb-5">
                    <Input label="FULL NAME" type="text" autoComplete="name" placeholder="e.g. Chisomo Banda" value={name} onChange={onNameChange} />
                </div>
                <div className={mobile ? "mb-5" : "mb-9"}>
                    <label htmlFor={phoneId} className="mb-2.5 block text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">
                        PHONE NUMBER
                    </label>
                    <MalawiPhoneInput
                        id={phoneId}
                        value={phone}
                        onChange={onPhoneChange}
                        onBlur={() => setPhoneTouched(true)}
                        invalid={!!phoneError}
                        describedBy={phoneError ? phoneErrorId : undefined}
                        className="w-full rounded-[14px] border-2 border-ff-ink/70 bg-ff-paper focus-within:border-ff-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ff-ink"
                        prefixClassName="border-r-2 border-ff-ink/20 font-sans text-[15px] text-foreground"
                        inputClassName="py-3.5 pl-3 pr-4 font-sans text-[15px] text-foreground placeholder:text-muted-foreground"
                    />
                    {phoneError && (
                        <p id={phoneErrorId} role="alert" className="mt-2 text-[13px] font-medium text-destructive">
                            {phoneError}
                        </p>
                    )}
                </div>

                {mobile && (
                    <div className="mb-9">
                        <Input
                            label="WHERE SHOULD WE COME?"
                            type="text"
                            autoComplete="street-address"
                            placeholder="e.g. Near Chitakale Market, blue gate"
                            maxLength={200}
                            value={location}
                            onChange={onLocationChange}
                        />
                    </div>
                )}

                <div className="mb-9 rounded-[20px] border-2 border-ff-ink bg-ff-paper px-[22px] py-5">
                    <p className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">BOOKING SUMMARY</p>
                    <div className="flex flex-col gap-2.5">
                        <SummaryRow label="Branch" value={summary.branch} />
                        <SummaryRow label="Service" value={summary.service} />
                        <SummaryRow label="Barber" value={summary.barber} />
                        <SummaryRow label="Time" value={summary.time} />
                        {mobile && <SummaryRow label="Location" value={location.trim()} />}
                        <SummaryRow label="Price" value={summary.price} gold />
                    </div>
                </div>

                <p className="mb-6 text-[13px] leading-relaxed text-muted-foreground">
                    By confirming, you agree to our{" "}
                    <a href="#/terms" target="_blank" rel="noopener" className="font-medium text-foreground underline underline-offset-2">
                        Terms of Service
                    </a>{" "}
                    and{" "}
                    <a href="#/privacy-policy" target="_blank" rel="noopener" className="font-medium text-foreground underline underline-offset-2">
                        Privacy Policy
                    </a>{" "}
                    (opens in a new tab).
                </p>

                {error && (
                    <div role="alert" className="mb-6 flex items-center gap-2.5 rounded-[20px] border-2 border-destructive bg-ff-paper px-4 py-3">
                        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
                            <circle cx="8" cy="8" r="7" className="stroke-destructive" strokeWidth="1.5" />
                            <path d="M8 5v4M8 10.5v.5" className="stroke-destructive" strokeWidth="1.5" strokeLinecap="round" />
                        </svg>
                        <p className="text-[13px] font-medium text-destructive">{error}</p>
                    </div>
                )}

                <div className="flex gap-3">
                    <BackButton onClick={onBack} />
                    <ContinueButton enabled={name.trim().length > 1 && phoneValid && locationValid && !submitting} onClick={handleConfirm}>
                        {submitting ? "BOOKING…" : "CONFIRM BOOKING"}
                    </ContinueButton>
                    <CancelButton />
                </div>
            </div>
        </section>
    )
}
