import { Dialog } from "@base-ui/react/dialog"
import { X } from "lucide-react"
import { BRANCHES } from "@/constants/branches"

/** Footer "Contact" link that opens branch contact details in a modal without leaving the page. */
export function ContactModal() {
    return (
        <Dialog.Root>
            <Dialog.Trigger className="relative cursor-pointer bg-transparent p-0 text-left text-sm text-muted-foreground hover:text-foreground before:absolute before:-top-3 before:-bottom-3 before:inset-x-0 before:content-['']">
                Contact Us
            </Dialog.Trigger>
            <Dialog.Portal>
                <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200" />
                {/* Portal renders outside the landing page's .dark wrapper, so re-scope the dark theme here. */}
                <Dialog.Popup className="dark fixed left-1/2 top-1/2 z-50 max-h-[85vh] w-[min(92vw,520px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-white/10 bg-neutral-950 p-8 font-sans text-foreground shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-md:p-6">
                    <div className="mb-7 flex items-start justify-between gap-4">
                        <div>
                            <Dialog.Title className="font-serif text-[22px] text-foreground">Contact Us</Dialog.Title>
                            <Dialog.Description className="mt-1 text-xs text-muted-foreground/80">
                                Visit or call any of our three branches.
                            </Dialog.Description>
                        </div>
                        <Dialog.Close className="cursor-pointer rounded-[4px] bg-transparent p-3 text-muted-foreground/80 hover:text-foreground">
                            <X className="h-4 w-4" />
                        </Dialog.Close>
                    </div>

                    <div className="flex flex-col gap-6">
                        {BRANCHES.map((branch) => (
                            <div key={branch.id} className="border-t border-white/5 pt-5 first:border-t-0 first:pt-0">
                                <h3 className="mb-2 text-[13px] font-medium text-foreground">{branch.name}</h3>
                                <p className="mb-2.5 text-xs leading-[1.6] text-muted-foreground">
                                    {branch.address.map((line) => (
                                        <span key={line} className="block">{line}</span>
                                    ))}
                                </p>
                                <p className="flex items-baseline gap-2">
                                    <span className="text-[10px] font-semibold tracking-[1px] text-primary">{branch.phoneLabel}</span>
                                    <a
                                        href={`tel:${branch.phone.replace(/\s/g, "")}`}
                                        className="text-[15px] font-bold tabular-nums text-foreground hover:text-primary"
                                    >
                                        {branch.phone}
                                    </a>
                                </p>
                            </div>
                        ))}
                    </div>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    )
}
