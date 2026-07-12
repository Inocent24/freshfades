import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"

interface Section {
    heading: string
    items: string[]
}

const SECTIONS: Section[] = [
    {
        heading: "Bookings",
        items: [
            "Appointments must be cancelled at least 2 hours in advance",
            "Walk-ins are welcome subject to availability",
            "FreshFades reserves the right to refuse service",
        ],
    },
    {
        heading: "Reserve & Collect (Shop)",
        items: [
            "Orders are reserved for 48 hours after confirmation",
            "Collection only — no delivery",
            "Payment is made at the branch on collection",
        ],
    },
    {
        heading: "Pricing",
        items: [
            "Prices are in Malawian Kwacha (MWK)",
            "Prices may change without notice",
            "Final price is confirmed at the branch",
        ],
    },
    {
        heading: "Privacy",
        items: [
            "We collect your name and phone number for booking purposes only",
            "We do not share your information with third parties",
            "Booking history is stored securely",
        ],
    },
    {
        heading: "Use of Artificial Intelligence",
        items: [
            "FreshFades uses AI technology in our AR Try-On feature — MediaPipe Face Mesh, an AI-powered facial landmark detection technology, overlays hairstyle previews onto your uploaded photo",
            "Your photos are processed entirely in your browser",
            "No photos are uploaded to our servers",
            "No photos are stored or shared",
            "The hairstyle reference images shown are AI-generated and used for visual reference only — they do not represent real individuals",
            "By using the Try-On feature you acknowledge and accept the use of this AI technology",
        ],
    },
    {
        heading: "Liability",
        items: [
            "FreshFades is not liable for allergic reactions to products — customers should inform their barber of any known sensitivities",
            "FreshFades is not responsible for items left at the premises",
        ],
    },
    {
        heading: "Contact",
        items: ["For any disputes or queries, contact us directly at any of our three branches"],
    },
]

export default function TermsPage() {
    return (
        <div className="dark min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    <section className="relative overflow-hidden bg-neutral-950 px-[clamp(20px,5vw,48px)] pb-[104px] pt-24">
                        <div className="pointer-events-none absolute -top-[140px] -right-[100px] h-[460px] w-[460px] bg-[radial-gradient(circle,rgba(201,168,76,.08)_0%,transparent_68%)]" />
                        <div className="pointer-events-none absolute -bottom-[160px] -left-[120px] h-[520px] w-[520px] bg-[radial-gradient(circle,rgba(201,168,76,.05)_0%,transparent_68%)]" />

                        <div className="relative mx-auto max-w-[760px]">
                            <div className="mb-14 text-center">
                                <div className="mb-[22px] inline-flex items-center gap-2 rounded-[20px] border border-primary/25 bg-primary/[0.08] px-4 py-[7px]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                                    <span className="text-[10px] font-bold tracking-[3px] text-primary">SUPPORT</span>
                                </div>
                                <h1 className="mb-4 font-serif text-[clamp(30px,4.5vw,52px)] leading-[1.12] text-foreground">
                                    Terms of Service
                                </h1>
                                <p className="text-xs tracking-[0.5px] text-muted-foreground/50">Last updated: July 2026</p>
                            </div>

                            <div className="flex flex-col gap-10">
                                {SECTIONS.map((section) => (
                                    <div key={section.heading}>
                                        <h2 className="mb-2.5 font-serif text-xl text-primary">{section.heading}</h2>
                                        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-[1.75] text-muted-foreground">
                                            {section.items.map((item) => (
                                                <li key={item}>{item}</li>
                                            ))}
                                        </ul>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </section>
                </motion.div>
            </main>
            <Footer />
        </div>
    )
}
