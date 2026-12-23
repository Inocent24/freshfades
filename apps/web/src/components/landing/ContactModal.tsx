import { Dialog } from "@base-ui/react/dialog"
import { X } from "lucide-react"
import { BRANCHES } from "@/constants/branches"
import { SOCIAL_LINKS } from "@/constants/social"

/** Trigger that opens branch contact details in a modal without leaving the page. */
export function ContactModal({ className, label = "Contact Us" }: { className?: string; label?: string }) {
    return (
        <Dialog.Root>
            <Dialog.Trigger className={className}>
                {label}
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Backdrop className="fixed inset-0 z-[1100] bg-ff-ink/60 animate-in fade-in duration-200" />
                {/* Portal renders outside the .ff-landing wrapper, so re-scope the landing theme here. */}
                <Dialog.Popup className="ff-landing fixed left-1/2 top-1/2 z-[1101] max-h-[85vh] w-[min(92vw,520px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[20px] border-2 border-ff-ink bg-ff-paper p-8 font-sans text-foreground animate-in fade-in zoom-in-95 duration-200 max-md:p-6">
                    <div className="mb-7 flex items-start justify-between gap-4">
                        <div>
                            <Dialog.Title className="font-condensed text-[28px] uppercase leading-[0.92] text-foreground">Contact Us</Dialog.Title>
                            <Dialog.Description className="mt-1 text-xs text-muted-foreground">
                                Visit or call any of our three branches.
                            </Dialog.Description>
                        </div>
                        <Dialog.Close aria-label="Close" className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-[14px] bg-transparent text-muted-foreground hover:text-foreground">
                            <X className="h-4 w-4" />
                        </Dialog.Close>
                    </div>

                    <div className="flex flex-col gap-6">
                        {BRANCHES.map((branch) => (
                            <div key={branch.id} className="border-t border-ff-ink/15 pt-5 first:border-t-0 first:pt-0">
                                <h3 className="mb-2 text-[13px] font-medium text-foreground">{branch.name}</h3>
                                <p className="mb-2.5 text-xs leading-[1.6] text-muted-foreground">
                                    {branch.address.map((line) => (
                                        <span key={line} className="block">{line}</span>
                                    ))}
                                </p>
                                <p className="flex items-baseline gap-2">
                                    <span className="text-[12px] font-semibold tracking-[1px] text-muted-foreground">{branch.phoneLabel}</span>
                                    <a
                                        href={`tel:${branch.phone.replace(/\s/g, "")}`}
                                        className="text-[15px] font-bold tabular-nums text-foreground underline-offset-4 hover:underline max-md:inline-flex max-md:min-h-11 max-md:items-center"
                                    >
                                        {branch.phone}
                                    </a>
                                </p>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6 border-t border-ff-ink/15 pt-5">
                        <h3 className="mb-2 text-[13px] font-medium text-foreground">Follow us</h3>
                        <div className="flex flex-wrap gap-x-5 gap-y-2">
                            {SOCIAL_LINKS.map((link) => (
                                <a
                                    key={link.label}
                                    href={link.href}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[15px] font-bold text-foreground underline-offset-4 hover:underline"
                                >
                                    {link.label}
                                </a>
                            ))}
                        </div>
                    </div>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    )
}
