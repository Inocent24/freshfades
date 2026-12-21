import { forwardRef, useImperativeHandle, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react"
import { Eye, EyeOff } from "lucide-react"
import { cn } from "@/lib/utils"

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
    /** Draws the field's <label> around the input. The eye stays outside it, so the label's name and taps are unaffected. */
    label?: (input: ReactNode) => ReactNode
    /** Change this when the form is sent and the password is hidden again. */
    hideKey?: number
}

/** A password box with an eye button that shows or hides what was typed. */
export const PasswordInput = forwardRef<HTMLInputElement, Props>(function PasswordInput(
    { label, hideKey, className, ...props },
    ref,
) {
    const [show, setShow] = useState(false)
    const [lastHideKey, setLastHideKey] = useState(hideKey)
    if (hideKey !== lastHideKey) {
        setLastHideKey(hideKey)
        setShow(false)
    }
    const inputRef = useRef<HTMLInputElement>(null)
    const caret = useRef<[number, number] | null>(null)
    useImperativeHandle(ref, () => inputRef.current!, [])

    // Changing the type can move the caret, so put it back where it was.
    useLayoutEffect(() => {
        if (caret.current) inputRef.current?.setSelectionRange(...caret.current)
        caret.current = null
    }, [show])

    const toggle = () => {
        const el = inputRef.current
        if (el && el === document.activeElement) caret.current = [el.selectionStart ?? 0, el.selectionEnd ?? 0]
        setShow((value) => !value)
    }

    const input = (
        <input
            {...props}
            ref={inputRef}
            type={show ? "text" : "password"}
            className={cn(className, "pr-12 [&::-ms-reveal]:hidden")}
        />
    )

    return (
        <div className="relative">
            {label ? label(input) : input}
            <button
                type="button"
                disabled={props.disabled}
                aria-pressed={show}
                aria-label={show ? "Hide password" : "Show password"}
                onMouseDown={(event) => event.preventDefault()}
                onClick={toggle}
                // As tall as the input: its line plus padding and border, at the 16px size phones use too.
                className="absolute bottom-0 right-0 flex h-[calc(1.4286em+26px)] w-11 cursor-pointer items-center justify-center rounded-xl bg-transparent text-[14px] text-muted-foreground hover:text-foreground focus-visible:-outline-offset-2 focus-visible:outline-[var(--ring)]! max-md:text-[16px]"
            >
                {show ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
            </button>
        </div>
    )
})
