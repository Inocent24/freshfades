import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { BARBER_ON_THE_GO_IMAGE } from "@/constants/images"

export function BarberOnTheGo() {
    return (
        <section className="overflow-hidden bg-background">
            <div className="mx-auto grid min-h-[680px] max-w-[1600px] grid-cols-1 lg:grid-cols-[1fr_420px]">
                <div className="relative flex flex-col justify-center px-16 py-[72px] max-md:px-6">
                    <div className="mb-7 h-[3px] w-12 rounded-[4px] bg-primary" />

                    <p className="mb-4 text-[10px] font-bold tracking-[4px] text-primary">INTRODUCING</p>
                    <h2 className="mb-1.5 font-serif text-[clamp(36px,5vw,64px)] font-bold leading-none text-foreground">Fresh Fades</h2>
                    <h2 className="mb-9 font-serif text-[clamp(36px,5vw,64px)] font-bold leading-none text-primary">Barber-on-the-Go</h2>

                    <div className="mb-9 flex flex-wrap gap-3">
                        <div className="inline-flex flex-col items-center justify-center rounded-[30px] border border-white/10 bg-white/[0.06] px-6 py-3">
                            <span className="text-[10px] font-semibold tracking-[1px] text-muted-foreground">AVAILABLE AT</span>
                            <span className="mt-0.5 text-[15px] font-bold text-foreground">All {BRANCHES.length} Branches</span>
                        </div>
                    </div>

                    <div className="mb-9 flex flex-col gap-3.5">
                        <div className="flex items-center gap-3.5">
                            <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="text-primary">
                                    <rect x="1" y="11" width="22" height="10" rx="2" />
                                    <path d="M6 11V7a6 6 0 0 1 12 0v4" />
                                    <circle cx="12" cy="16" r="1.5" fill="currentColor" />
                                </svg>
                            </div>
                            <p className="text-[15px] leading-normal text-muted-foreground">
                                We come to your <span className="font-semibold text-foreground">event, place of business or residence</span>
                            </p>
                        </div>
                        <div className="flex items-center gap-3.5">
                            <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="text-primary">
                                    <circle cx="12" cy="10" r="4" />
                                    <path d="M12 2C8.686 2 6 4.686 6 8c0 5.25 6 13 6 13s6-7.75 6-13c0-3.314-2.686-6-6-6z" />
                                </svg>
                            </div>
                            <p className="text-[15px] leading-normal text-muted-foreground">
                                {BRANCHES[1].teaserAddress[0].split(", ")[0]}, <span className="font-semibold text-foreground">Kamuzu Road, Salima</span>
                            </p>
                        </div>
                        <div className="flex items-center gap-3.5">
                            <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="text-primary">
                                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.15 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.06 1.24h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.09 9.17a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21 16z" />
                                </svg>
                            </div>
                            <div>
                                <p className="mb-1.5 text-[11px] italic text-muted-foreground/60">For Appointments</p>
                                <div className="flex flex-col gap-1.5">
                                    {BRANCHES.map((branch) => (
                                        <div key={branch.id} className="flex items-baseline gap-2">
                                            <span className="text-[10px] font-semibold tracking-[1px] text-primary">{branch.phoneLabel}</span>
                                            <span className="text-base font-bold tabular-nums text-foreground">{branch.phone}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4">
                        <button
                            onClick={() => navigate("book")}
                            className="cursor-pointer rounded-[4px] bg-primary px-9 py-3.5 text-xs font-bold tracking-[2px] text-primary-foreground hover:brightness-110 active:brightness-90"
                        >
                            BOOK MOBILE SERVICE
                        </button>
                        <div className="flex items-center gap-3">
                            <div className="flex items-center gap-1.5">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="text-primary">
                                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                                </svg>
                                <span className="text-xs text-muted-foreground">Fresh Fades Mw</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                                    <rect x="2" y="2" width="20" height="20" rx="5" />
                                    <circle cx="12" cy="12" r="4" />
                                    <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
                                </svg>
                                <span className="text-xs text-muted-foreground">@freshfadesmw</span>
                            </div>
                        </div>
                    </div>

                    <p className="mt-[22px] text-[10px] tracking-[0.5px] text-muted-foreground/30">Terms and Conditions Apply</p>
                </div>

                <div className="relative min-h-[420px] overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-br from-stone-800 via-stone-900 to-background" />
                    <div
                        className="absolute inset-0 bg-cover bg-top"
                        style={{ backgroundImage: `url('${BARBER_ON_THE_GO_IMAGE}')` }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-background from-0% via-background/40 via-35% to-transparent to-60%" />
                    <div className="absolute inset-x-0 bottom-0 h-[100px] bg-gradient-to-t from-background to-transparent" />
                    <div className="absolute bottom-8 right-6 max-w-[200px] rounded-lg border border-primary/30 bg-black/70 px-[18px] py-3 backdrop-blur-md">
                        <p className="font-serif text-sm italic leading-[1.4] text-primary">Fresh cutz just a call away</p>
                    </div>
                </div>
            </div>
        </section>
    )
}
