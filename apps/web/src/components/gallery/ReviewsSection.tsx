import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { SEED_REVIEWS, type Review } from "@/constants/reviews"
import { Reveal } from "@/components/Reveal"

function Stars({ rating, className, light = false }: { rating: number; className?: string; light?: boolean }) {
    return (
        <div className={className}>
            <span className={light ? "text-ff-porcelain" : "text-ff-ink"}>{"★".repeat(rating)}</span>
            <span className={light ? "text-ff-porcelain/30" : "text-ff-ink/20"}>{"★".repeat(5 - rating)}</span>
        </div>
    )
}

function initialsOf(name: string) {
    const initials = name
        .split(" ")
        .map((word) => word[0])
        .join("")
        .replace(/[^A-Za-z]/g, "")
        .slice(0, 2)
        .toUpperCase()
    return initials || "A"
}

function ReviewModal({
    onClose,
    onSubmit,
}: {
    onClose: () => void
    onSubmit: (review: Omit<Review, "date">) => void
}) {
    const [rating, setRating] = useState(0)
    const [name, setName] = useState("")
    const [text, setText] = useState("")

    const canSubmit = rating > 0 && text.trim().length > 0

    return (
        <>
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                onClick={onClose}
                className="fixed inset-0 z-[1100] bg-ff-ink/60"
            />
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="fixed left-1/2 top-1/2 z-[1101] w-[min(480px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-[20px] border-2 border-ff-ink bg-ff-paper p-8 text-foreground"
            >
                <div className="mb-1.5 flex items-center justify-between">
                    <h3 className="font-condensed text-3xl font-normal uppercase leading-[0.92] text-foreground">Write a Review</h3>
                    <button
                        title="Close"
                        aria-label="Close"
                        onClick={onClose}
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-[14px] border-2 border-ff-ink/20 bg-card text-[15px] leading-none text-foreground hover:border-ff-ink"
                    >
                        ✕
                    </button>
                </div>
                <p className="mb-6 text-[13px] text-muted-foreground">Tell us about your experience at FreshFades.</p>

                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">YOUR RATING</p>
                <div className="mb-[22px] flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            title={`${star} star${star > 1 ? "s" : ""}`}
                            aria-label={`${star} star${star > 1 ? "s" : ""}`}
                            onClick={() => setRating(star)}
                            className={cn(
                                "flex h-[46px] w-[46px] cursor-pointer items-center justify-center rounded-[14px] text-[22px] transition-colors duration-150",
                                star <= rating
                                    ? "border-2 border-ff-ink bg-ff-ink text-ff-beige"
                                    : "border-2 border-ff-ink/20 bg-card text-ff-ink/20",
                            )}
                        >
                            ★
                        </button>
                    ))}
                </div>

                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">YOUR NAME</p>
                <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Chikondi B."
                    className="mb-[22px] w-full rounded-[14px] border-2 border-ff-ink/70 bg-ff-paper px-4 py-[13px] font-sans text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-ff-ink"
                />

                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">YOUR REVIEW</p>
                <textarea
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="How was the cut, the service, the vibe?"
                    rows={4}
                    className="mb-6 w-full resize-y rounded-[14px] border-2 border-ff-ink/70 bg-ff-paper px-4 py-[13px] font-sans text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus:border-ff-ink"
                />

                <button
                    disabled={!canSubmit}
                    onClick={() => onSubmit({ name: name.trim() || "Anonymous", rating, text: text.trim() })}
                    className={cn(
                        "min-h-[44px] w-full rounded-[14px] border-none p-4 font-condensed text-base uppercase tracking-[0.06em] transition-transform duration-200",
                        canSubmit
                            ? "cursor-pointer bg-ff-cobalt text-ff-porcelain hover:-translate-y-0.5"
                            : "cursor-not-allowed bg-ff-cobalt text-ff-porcelain opacity-40",
                    )}
                >
                    SUBMIT REVIEW
                </button>
            </motion.div>
        </>
    )
}

export function ReviewsSection() {
    const [userReviews, setUserReviews] = useState<Review[]>([])
    const [modalOpen, setModalOpen] = useState(false)

    const reviews = [...userReviews, ...SEED_REVIEWS]
    const average = reviews.reduce((total, review) => total + review.rating, 0) / reviews.length

    const submit = (review: Omit<Review, "date">) => {
        const date = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })
        setUserReviews((existing) => [{ ...review, date }, ...existing])
        setModalOpen(false)
    }

    return (
        <section className="bg-card px-12 py-20 max-md:px-6">
            <div className="mx-auto max-w-[1100px]">
                <p className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-muted-foreground">CUSTOMER REVIEWS</p>
                <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
                    <h2 className="font-condensed text-[clamp(36px,5vw,64px)] font-normal uppercase leading-[0.92] text-foreground">
                        What Our Clients Say
                    </h2>
                    <button
                        onClick={() => setModalOpen(true)}
                        className="min-h-[44px] cursor-pointer rounded-[14px] bg-ff-cobalt px-7 py-3.5 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-transform duration-150 hover:-translate-y-0.5"
                    >
                        WRITE A REVIEW
                    </button>
                </div>

                <div className="flex flex-wrap items-start gap-6">
                    <div className="min-w-[240px] flex-[0_0_260px] rounded-[20px] border-2 border-ff-ink bg-ff-electric-violet p-8 text-center max-md:flex-1">
                        <p className="font-condensed text-[72px] leading-[0.92] text-ff-porcelain">
                            {(Math.round(average * 10) / 10).toFixed(1)}
                            <span className="text-xl text-ff-porcelain">/5</span>
                        </p>
                        <Stars rating={Math.round(average)} className="my-3 text-lg tracking-[3px]" light />
                        <p className="text-xs tracking-[0.5px] text-ff-porcelain">
                            Based on {reviews.length} reviews
                        </p>
                    </div>

                    <div className="grid max-h-[600px] min-w-[300px] flex-1 grid-cols-[repeat(auto-fill,minmax(290px,1fr))] content-start gap-4 overflow-y-auto scroll-smooth pr-1 max-md:max-h-none max-md:overflow-visible max-md:pr-0">
                        {reviews.map((review, index) => (
                            <Reveal
                                key={`${review.name}-${index}`}
                                index={index}
                                className="rounded-[20px] border-2 border-ff-ink bg-background p-6 transition-transform duration-200 hover:-translate-y-1"
                            >
                                <div className="mb-3.5 flex items-center gap-3">
                                    <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-[10px] bg-ff-ink text-sm font-bold text-ff-beige">
                                        {initialsOf(review.name)}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-foreground">{review.name}</p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground">{review.date}</p>
                                    </div>
                                </div>
                                <Stars rating={review.rating} className="mb-3 text-sm tracking-[2px]" />
                                <p className="text-sm leading-[1.7] text-muted-foreground">{review.text}</p>
                            </Reveal>
                        ))}
                    </div>
                </div>
            </div>

            <AnimatePresence>
                {modalOpen && <ReviewModal onClose={() => setModalOpen(false)} onSubmit={submit} />}
            </AnimatePresence>
        </section>
    )
}
