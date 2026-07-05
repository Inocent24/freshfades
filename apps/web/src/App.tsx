import { useRoute } from "@/lib/router"
import LandingPage from "@/pages/LandingPage"
import ServicesPage from "@/pages/ServicesPage"

function App() {
    const route = useRoute()

    switch (route) {
        case "services":
            return <ServicesPage />
        default:
            return <LandingPage />
    }
}

export default App
