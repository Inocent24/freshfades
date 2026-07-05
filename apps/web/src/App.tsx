import { useRoute } from "@/lib/router"
import LandingPage from "@/pages/LandingPage"
import ServicesPage from "@/pages/ServicesPage"
import LocationsPage from "@/pages/LocationsPage"
import LoginPage from "@/pages/LoginPage"
import BookingPage from "@/pages/BookingPage"
import GalleryPage from "@/pages/GalleryPage"
import ShopPage from "@/pages/ShopPage"
import ManagerDashboardPage from "@/pages/ManagerDashboardPage"

function App() {
    const route = useRoute()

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
        default:
            return <LandingPage />
    }
}

export default App
