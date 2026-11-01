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
            "FreshFades uses AI technology in our Try a Style feature — MediaPipe Face Mesh, an AI-powered facial landmark detection technology, overlays hairstyle previews onto your uploaded photo",
            "Your photos are processed entirely in your browser",
            "No photos are uploaded to our servers",
            "No photos are stored or shared",
            "The hairstyle reference images shown are AI-generated and used for visual reference only — they do not represent real individuals",
            "By using the Try a Style feature you acknowledge and accept the use of this AI technology",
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
        <div className="ff-landing min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main className="pt-[68px]">
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                    <section className="relative overflow-hidden bg-background px-[clamp(20px,5vw,48px)] pb-[104px] pt-24">
                        <div className="relative mx-auto max-w-[760px]">
                            <div className="mb-14 text-center">
                                <div className="mb-[22px] inline-flex items-center gap-2 rounded-full border-2 border-ff-ink bg-transparent px-4 py-[7px]">
                                    <span className="h-1.5 w-1.5 rounded-full bg-ff-ink" />
                                    <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-foreground">SUPPORT</span>
                                </div>
                                <h1 className="mb-4 font-condensed text-[clamp(44px,7vw,104px)] font-normal uppercase leading-[0.92] text-foreground">
                                    Terms of Service
                                </h1>
                                <p className="text-xs tracking-[0.5px] text-muted-foreground">Last updated: July 2026</p>
                            </div>

                            <div className="flex flex-col gap-10">
                                {SECTIONS.map((section) => (
                                    <div key={section.heading}>
                                        <h2 className="mb-2.5 font-condensed text-2xl font-normal uppercase leading-[0.92] text-foreground">{section.heading}</h2>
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
