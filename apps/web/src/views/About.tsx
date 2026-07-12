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
        <div className="dark min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    <section className="relative overflow-hidden bg-neutral-950 px-[clamp(20px,5vw,48px)] pb-24 pt-24 text-center">
                        <div className="pointer-events-none absolute -top-[140px] -right-[100px] h-[460px] w-[460px] bg-[radial-gradient(circle,rgba(201,168,76,.08)_0%,transparent_68%)]" />
                        <div className="pointer-events-none absolute -bottom-[160px] -left-[120px] h-[520px] w-[520px] bg-[radial-gradient(circle,rgba(201,168,76,.05)_0%,transparent_68%)]" />
                        <div className="relative mx-auto max-w-[760px]">
                            <div className="mb-[22px] inline-flex items-center gap-2 rounded-[20px] border border-primary/25 bg-primary/[0.08] px-4 py-[7px]">
                                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                                <span className="text-[10px] font-bold tracking-[3px] text-primary">ABOUT US</span>
                            </div>
                            <h1 className="mb-4 font-serif text-[clamp(34px,5vw,58px)] leading-[1.12] text-foreground">
                                About FreshFades
                            </h1>
                            <p className="font-serif text-lg italic text-primary">Grooming, Engineered.</p>
                        </div>
                    </section>

                    <section className="bg-background px-[clamp(20px,5vw,48px)] py-20">
                        <div className="mx-auto max-w-[720px] text-center">
                            <h2 className="mb-5 font-serif text-2xl text-primary">Our Story</h2>
                            <p className="text-base leading-[1.8] text-muted-foreground">
                                FreshFades is Malawi&rsquo;s premium barbershop brand, built on the belief that every man
                                deserves a confident, sharp look. Founded with a passion for precision grooming, we have
                                grown to serve clients across three branches in Mulanje and Salima.
                            </p>
                        </div>
                    </section>

                    <section className="bg-neutral-950 px-[clamp(20px,5vw,48px)] py-20">
                        <div className="mx-auto max-w-[900px]">
                            <h2 className="mb-10 text-center font-serif text-2xl text-primary">Our Branches</h2>
                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                                {BRANCHES.map((branch) => (
                                    <div
                                        key={branch.id}
                                        className="rounded-xl border border-[rgba(201,168,76,0.2)] bg-[rgba(201,168,76,0.03)] p-6 text-center"
                                    >
                                        <p className="mb-2 font-serif text-lg text-foreground">{branch.name}</p>
                                        <p className="text-sm leading-[1.6] text-muted-foreground">{branch.teaserAddress[0]}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section className="bg-background px-[clamp(20px,5vw,48px)] py-20 text-center">
                        <div className="mx-auto max-w-[640px]">
                            <h2 className="mb-5 font-serif text-2xl text-primary">Our Mission</h2>
                            <p className="font-serif text-xl italic leading-[1.6] text-foreground">
                                &ldquo;To deliver a premium grooming experience that builds confidence, one cut at a time.&rdquo;
                            </p>
                        </div>
                    </section>

                    <section className="bg-neutral-950 px-[clamp(20px,5vw,48px)] py-20">
                        <div className="mx-auto max-w-[900px]">
                            <h2 className="mb-10 text-center font-serif text-2xl text-primary">Our Values</h2>
                            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                                {VALUES.map((value) => (
                                    <div key={value.title} className="text-center">
                                        <p className="mb-2 font-serif text-lg text-primary">{value.title}</p>
                                        <p className="text-sm leading-[1.6] text-muted-foreground">{value.body}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>

                    <section className="bg-background px-[clamp(20px,5vw,48px)] py-24 text-center">
                        <h2 className="mb-7 font-serif text-3xl text-foreground">Ready for your next cut?</h2>
                        <button
                            onClick={() => navigate("book")}
                            className="cursor-pointer rounded-[4px] bg-primary px-[54px] py-4 text-xs font-bold tracking-[2.5px] text-primary-foreground hover:brightness-110 active:brightness-90"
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
