import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"
import { BRANCHES } from "@/constants/branches"
import { navigate } from "@/lib/router"

const VALUES = [
    { title: "Precision", body: "Every cut is executed with care and skill." },
    { title: "Confidence", body: "We help every client walk out feeling their best." },
    { title: "Community", body: "Proudly serving Malawi since day one." },
]

export default function AboutPage() {
    return (
        <div className="ff-landing min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main id="main-content" tabIndex={-1} className="pt-[68px] outline-none">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    <section className="relative overflow-hidden bg-background px-[clamp(20px,5vw,48px)] pb-24 pt-24 text-center">
                        <div className="relative mx-auto max-w-[760px]">
                            <div className="mb-[22px] inline-flex items-center gap-2 rounded-full border-2 border-ff-ink bg-transparent px-4 py-[7px]">
                                <span className="h-1.5 w-1.5 rounded-full bg-ff-ink" />
                                <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground">ABOUT US</span>
                            </div>
                            <h1 className="mb-4 font-condensed text-[clamp(44px,7vw,104px)] font-normal uppercase leading-[0.92] text-foreground">
                                About FreshFades
                            </h1>
                        </div>
                    </section>

                    <section className="bg-background px-[clamp(20px,5vw,48px)] py-20">
                        <div className="mx-auto max-w-[720px] text-center">
                            <h2 className="mb-5 font-condensed text-3xl font-normal uppercase leading-[0.92] text-foreground">Our Story</h2>
                            <p className="text-base leading-[1.8] text-muted-foreground">
                                FreshFades is Malawi&rsquo;s premium barbershop brand, built on the belief that every man
                                deserves a confident, sharp look. Founded with a passion for precision grooming, we have
                                grown to serve clients across three branches in Mulanje and Salima.
                            </p>
                        </div>
                    </section>

                    <section className="bg-card px-[clamp(20px,5vw,48px)] py-20">
                        <div className="mx-auto max-w-[900px]">
                            <h2 className="mb-10 text-center font-condensed text-3xl font-normal uppercase leading-[0.92] text-foreground">Our Branches</h2>
                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                                {BRANCHES.map((branch) => (
                                    <div
                                        key={branch.id}
                                        className="rounded-[20px] border-2 border-ff-ink bg-ff-paper p-6 text-center"
                                    >
                                        <p className="mb-2 font-condensed text-xl font-normal uppercase leading-[0.92] text-foreground">{branch.name}</p>
                                        <p className="text-sm leading-[1.6] text-muted-foreground">{branch.teaserAddress[0]}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section className="bg-background px-[clamp(20px,5vw,48px)] py-20 text-center">
                        <div className="mx-auto max-w-[640px]">
                            <h2 className="mb-5 font-condensed text-3xl font-normal uppercase leading-[0.92] text-foreground">Our Mission</h2>
                            <p className="font-serif text-xl italic leading-[1.6] text-foreground">
                                &ldquo;To deliver a premium grooming experience that builds confidence, one cut at a time.&rdquo;
                            </p>
                        </div>
                    </section>

                    <section className="bg-card px-[clamp(20px,5vw,48px)] py-20">
                        <div className="mx-auto max-w-[900px]">
                            <h2 className="mb-10 text-center font-condensed text-3xl font-normal uppercase leading-[0.92] text-foreground">Our Values</h2>
                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                                {VALUES.map((value) => (
                                    <div key={value.title} className="text-center">
                                        <p className="mb-2 font-condensed text-xl font-normal uppercase leading-[0.92] text-foreground">{value.title}</p>
                                        <p className="text-sm leading-[1.6] text-muted-foreground">{value.body}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section className="bg-background px-[clamp(20px,5vw,48px)] py-24 text-center">
                        <h2 className="mb-7 font-condensed text-4xl font-normal uppercase leading-[0.92] text-foreground">Ready for your next cut?</h2>
                        <button
                            onClick={() => navigate("book")}
                            className="min-h-[44px] cursor-pointer rounded-[14px] bg-ff-cobalt px-[54px] py-4 font-condensed text-base uppercase tracking-[0.06em] text-ff-porcelain transition-transform duration-150 hover:-translate-y-0.5"
                        >
                            BOOK NOW
                        </button>
                    </section>
                </motion.div>
            </main>
            <Footer />
        </div>
    )
}
