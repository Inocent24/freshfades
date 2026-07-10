import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { BARBER_ON_THE_GO_IMAGE } from "@/constants/images"

export function BarberOnTheGo() {
    return (
        <section className="overflow-hidden bg-background">
            <div className="mx-auto grid max-w-[1600px] grid-cols-1 lg:min-h-screen lg:grid-cols-2">
                <div className="relative h-[40vh] overflow-hidden lg:h-auto">
                    <div className="absolute inset-0 bg-gradient-to-br from-stone-800 via-stone-900 to-background" />
                    <div className="absolute inset-0 overflow-hidden">
                        <img
                            src={BARBER_ON_THE_GO_IMAGE}
                            alt="Barber-on-the-Go mobile service"
                            className="h-full w-full object-cover object-right-top"
                            style={{
                                animation: "kenBurnsBreath 8s ease-in-out infinite",
                                transformOrigin: "center center",
                            }}
                        />
                    </div>
                    <div className="absolute inset-0 bg-gradient-to-l from-background from-0% via-background/40 via-35% to-transparent to-60%" />
                    <div className="absolute inset-x-0 bottom-0 h-[100px] bg-gradient-to-t from-background to-transparent" />
                    <div className="absolute bottom-8 left-6 max-w-[200px] rounded-lg border border-primary/30 bg-black/70 px-[18px] py-3 backdrop-blur-md">
                        <p className="font-serif text-sm italic leading-[1.4] text-primary">Fresh cutz just a call away</p>
                    </div>
                </div>

                <div className="relative flex flex-col justify-center px-16 py-[72px] max-md:px-6">
                    <div className="mb-7 h-[3px] w-12 rounded-[4px] bg-primary" />

                    <h2 className="mb-1.5 font-serif text-[clamp(36px,5vw,64px)] font-bold leading-none text-foreground">Fresh Fades</h2>
                    <h2 className="mb-9 font-serif text-[clamp(36px,5vw,64px)] font-bold leading-none text-primary">Barber-on-the-Go</h2>

                    <div className="mb-9 flex flex-wrap gap-3">
                        <div className="inline-flex flex-col items-center justify-center rounded-[30px] border border-white/10 bg-white/[0.06] px-6 py-3">
                            <span className="text-[10px] font-semibold tracking-[1px] text-muted-foreground">AVAILABLE AT</span>
                            <span className="mt-0.5 text-[15px] font-bold text-foreground">All {BRANCHES.length} Branches</span>
                        </div>
                    </div>

                    <div className="mb-9 flex items-center gap-3.5">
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

                    <div>
                        <button
                            onClick={() => navigate("services", "view=mobile")}
                            className="cursor-pointer rounded-[4px] bg-primary px-9 py-3.5 text-xs font-bold tracking-[2px] text-primary-foreground hover:brightness-110 active:brightness-90"
                        >
                            BOOK MOBILE SERVICE
                        </button>
                    </div>
                </div>
            </div>
        </section>
    )
}
