import { Component, type ErrorInfo, type ReactNode } from "react"
import { logAnalyticsEvent, redactSecrets, safePage } from "@/lib/analytics"

interface Props {
    children: ReactNode
}

interface State {
    hasError: boolean
}

/** Top-level render-error boundary. Logs to the analytics events table (event_type "error") and shows a minimal fallback instead of a blank white screen — runtime/async errors outside React's render are caught separately by useAnalytics()'s window listeners. */
export class ErrorBoundary extends Component<Props, State> {
    state: State = { hasError: false }

    static getDerivedStateFromError(): State {
        return { hasError: true }
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        void logAnalyticsEvent("error", {
            message: redactSecrets(error.message),
            page: safePage(),
            componentStack: info.componentStack ? redactSecrets(info.componentStack.slice(0, 500)) : undefined,
        })
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="flex min-h-screen items-center justify-center bg-background px-6 font-sans text-foreground">
                    <div className="text-center">
                        <h1 className="mb-2 font-serif text-2xl text-foreground">Something went wrong</h1>
                        <p className="mb-6 text-sm text-muted-foreground">Please refresh the page and try again.</p>
                        <button
                            onClick={() => window.location.reload()}
                            className="cursor-pointer rounded-full bg-ff-cobalt px-6 py-3 text-sm font-bold text-ff-porcelain"
                        >
                            Refresh
                        </button>
                    </div>
                </div>
            )
        }
        return this.props.children
    }
}
