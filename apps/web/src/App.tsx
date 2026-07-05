import { useRoute } from "@/lib/router"
import LandingPage from "@/pages/LandingPage"
import ServicesPage from "@/pages/ServicesPage"
import LocationsPage from "@/pages/LocationsPage"
import LoginPage from "@/pages/LoginPage"

function App() {
    const route = useRoute()

    switch (route) {
        case "services":
            return <ServicesPage />
        case "locations":
            return <LocationsPage />
        case "login":
            return <LoginPage />
        default:
            return <LandingPage />
    }
}

export default App
