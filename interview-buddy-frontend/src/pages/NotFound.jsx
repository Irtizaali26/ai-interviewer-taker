import { NavLink } from "react-router-dom"
import { Compass } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useAuthStore } from "@/store/useAuthStore"
import { ROUTES } from "@/config/constants"

const NotFound = () => {
  const token = useAuthStore((s) => s.token)

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Compass className="size-6" aria-hidden="true" />
      </span>
      <h1 className="text-lg font-semibold text-foreground">Page not found</h1>
      <p className="text-sm text-muted-foreground">The page you were looking for doesn't exist or has moved.</p>
      <Button render={<NavLink to={token ? ROUTES.DASHBOARD : ROUTES.LANDING} />}>
        {token ? "Back to Dashboard" : "Back to home"}
      </Button>
    </div>
  )
}

export default NotFound
