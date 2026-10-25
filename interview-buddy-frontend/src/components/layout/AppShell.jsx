import { Suspense } from "react"

import { Navbar } from "@/components/layout/Navbar"
import { ErrorBoundary } from "@/components/layout/ErrorBoundary"
import { Skeleton } from "@/components/ui/skeleton"

// Shown while a lazily-loaded page chunk downloads.
const PageFallback = () => (
  <div className="flex flex-col gap-4" aria-busy="true" aria-label="Loading page">
    <Skeleton className="h-10 w-1/3" />
    <Skeleton className="h-40 w-full" />
    <Skeleton className="h-64 w-full" />
  </div>
)

export function AppShell({ children }) {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-hidden bg-background text-foreground">
      <Navbar />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <ErrorBoundary>
          <Suspense fallback={<PageFallback />}>{children}</Suspense>
        </ErrorBoundary>
      </main>
    </div>
  )
}
