import { useRoute } from "@/lib/router"
import LandingPage from "@/pages/LandingPage"
import ServicesPage from "@/pages/ServicesPage"
import LocationsPage from "@/pages/LocationsPage"
import LoginPage from "@/pages/LoginPage"
import BookingPage from "@/pages/BookingPage"
import GalleryPage from "@/pages/GalleryPage"

function App() {
    const route = useRoute()

    switch (route) {
        case "services":
            return <ServicesPage />
        case "gallery":
            return <GalleryPage />
        case "locations":
            return <LocationsPage />
        case "login":
            return <LoginPage />
        case "book":
            return <BookingPage />
        default:
            return <LandingPage />
    }
}

export default App
