import { cn } from "@/lib/utils"
import { navigate } from "@/lib/router"
import { BRANCHES, type Branch } from "@/constants/branches"
import { LOCATION_CARD_IMAGE } from "@/constants/images"
import { isOpenNow } from "@/lib/hours"

function DetailLabel({ children }: { children: React.ReactNode }) {
    return <p className="mb-1.5 text-[12px] font-semibold tracking-[2px] text-muted-foreground">{children}</p>
}

function LocationCard({ branch }: { branch: Branch }) {
    const open = isOpenNow(branch.hours)

    return (
        <div className="overflow-hidden rounded-[20px] border-2 border-ff-ink bg-ff-paper">
            <div className="relative h-[220px] overflow-hidden bg-ff-ink">
                <img
                    src={LOCATION_CARD_IMAGE[branch.id]}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    width={853}
                    height={640}
                    className="ken-burns absolute max-w-none object-cover object-center"
                    style={{
                        top: "-5%",
                        left: "-5%",
                        width: "110%",
                        height: "110%",
                    }}
                />
                <span
                    className={cn(
                        "absolute right-3.5 top-3.5 rounded-full px-2.5 py-[5px] text-[12px] font-bold tracking-[1.2px]",
                        open ? "bg-ff-teal-light text-ff-ink" : "bg-ff-ink text-ff-beige",
                    )}
                >
                    {open ? "OPEN NOW" : "CLOSED"}
                </span>
            </div>
            <div className="p-[26px] text-center">
                <div className="mb-[18px] flex items-center justify-center gap-[9px]">
                    <svg aria-hidden="true" width="12" height="16" viewBox="0 0 12 16" className="fill-ff-ink">
                        <path d="M6 0C3.24 0 1 2.24 1 5c0 4.25 5 11 5 11s5-6.75 5-11c0-2.76-2.24-5-5-5zm0 7a2 2 0 1 1 0-4 2 2 0 0 1 0 4z" />
                    </svg>
                    <h3 className="font-condensed text-2xl font-normal uppercase leading-[0.92] text-foreground">{branch.name}</h3>
                </div>

                <DetailLabel>BUSINESS HOURS</DetailLabel>
                <p className="mb-3.5 text-sm leading-[1.65] text-muted-foreground">
                    {branch.hours.map((line) => (
                        <span key={line} className="block">{line}</span>
                    ))}
                </p>

                <button
                    onClick={() => navigate("book", `branch=${branch.id}`)}
                    className="mx-auto block w-fit cursor-pointer min-h-[44px] rounded-[14px] bg-ff-cobalt px-6 py-3 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-colors hover:brightness-95"
                >
                    BOOK AT THIS LOCATION
                </button>
            </div>
        </div>
    )
}

export function LocationCards() {
    return (
        <section className="bg-card px-12 py-16 max-md:px-6">
            <div className="mx-auto grid max-w-[1100px] grid-cols-[repeat(auto-fit,minmax(300px,1fr))] items-start gap-5">
                {BRANCHES.map((branch) => (
                    <LocationCard key={branch.id} branch={branch} />
                ))}
            </div>
        </section>
    )
}
