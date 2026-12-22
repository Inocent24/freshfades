import { navigate } from "@/lib/router"
import { BRANCHES } from "@/constants/branches"
import { BARBER_ON_THE_GO_IMAGE } from "@/constants/images"
import barberChair from "@/assets/tools/tool-barber-chair.webp"
import { ToolDecor } from "@/components/ToolDecor"

export function BarberOnTheGo() {
    return (
        <section className="overflow-hidden bg-ff-beige text-ff-ink">
            <div className="mx-auto grid max-w-[1600px] grid-cols-1 lg:min-h-screen lg:grid-cols-2">
                <div className="relative h-[40vh] overflow-hidden lg:h-auto">
                    <div className="absolute inset-0 bg-ff-paper" />
                    <div className="absolute inset-0 overflow-hidden">
                        <img
                            src={BARBER_ON_THE_GO_IMAGE}
                            alt="Barber-on-the-Go mobile service"
                            loading="lazy"
                            className="ken-burns-breathe absolute object-cover object-right-top"
                            style={{ top: "-2.5%", left: "-2.5%", width: "105%", height: "105%" }}
                        />
                    </div>
                    <div className="absolute bottom-8 left-6 max-w-[240px] rounded-[20px] bg-ff-teal px-[18px] py-3">
                        <p className="text-sm font-semibold leading-[1.4] text-ff-ink">Fresh cutz just a call away</p>
                    </div>
                </div>

                <div className="relative flex flex-col justify-center px-12 py-24 max-md:px-6 lg:py-32">

                    <h2 className="mb-9 font-condensed text-[clamp(36px,6vw,84px)] font-normal uppercase leading-[0.92] text-ff-ink">
                        <span className="mb-1.5 block">Fresh Fades</span>
                        <span className="block">Barber-on-the-Go</span>
                    </h2>

                    <div className="relative mb-9 flex flex-wrap gap-3">
                        <div className="inline-flex flex-col items-center justify-center rounded-[20px] bg-ff-paper px-6 py-3">
                            <span className="text-[13px] font-semibold text-ff-ink">Available at</span>
                            <span className="mt-0.5 text-base font-bold text-ff-ink">All {BRANCHES.length} Branches</span>
                        </div>
                        <ToolDecor src={barberChair} width={557} height={640} className="right-0 -top-3.5 h-[104px] xl:hidden" />
                    </div>

                    <div className="mb-9 flex items-center gap-3.5">
                        <div className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] bg-ff-paper text-ff-ink">
                            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="text-ff-ink">
                                <rect x="1" y="11" width="22" height="10" rx="2" />
                                <path d="M6 11V7a6 6 0 0 1 12 0v4" />
                                <circle cx="12" cy="16" r="1.5" fill="currentColor" />
                            </svg>
                        </div>
                        <p className="text-base leading-normal text-ff-ink">
                            We come to your <span className="font-semibold text-ff-ink">event, workplace or home</span>
                        </p>
                    </div>

                    <div>
                        <button
                            onClick={() => navigate("book", "view=mobile")}
                            className="min-h-[44px] cursor-pointer rounded-[14px] bg-ff-cobalt px-9 py-3.5 font-condensed text-lg uppercase tracking-[0.06em] text-ff-porcelain transition-[transform,background-color] duration-150 hover:-translate-y-0.5 active:translate-y-0 hover:brightness-95"
                        >
                            BOOK MOBILE SERVICE
                        </button>
                    </div>
                    <ToolDecor src={barberChair} width={557} height={640} className="hidden xl:block bottom-5 right-[50px] h-[min(310px,calc(50svh-150px))]" />
                </div>
            </div>
        </section>
    )
}
