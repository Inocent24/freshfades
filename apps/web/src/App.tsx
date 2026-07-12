import { useRoute } from "@/lib/router"
import { Toaster } from "@/components/ui/toast"
import LandingPage from "@/pages/LandingPage"
import ServicesPage from "@/pages/ServicesPage"
import LocationsPage from "@/pages/LocationsPage"
import LoginPage from "@/pages/LoginPage"
import BookingPage from "@/pages/BookingPage"
import GalleryPage from "@/pages/GalleryPage"
import ShopPage from "@/pages/ShopPage"
import ManagerDashboardPage from "@/pages/ManagerDashboardPage"
import OwnerDashboardPage from "@/pages/OwnerDashboardPage"
import TryOnPage from "@/views/TryOn"
import ResetPasswordPage from "@/pages/ResetPasswordPage"
import ChangePasswordPage from "@/pages/ChangePasswordPage"
import PrivacyPolicyPage from "@/pages/PrivacyPolicyPage"
import TermsPage from "@/views/Terms"
import AboutPage from "@/views/About"

function App() {
    const route = useRoute()

    return (
        <>
            <Toaster />
            {renderRoute(route)}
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
            return <LoginPage />
        case "book":
            return <BookingPage />
        case "manager":
            return <ManagerDashboardPage />
        case "owner":
            return <OwnerDashboardPage />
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
