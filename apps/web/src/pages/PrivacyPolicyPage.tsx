import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"

interface Section {
    heading: string
    body: React.ReactNode
}

const SECTIONS: Section[] = [
    {
        heading: "Introduction",
        body: "FreshFades Shaves & Cuts is operated by Centalis. This policy explains what information we collect, how we use it, and the choices you have.",
    },
    {
        heading: "Information We Collect",
        body: (
            <ul className="list-disc space-y-1.5 pl-5">
                <li>Customer name</li>
                <li>Phone number</li>
                <li>Booking details</li>
                <li>Payment method (not credentials)</li>
                <li>Your internet (IP) address, device and browser type</li>
                <li>Pages you visit and the booking steps you complete, linked to a random ID saved in your browser</li>
            </ul>
        ),
    },
    {
        heading: "How We Use Your Information",
        body: (
            <ul className="list-disc space-y-1.5 pl-5">
                <li>Process bookings</li>
                <li>Generate business reports</li>
                <li>Improve our services</li>
                <li>See where visitors get stuck and fix errors</li>
            </ul>
        ),
    },
    {
        heading: "Who We Share It With",
        body: "Only FreshFades staff and managers who need it to operate. We do not sell your data or share it with third-party marketers.",
    },
    {
        heading: "Data Retention",
        body: (
            <ul className="list-disc space-y-1.5 pl-5">
                <li>Booking and payment records are kept for as long as the business needs them, including for accounting</li>
                <li>Visit records are kept to help us improve the website</li>
                <li>Staff accounts are kept until they are no longer needed</li>
                <li>Records are not deleted automatically</li>
            </ul>
        ),
    },
    {
        heading: "Data Security",
        body: (
            <ul className="list-disc space-y-1.5 pl-5">
                <li>Passwords are hashed with bcrypt</li>
                <li>Data is stored in a secured PostgreSQL database</li>
                <li>JWT tokens are used for authentication</li>
                <li>Staff sign-in details are saved in the browser until they sign out</li>
            </ul>
        ),
    },
    {
        heading: "Mobile Money Payments",
        body: "Payments are made directly to the owner's mobile money account (Mpamba/Airtel Money). FreshFades does not store or process payment credentials.",
    },
    {
        heading: "Information Saved in Your Browser",
        body: "We save a random visitor ID in your browser so we can count visits. For staff, we also save sign-in details and preferences.",
    },
    {
        heading: "Governing Law",
        body: "This policy is aligned with GDPR principles, Malawi's Electronic Transactions and Cyber Security Act (2016), and ISO/IEC 27001 information security best practices.",
    },
    {
        heading: "Contact",
        body: "For privacy concerns, contact FreshFades at any of our 3 branches.",
    },
]

export default function PrivacyPolicyPage() {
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
                                    Privacy Policy
                                </h1>
                                <p className="text-xs tracking-[0.5px] text-muted-foreground">Last updated: December 2026</p>
                            </div>

                            <div className="flex flex-col gap-10">
                                {SECTIONS.map((section) => (
                                    <div key={section.heading}>
                                        <h2 className="mb-2.5 font-condensed text-2xl font-normal uppercase leading-[0.92] text-foreground">{section.heading}</h2>
                                        <div className="text-sm leading-[1.75] text-muted-foreground">{section.body}</div>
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
