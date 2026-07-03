import { Button } from "@/components/ui/button"

function App() {
    return (
        <div className="dark min-h-screen bg-background flex flex-col items-center justify-center gap-4">
            <h1 className="text-4xl text-primary">FreshFades</h1>
            <p className="text-muted-foreground">Grooming, engineered.</p>
            <Button>Book Appointment</Button>
        </div>
    )
}

export default App