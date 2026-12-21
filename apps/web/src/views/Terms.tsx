import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"

interface Section {
    heading: string
    items: string[]
}

const SECTIONS: Section[] = [
    {
        heading: "About these terms",
        items: [
            "These terms cover the FreshFades website and the services you book through it. FreshFades Shaves & Cuts runs the site. Centalis built it",
            "By using the site or booking an appointment, you agree to these terms",
        ],
    },
    {
        heading: "Bookings",
        items: [
            "Appointments must be cancelled at least 2 hours in advance",
            "Please arrive on time. We may give your slot to someone else if you are very late",
            "FreshFades reserves the right to refuse service",
        ],
    },
    {
        heading: "Pricing",
        items: [
            "Prices are in Malawian Kwacha (MWK)",
            "Prices may change without notice",
            "Final price is confirmed at the branch",
            "You pay at the branch, in cash or by Mpamba or Airtel Money. The site does not take payments",
            "Products shown in the Shop are for viewing only. Buy them in person at any branch",
        ],
    },
    {
        heading: "Your information",
        items: [
            "We collect your name and phone number to manage your booking. Read our Privacy Policy for the full details, including the services we use to run the site",
            "We do not sell your information",
        ],
    },
    {
        heading: "Photos and content",
        items: [
            "Photos in the gallery are uploaded by FreshFades staff. We ask a customer before posting their photo",
            "If you see a photo or content that is yours, or that should not be here, tell us at [CONTACT EMAIL] or at any branch and we will take it down quickly",
            "Please do not copy FreshFades photos, logo or text without asking us first",
        ],
    },
    {
        heading: "Liability",
        items: [
            "FreshFades is not liable for allergic reactions to products. Please tell your barber about any known sensitivities",
            "FreshFades is not responsible for items left at the premises",
            "We try to keep the site working and correct, but we cannot promise it will always be available or free of mistakes",
        ],
    },
    {
        heading: "Law",
        items: [
            "These terms follow the laws of Malawi, including consumer protection law",
            "This is a draft and has not yet been checked by a lawyer",
        ],
    },
    {
        heading: "Contact",
        items: ["For any disputes or queries, contact us at any of our three branches, or at [CONTACT EMAIL], phone [PHONE], address [BUSINESS ADDRESS]"],
    },
]

export default function TermsPage() {
    return (
        <div className="ff-landing min-h-screen overflow-x-hidden bg-background font-sans text-foreground">
            <Navbar />
            <main id="main-content" tabIndex={-1} className="pt-[68px] outline-none">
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
                                <p className="text-xs tracking-[0.5px] text-muted-foreground">Last updated: [DATE]</p>
                                <p className="mx-auto mt-3 max-w-[520px] rounded-xl border border-ff-ink/40 px-4 py-2 text-xs text-foreground">Draft — to be checked by a lawyer before launch</p>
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
