import { motion } from "motion/react"
import { Navbar } from "@/components/landing/Navbar"
import { Footer } from "@/components/landing/Footer"

interface Section {
    heading: string
    body: React.ReactNode
}

const SECTIONS: Section[] = [
    {
        heading: "Who we are",
        body: "FreshFades Shaves & Cuts is a barbershop with branches in Mulanje and Salima, Malawi. FreshFades runs this website and decides how your information is used. Centalis built the website and looks after the technical side for us. This page explains what we collect, why, and what you can ask us to do.",
    },
    {
        heading: "What we collect",
        body: (
            <ul className="list-disc space-y-1.5 pl-5">
                <li>When you book: your name, your phone number, the branch, barber, services, date and time</li>
                <li>Payment details recorded by staff: the amount and the method (cash, Mpamba or Airtel Money). We never see your mobile money PIN or any card details</li>
                <li>When you visit the site: your internet (IP) address, device and browser type, the pages you open and the booking steps you finish. These are tied to a random ID saved in your browser, not to your name</li>
                <li>Photos in our gallery: pictures of haircuts that staff upload. We only post a photo of a customer with their OK</li>
                <li>Staff and manager accounts: username, email address and a scrambled (hashed) password</li>
            </ul>
        ),
    },
    {
        heading: "Why we use it",
        body: (
            <ul className="list-disc space-y-1.5 pl-5">
                <li>To take and manage your booking and to contact you about it</li>
                <li>To keep sales and stock records and to pay barbers their commission</li>
                <li>To see where visitors get stuck on the site and to fix errors</li>
                <li>To let staff and managers sign in safely</li>
            </ul>
        ),
    },
    {
        heading: "Who sees it",
        body: "Only FreshFades staff and managers who need it for their work. We do not sell your data and we do not use it for advertising. To run the site we use these services, which store or carry data for us: Cloudflare (website hosting), Render (our server), Neon (our database, which also holds uploaded photos) and Brevo (sending staff emails). They only handle data to provide that service. Your data may be kept on servers outside Malawi.",
    },
    {
        heading: "Emails",
        body: "Customers do not get emails from us. The only emails the system sends go to staff and managers: a password reset link, an invitation to set up an account, and a note that a password was changed. These are needed to run the account. We do not send marketing or promotional emails, so there is nothing to unsubscribe from.",
    },
    {
        heading: "Cookies and browser storage",
        body: (
            <div className="space-y-2.5">
                <p>
                    This site does not use advertising cookies, social media trackers or Google Analytics. It saves a few small items in your browser (local storage) instead of cookies:
                </p>
                <ul className="list-disc space-y-1.5 pl-5">
                    <li>Visitor ID: a random code that lets our own counter tell visits apart. It is not linked to your name and it is not shared with anyone</li>
                    <li>Staff sign-in: when staff sign in, the site keeps their sign-in token, role and branch so they stay signed in. This is removed when they sign out</li>
                    <li>Small settings that make the site work, such as stock flags for managers and the last notification seen</li>
                </ul>
                <p>
                    The sign-in items are needed for the site to work. The visitor ID is only for our own simple visit counts. You can delete it at any time by clearing your browser data. Because we use no third-party trackers, we show no cookie pop-up. If we add any later, we will ask first.
                </p>
            </div>
        ),
    },
    {
        heading: "How long we keep it",
        body: (
            <ul className="list-disc space-y-1.5 pl-5">
                <li>Booking and payment records are kept as long as the business needs them, including for accounting</li>
                <li>Visit records are kept to help us improve the website</li>
                <li>Staff accounts are kept until they are no longer needed</li>
                <li>Records are not deleted automatically. Ask us and we will remove what we can</li>
            </ul>
        ),
    },
    {
        heading: "Keeping it safe",
        body: (
            <ul className="list-disc space-y-1.5 pl-5">
                <li>Passwords are stored scrambled (hashed), never as plain text</li>
                <li>Data is kept in a password-protected database and sent over a secure (HTTPS) connection</li>
                <li>Only signed-in staff can see bookings and reports</li>
                <li>No system is perfectly safe, so we cannot promise that nothing will ever go wrong</li>
            </ul>
        ),
    },
    {
        heading: "Mobile money payments",
        body: "You pay the owner directly through Mpamba or Airtel Money, or in cash at the branch. This site does not take payments and does not store payment credentials.",
    },
    {
        heading: "Children",
        body: "This site is for the general public and is not aimed at children under 13. A parent or guardian can book for a child. If you think a child gave us details by mistake, tell us and we will remove them.",
    },
    {
        heading: "Your choices",
        body: "You can ask to see the information we hold about you, to correct it, or to delete it. Contact any branch or use the contact details below. We will answer in a reasonable time.",
    },
    {
        heading: "The law",
        body: "We aim to follow Malawi law on data and online services, including the Data Protection Act 2024 and the Electronic Transactions and Cyber Security Act 2016. This is a draft policy and has not yet been checked by a lawyer.",
    },
    {
        heading: "Contact",
        body: "For privacy questions, visit any of our 3 branches, or write to [CONTACT EMAIL], phone [PHONE], address [BUSINESS ADDRESS].",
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
                                <p className="text-xs tracking-[0.5px] text-muted-foreground">Last updated: [DATE]</p>
                                <p className="mx-auto mt-3 max-w-[520px] rounded-xl border border-ff-ink/40 px-4 py-2 text-xs text-foreground">Draft — to be checked by a lawyer before launch</p>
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
