import { Component } from "react"
import { TriangleAlert } from "lucide-react"

import { Button } from "@/components/ui/button"

/**
 * Catches render errors in a page so one broken screen never blanks the whole
 * app. React only supports error boundaries as class components — the single
 * deliberate exception to the function-components rule.
 */
export class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    console.error("[app/error-boundary]", error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children

    // A failed lazy chunk (e.g. after a new deploy) is fixed by a full reload.
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-score-weak">
          <TriangleAlert className="size-6" aria-hidden="true" />
        </span>
        <h1 className="text-lg font-semibold text-foreground">Something went wrong on this page</h1>
        <p className="text-sm text-muted-foreground">
          Reloading usually fixes it. Your interviews and reports are saved on the server.
        </p>
        <Button onClick={() => window.location.reload()}>Reload page</Button>
      </div>
    )
  }
}
