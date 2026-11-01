import { BackButton, CancelButton, ContinueButton } from "@/components/booking/StepControls"

function Input({
    label,
    type,
    placeholder,
    value,
    onChange,
}: {
    label: string
    type: string
    placeholder: string
    value: string
    onChange: (value: string) => void
}) {
    return (
        <div>
            <label className="mb-2.5 block text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">{label}</label>
            <input
                type={type}
                placeholder={placeholder}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className="w-full rounded-[14px] border-2 border-ff-ink/70 bg-ff-paper px-4 py-3.5 font-sans text-[15px] text-foreground outline-none placeholder:text-muted-foreground focus:border-ff-ink"
            />
        </div>
    )
}

export function CustomerDetailsStep({
    contextLine,
    name,
    phone,
    onNameChange,
    onPhoneChange,
    onBack,
    onContinue,
    onCancel,
}: {
    /** "Branch · MK<total>" summary shown under the heading. */
    contextLine: string
    name: string
    phone: string
    onNameChange: (value: string) => void
    onPhoneChange: (value: string) => void
    onBack: () => void
    onContinue: () => void
    onCancel?: () => void
}) {
    return (
        <section className="min-h-[400px] bg-card px-12 pb-16 pt-[52px] max-md:px-6">
            <div className="mx-auto max-w-[680px]">
                <h2 className="mb-2 font-condensed text-[clamp(28px,4vw,44px)] uppercase leading-[0.92] text-foreground">Your Details</h2>
                <p className="mb-9 text-sm text-muted-foreground">{contextLine}</p>

                <div className="mb-5">
                    <Input label="FULL NAME" type="text" placeholder="e.g. Chisomo Banda" value={name} onChange={onNameChange} />
                </div>
                <div className="mb-9">
                    <Input label="PHONE NUMBER" type="tel" placeholder="e.g. +265 999 123 456" value={phone} onChange={onPhoneChange} />
                </div>

                <div className="flex gap-3">
                    <BackButton onClick={onBack} />
                    <ContinueButton enabled={name.trim().length > 1 && phone.trim().length > 0} onClick={onContinue}>
                        CONTINUE →
                    </ContinueButton>
                    <CancelButton onCancel={onCancel} />
                </div>
            </div>
        </section>
    )
}
