import { useLocation, useNavigate, NavLink } from "react-router-dom"

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { LoginForm } from "@/components/auth/LoginForm"
import { OAuthButtons } from "@/components/auth/OAuthButtons"
import { AuthLayout } from "@/components/auth/AuthLayout"
import { ROUTES } from "@/config/constants"

const Login = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from?.pathname ?? ROUTES.DASHBOARD

  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <CardTitle>Log In</CardTitle>
          <CardDescription>Welcome back — sign in to continue.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <LoginForm onSuccess={() => navigate(redirectTo, { replace: true })} />

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            OR
            <div className="h-px flex-1 bg-border" />
          </div>

          <OAuthButtons redirectTo={redirectTo} />
        </CardContent>
      </Card>

      <p className="text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <NavLink to={ROUTES.REGISTER} className="font-medium text-primary hover:underline">
          Register
        </NavLink>
      </p>
    </AuthLayout>
  )
}

export default Login
