import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { SEED_REVIEWS, type Review } from "@/constants/reviews"
import { Reveal } from "@/components/Reveal"

function Stars({ rating, className }: { rating: number; className?: string }) {
    return (
        <div className={className}>
            <span className="text-primary">{"★".repeat(rating)}</span>
            <span className="text-white/15">{"★".repeat(5 - rating)}</span>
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
                className="fixed inset-0 z-[1100] bg-black/70"
            />
            <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="fixed left-1/2 top-1/2 z-[1101] w-[min(480px,92vw)] -translate-x-1/2 -translate-y-1/2 rounded-[18px] border border-primary/25 bg-popover p-8 shadow-[0_32px_80px_rgba(0,0,0,0.6)]"
            >
                <div className="mb-1.5 flex items-center justify-between">
                    <h3 className="font-serif text-2xl text-foreground">Write a Review</h3>
                    <button
                        title="Close"
                        aria-label="Close"
                        onClick={onClose}
                        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/[0.12] bg-white/5 text-[15px] leading-none text-muted-foreground hover:text-foreground"
                    >
                        ✕
                    </button>
                </div>
                <p className="mb-6 text-[13px] text-muted-foreground">Tell us about your experience at FreshFades.</p>

                <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">YOUR RATING</p>
                <div className="mb-[22px] flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            title={`${star} star${star > 1 ? "s" : ""}`}
                            aria-label={`${star} star${star > 1 ? "s" : ""}`}
                            onClick={() => setRating(star)}
                            className={cn(
                                "flex h-[46px] w-[46px] cursor-pointer items-center justify-center rounded-[10px] text-[22px] transition-all duration-150",
                                star <= rating
                                    ? "border border-primary/50 bg-primary/15 text-primary"
                                    : "border border-white/[0.12] bg-white/[0.04] text-white/25",
                            )}
                        >
                            ★
                        </button>
                    ))}
                </div>

                <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">YOUR NAME</p>
                <input
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Chikondi B."
                    className="mb-[22px] w-full rounded-[10px] border border-white/[0.13] bg-white/5 px-4 py-[13px] font-sans text-sm text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"
                />

                <p className="mb-2.5 text-[10px] font-semibold tracking-[2px] text-primary">YOUR REVIEW</p>
                <textarea
                    value={text}
                    onChange={(event) => setText(event.target.value)}
                    placeholder="How was the cut, the service, the vibe?"
                    rows={4}
                    className="mb-6 w-full resize-y rounded-[10px] border border-white/[0.13] bg-white/5 px-4 py-[13px] font-sans text-sm leading-relaxed text-foreground outline-none placeholder:text-muted-foreground/50 focus:border-primary"
                />

                <button
                    disabled={!canSubmit}
                    onClick={() => onSubmit({ name: name.trim() || "Anonymous", rating, text: text.trim() })}
                    className={cn(
                        "w-full rounded-full border-none p-4 font-sans text-[13px] font-bold tracking-[2px] transition-all duration-200",
                        canSubmit
                            ? "cursor-pointer bg-primary text-primary-foreground hover:brightness-110 active:brightness-90"
                            : "cursor-not-allowed bg-white/[0.07] text-muted-foreground/60",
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
                <p className="mb-3.5 text-[10px] font-semibold tracking-[3.5px] text-primary">CUSTOMER REVIEWS</p>
                <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
                    <h2 className="font-serif text-[clamp(28px,4vw,44px)] leading-[1.15] text-foreground">
                        What Our Clients Say
                    </h2>
                    <button
                        onClick={() => setModalOpen(true)}
                        className="cursor-pointer rounded-full bg-primary px-7 py-3.5 font-sans text-xs font-bold tracking-[1.5px] text-primary-foreground hover:brightness-110 active:brightness-90"
                    >
                        WRITE A REVIEW
                    </button>
                </div>

                <div className="flex flex-wrap items-start gap-6">
                    <div className="min-w-[240px] flex-[0_0_260px] rounded-2xl border border-white/[0.08] bg-white/[0.035] p-8 text-center max-md:flex-1">
                        <p className="font-serif text-[56px] leading-none text-foreground">
                            {(Math.round(average * 10) / 10).toFixed(1)}
                            <span className="text-xl text-muted-foreground/60">/5</span>
                        </p>
                        <Stars rating={Math.round(average)} className="my-3 text-lg tracking-[3px]" />
                        <p className="text-xs tracking-[0.5px] text-muted-foreground">
                            Based on {reviews.length} reviews
                        </p>
                    </div>

                    <div className="grid max-h-[600px] min-w-[300px] flex-1 grid-cols-[repeat(auto-fill,minmax(290px,1fr))] content-start gap-4 overflow-y-auto scroll-smooth pr-1">
                        {reviews.map((review, index) => (
                            <Reveal
                                key={`${review.name}-${index}`}
                                index={index}
                                className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-6 transition-transform duration-200 hover:-translate-y-1"
                            >
                                <div className="mb-3.5 flex items-center gap-3">
                                    <div className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/[0.12] text-sm font-bold text-primary">
                                        {initialsOf(review.name)}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-foreground">{review.name}</p>
                                        <p className="mt-0.5 text-[11px] text-muted-foreground/60">{review.date}</p>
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
