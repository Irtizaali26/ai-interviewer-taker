import { Navigate, Outlet, useLocation } from "react-router-dom"

import { useAuthStore } from "@/store/useAuthStore"
import { AppShell } from "@/components/layout/AppShell"
import { ROUTES } from "@/config/constants"

export function ProtectedRoute() {
  const token = useAuthStore((s) => s.token)
  const location = useLocation()

  if (!token) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  )
}
