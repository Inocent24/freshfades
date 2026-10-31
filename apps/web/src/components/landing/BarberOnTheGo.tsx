import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { BARBER_ON_THE_GO_IMAGE } from "@/constants/images"

export function BarberOnTheGo() {
    return (
        <section className="overflow-hidden bg-ff-purple text-ff-beige">
            <div className="mx-auto grid max-w-[1600px] grid-cols-1 lg:min-h-screen lg:grid-cols-2">
                <div className="relative h-[40vh] overflow-hidden lg:h-auto">
                    <div className="absolute inset-0 bg-ff-ink" />
                    <div className="absolute inset-0 overflow-hidden">
                        <img
                            src={BARBER_ON_THE_GO_IMAGE}
                            alt="Barber-on-the-Go mobile service"
                            loading="lazy"
                            className="ken-burns-breathe absolute object-cover object-right-top"
                            style={{ top: "-2.5%", left: "-2.5%", width: "105%", height: "105%" }}
                        />
                    </div>
                    <div className="absolute bottom-8 left-6 max-w-[200px] rounded-none bg-ff-ink px-[18px] py-3">
                        <p className="font-serif text-sm italic leading-[1.4] text-ff-beige">Fresh cutz just a call away</p>
                    </div>
                </div>

                <div className="relative flex flex-col justify-center px-12 py-24 max-md:px-6 lg:py-32">
                    <div className="mb-7 h-[3px] w-12 rounded-none bg-ff-yellow" />

                    <h2 className="mb-1.5 font-condensed text-[clamp(36px,6vw,84px)] font-normal uppercase leading-[0.92] text-ff-beige">Fresh Fades</h2>
                    <h2 className="mb-9 font-condensed text-[clamp(36px,6vw,84px)] font-normal uppercase leading-[0.92] text-ff-beige">Barber-on-the-Go</h2>

                    <div className="mb-9 flex flex-wrap gap-3">
                        <div className="inline-flex flex-col items-center justify-center rounded-none bg-ff-beige px-6 py-3">
                            <span className="text-[10px] font-semibold tracking-[1px] text-ff-ink">AVAILABLE AT</span>
                            <span className="mt-0.5 text-[15px] font-bold text-ff-ink">All {BRANCHES.length} Branches</span>
                        </div>
                    </div>

                    <div className="mb-9 flex items-center gap-3.5">
                        <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-none bg-ff-beige text-ff-ink">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="text-ff-ink">
                                <rect x="1" y="11" width="22" height="10" rx="2" />
                                <path d="M6 11V7a6 6 0 0 1 12 0v4" />
                                <circle cx="12" cy="16" r="1.5" fill="currentColor" />
                            </svg>
                        </div>
                        <p className="text-[15px] leading-normal text-ff-beige">
                            We come to your <span className="font-semibold text-ff-beige">event, place of business or residence</span>
                        </p>
                    </div>

                    <div>
                        <button
                            onClick={() => navigate("services", "view=mobile")}
                            className="min-h-[44px] cursor-pointer rounded-none bg-ff-yellow px-9 py-3.5 font-condensed text-lg uppercase tracking-[0.06em] text-ff-ink transition-[transform,background-color] duration-150 hover:-translate-y-0.5 hover:bg-ff-beige active:translate-y-0"
                        >
                            BOOK MOBILE SERVICE
                        </button>
                    </div>
                </div>
            </div>
        </section>
    )
}
