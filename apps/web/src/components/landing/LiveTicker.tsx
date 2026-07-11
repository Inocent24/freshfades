import { BRANCHES } from "@/constants/branches"

interface TickerItem {
    name: string
    style: string
    branch: string
    ago: string
}

// Placeholder social proof until real booking events feed this.
const TICKER_ITEMS: TickerItem[] = [
    { name: "Chisomo B.", style: "Classic High Fade", branch: BRANCHES[1].name, ago: "8 min ago" },
    { name: "Takondwa M.", style: "Magic Powder Shave", branch: BRANCHES[0].name, ago: "22 min ago" },
    { name: "Kondwani P.", style: "Hair Designs", branch: BRANCHES[2].name, ago: "35 min ago" },
    { name: "Bright T.", style: "Haircut & Shave", branch: BRANCHES[1].name, ago: "41 min ago" },
    { name: "Mercy K.", style: "Facial Steaming", branch: BRANCHES[0].name, ago: "1 hr ago" },
    { name: "James C.", style: "Low Taper Fade", branch: BRANCHES[2].name, ago: "1.2 hrs ago" },
    { name: "Pilirani N.", style: "Beard Trim", branch: BRANCHES[0].name, ago: "2 hrs ago" },
    { name: "Violet N.", style: "Black Mask", branch: BRANCHES[1].name, ago: "2.5 hrs ago" },
]

function TickerRun({ ariaHidden = false }: { ariaHidden?: boolean }) {
    return (
        <div className="contents" aria-hidden={ariaHidden}>
            {TICKER_ITEMS.map((item) => (
                <div
                    key={`${item.name}-${item.ago}`}
                    className="flex shrink-0 items-center gap-2 border-r border-white/5 px-9"
                >
                    <div className="h-[7px] w-[7px] shrink-0 rounded-full bg-primary" />
                    <span className="whitespace-nowrap text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">{item.name}</span> just got a{" "}
                        <span className="text-primary">{item.style}</span> at {item.branch} · {item.ago}
                    </span>
                </div>
            ))}
        </div>
    )
}

export function LiveTicker() {
    return (
        <div className="overflow-hidden border-b border-white/5 bg-neutral-950 py-[11px]">
            <div className="ticker-track flex w-max animate-ticker">
                <TickerRun />
                <TickerRun ariaHidden />
            </div>
        </div>
    )
}
