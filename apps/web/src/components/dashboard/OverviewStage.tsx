import { useId, useLayoutEffect, useRef, useState } from "react"
import { cn } from "@/lib/utils"
import { useMediaQuery } from "@/lib/use-media-query"
import { useEscapeClose } from "@/lib/use-escape"

export interface StageTab {
    id: string
    label: string
    content: React.ReactNode
}

export interface StageTile {
    id: string
    /** Section name, as in the sidebar. */
    label: string
    icon: React.ReactNode
    /** Live number for the section ("8", "MK56000"). Leave out when there is nothing to count. */
    figure?: string
    /** What the figure counts, or a short note when there is no figure. */
    caption: string
    /** One sentence shown in the window when the tile is picked. */
    description: string
    onOpen: () => void
}

/** Icons for sections the quick-action set does not cover. */
export function PercentIcon() {
    return (
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M6 18L18 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <circle cx="7.5" cy="7.5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="16.5" cy="16.5" r="2.5" stroke="currentColor" strokeWidth="1.5" />
        </svg>
    )
}

export function WalletIcon() {
    return (
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="3.5" y="6" width="17" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
            <path d="M3.5 10h17M15.5 14.5h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    )
}

export function ReportIcon() {
    return (
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M6.5 3.5h8l3 3v13a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
            <path d="M9 11h6M9 14.5h6M9 17.5h3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    )
}

export function PeopleIcon() {
    return (
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="9" cy="8.5" r="3" stroke="currentColor" strokeWidth="1.5" />
            <path d="M3.5 19.5c0-3.2 2.5-5.5 5.5-5.5s5.500 2.300 5.500 5.500" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M15.5 5.800a3 3 0 0 1 0 5.400M17 14.300c2.100.7 3.500 2.600 3.500 5.200" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
    )
}

function TileFace({ tile, large }: { tile: StageTile; large?: boolean }) {
    return (
        <>
            <span className="flex items-start justify-between gap-2">
                <span className="text-[rgb(248_247_255/0.85)]">{tile.icon}</span>
                {tile.figure !== undefined && (
                    <span className={cn("font-semibold tabular-nums tracking-[-0.02em]", large ? "text-[26px] leading-none" : "text-lg leading-none")}>
                        {tile.figure}
                    </span>
                )}
            </span>
            <span className="mt-auto block text-left">
                <span className={cn("block font-medium", large ? "text-[17px]" : "text-[13px]")}>{tile.label}</span>
                <span className="mt-0.5 block text-[11px] text-[rgb(248_247_255/0.92)]">{tile.caption}</span>
            </span>
        </>
    )
}

/**
 * The overview's top section. A framed window shows one tab at a time; beside it sits a wall of section
 * tiles. On wide screens, picking a tile glides its card out over the window's edge and the window
 * describes that section, with a button to open it. On smaller screens a tile opens its section directly.
 */
export function OverviewStage({
    tabs,
    tiles,
    defaultTileId,
    label,
}: {
    tabs: StageTab[]
    /** Eight tiles: the first four fill the smaller left column, the last four the larger right column. */
    tiles: StageTile[]
    defaultTileId: string
    /** Accessible name for the tab list, e.g. "Mulanje overview". */
    label: string
}) {
    const wide = useMediaQuery("(min-width: 1280px)")
    const baseId = useId()
    const [tabIndex, setTabIndex] = useState(0)
    const [selectedId, setSelectedId] = useState(defaultTileId)
    const [showSection, setShowSection] = useState(false)
    const popRef = useRef<HTMLButtonElement>(null)
    const flyFrom = useRef<DOMRect | null>(null)
    const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

    const selected = tiles.find((tile) => tile.id === selectedId) ?? tiles[0]
    const sectionOpen = wide && showSection

    useEscapeClose(() => setShowSection(false), sectionOpen)

    // Glide the card from the picked tile's place to the pop-out spot (first, last, invert, play).
    useLayoutEffect(() => {
        const from = flyFrom.current
        const pop = popRef.current
        flyFrom.current = null
        if (!from || !pop || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
        const to = pop.getBoundingClientRect()
        pop.animate(
            [
                {
                    transformOrigin: "top left",
                    transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`,
                    opacity: 0.6,
                },
                { transformOrigin: "top left", transform: "none", opacity: 1 },
            ],
            { duration: 650, easing: "cubic-bezier(0.2, 0.85, 0.25, 1.05)" },
        )
    }, [selectedId])

    function pickTile(tile: StageTile, element: HTMLElement) {
        if (!wide) {
            tile.onOpen()
            return
        }
        if (tile.id !== selectedId) flyFrom.current = element.getBoundingClientRect()
        setSelectedId(tile.id)
        setShowSection(true)
    }

    function selectTab(index: number, focus = false) {
        const next = (index + tabs.length) % tabs.length
        setTabIndex(next)
        setShowSection(false)
        if (focus) tabRefs.current[next]?.focus()
    }

    const leftColumn = tiles.slice(0, 4)
    const rightColumn = tiles.slice(4)
    const activeTab = tabs[tabIndex]

    return (
        <section className="relative mb-8 xl:grid xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] xl:gap-x-24">
            <div className="relative">
                <div
                    role="tablist"
                    aria-label={label}
                    className="relative z-10 flex items-end gap-2.5 overflow-x-auto pl-4 pt-1 max-lg:gap-2 max-lg:pl-3"
                    onKeyDown={(event) => {
                        if (event.key === "ArrowRight") selectTab(tabIndex + 1, true)
                        else if (event.key === "ArrowLeft") selectTab(tabIndex - 1, true)
                        else return
                        event.preventDefault()
                    }}
                >
                    {tabs.map((tab, index) => {
                        const active = index === tabIndex && !sectionOpen
                        return (
                            <button
                                key={tab.id}
                                ref={(element) => {
                                    tabRefs.current[index] = element
                                }}
                                type="button"
                                role="tab"
                                id={`${baseId}-tab-${tab.id}`}
                                aria-selected={active}
                                aria-controls={`${baseId}-panel`}
                                tabIndex={index === tabIndex ? 0 : -1}
                                onClick={() => selectTab(index)}
                                className="ff-pill shrink-0"
                            >
                                {tab.label}
                            </button>
                        )
                    })}
                </div>

                <div className="ff-frame mt-3">
                    <div
                        id={`${baseId}-panel`}
                        role="tabpanel"
                        aria-labelledby={sectionOpen ? undefined : `${baseId}-tab-${activeTab.id}`}
                        aria-label={sectionOpen ? selected.label : undefined}
                        className="ff-pane flex min-h-[430px] flex-col p-7 max-lg:min-h-0 max-lg:p-5"
                    >
                        {sectionOpen ? (
                            <div key={`section-${selected.id}`} className="ff-pane-layer flex flex-1 flex-col justify-center pr-[160px]">
                                <p className="text-[13px] text-muted-foreground">
                                    {selected.figure !== undefined ? `${selected.figure} ${selected.caption}` : selected.caption}
                                </p>
                                <h2 className="mt-2 font-sans text-[clamp(30px,3.2vw,44px)] font-light leading-[1.08] tracking-[-0.015em] text-foreground">
                                    {selected.label}
                                </h2>
                                <p className="mt-3 max-w-[38ch] text-sm text-[rgb(248_247_255/0.85)]">{selected.description}</p>
                                <div className="mt-6 flex flex-wrap gap-3">
                                    <button
                                        type="button"
                                        onClick={selected.onOpen}
                                        className="neu-btn-primary cursor-pointer whitespace-nowrap rounded-full px-5 py-2.5 text-[13px] font-semibold"
                                    >
                                        Open {selected.label.toLowerCase()}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setShowSection(false)}
                                        className="neu-btn cursor-pointer whitespace-nowrap rounded-full px-5 py-2.5 text-[13px] font-semibold"
                                    >
                                        Back to {activeTab.label.toLowerCase()}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div key={activeTab.id} className="ff-pane-layer flex flex-1 flex-col">
                                {activeTab.content}
                            </div>
                        )}
                    </div>
                </div>

                {wide && (
                    <button
                        ref={popRef}
                        type="button"
                        onClick={selected.onOpen}
                        aria-label={`Open ${selected.label}`}
                        className="ff-pop absolute -right-[72px] top-[34px] z-30 flex h-[168px] w-[214px] flex-col p-4"
                    >
                        <TileFace tile={selected} large />
                        <svg
                            aria-hidden="true"
                            width="14"
                            height="14"
                            viewBox="0 0 14 14"
                            fill="none"
                            className="ff-pop-arrow absolute bottom-4 right-4"
                        >
                            <path d="M3 11L11 3M5 3h6v6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                )}
            </div>

            {/* Tile wall: on wide screens two columns, the right one larger; a 2-up (4-up on tablets) grid below that. */}
            <div className="max-xl:mt-5 max-xl:grid max-xl:grid-cols-2 max-xl:gap-3 md:max-xl:grid-cols-4 xl:flex xl:gap-3.5 xl:pt-[62px]">
                {[leftColumn, rightColumn].map((column, columnIndex) => (
                    <div
                        key={columnIndex}
                        className={cn("max-xl:contents xl:flex xl:flex-col xl:gap-3.5", columnIndex === 0 ? "xl:flex-[0.9] xl:pt-9" : "xl:flex-1")}
                    >
                        {column.map((tile) => {
                            const pulledOut = wide && tile.id === selectedId
                            return (
                                <button
                                    key={tile.id}
                                    type="button"
                                    onClick={(event) => pickTile(tile, event.currentTarget)}
                                    className={cn(
                                        "ff-tile flex min-h-[104px] flex-col p-3.5",
                                        columnIndex === 1 && "xl:min-h-[118px]",
                                        pulledOut && "invisible",
                                    )}
                                >
                                    <TileFace tile={tile} />
                                </button>
                            )
                        })}
                    </div>
                ))}
            </div>
        </section>
    )
}
