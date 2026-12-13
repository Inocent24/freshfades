import { lazy, Suspense } from "react"
import { useRoute } from "@/lib/router"
import { Toaster } from "@/components/ui/toast"
import { ErrorBoundary } from "@/components/ErrorBoundary"
import { BackToTop } from "@/components/BackToTop"
import { useAnalytics } from "@/lib/use-analytics"
import { useRouteEffects } from "@/lib/use-route-effects"
import LandingPage from "@/pages/LandingPage"
import { managerDashboard, ownerDashboard } from "@/lib/dashboard-pages"

// Every non-landing route is lazy-loaded so the initial bundle stays lean —
// the dashboards and the MediaPipe-heavy try-on only download when visited.
const ServicesPage = lazy(() => import("@/pages/ServicesPage"))
const LocationsPage = lazy(() => import("@/pages/LocationsPage"))
const LoginPage = lazy(() => import("@/pages/LoginPage"))
const BookingPage = lazy(() => import("@/pages/BookingPage"))
const GalleryPage = lazy(() => import("@/pages/GalleryPage"))
const ShopPage = lazy(() => import("@/pages/ShopPage"))
const TryOnPage = lazy(() => import("@/views/TryOn"))
const ResetPasswordPage = lazy(() => import("@/pages/ResetPasswordPage"))
const ChangePasswordPage = lazy(() => import("@/pages/ChangePasswordPage"))
const PrivacyPolicyPage = lazy(() => import("@/pages/PrivacyPolicyPage"))
const TermsPage = lazy(() => import("@/views/Terms"))
const AboutPage = lazy(() => import("@/views/About"))

function App() {
    const route = useRoute()
    useAnalytics()
    useRouteEffects(route)

    return (
        <>
            <Toaster />
            {/* Hard-coded dark placeholder: bg-background resolves to the LIGHT
                theme outside a .dark wrapper, which flashed white while lazy
                chunks loaded on the dark public routes. Matches the #111111
                pre-CSS background in index.html. */}
            <Suspense fallback={<div style={{ background: "#111111", minHeight: "100vh" }} />}>
                <ErrorBoundary>{renderRoute(route)}</ErrorBoundary>
            </Suspense>
            <BackToTop />
        </>
    )
}

function renderRoute(route: ReturnType<typeof useRoute>) {
    switch (route) {
        case "services":
            return <ServicesPage />
        case "gallery":
            return <GalleryPage />
        case "locations":
            return <LocationsPage />
        case "shop":
            return <ShopPage />
        case "login":
        case "admin":
            return <LoginPage />
        case "book":
            return <BookingPage />
        case "manager":
            return <managerDashboard.Page />
        case "owner":
            return <ownerDashboard.Page />
        case "try-on":
            return <TryOnPage />
        case "reset-password":
            return <ResetPasswordPage />
        case "change-password":
            return <ChangePasswordPage />
        case "privacy-policy":
            return <PrivacyPolicyPage />
        case "terms":
            return <TermsPage />
        case "about":
            return <AboutPage />
        default:
            return <LandingPage />
    }
}

export default App
