import { useLocation, useNavigate, NavLink } from "react-router-dom"

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { RegisterForm } from "@/components/auth/RegisterForm"
import { OAuthButtons } from "@/components/auth/OAuthButtons"
import { AuthLayout } from "@/components/auth/AuthLayout"
import { ROUTES } from "@/config/constants"

const Register = () => {
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from?.pathname ?? ROUTES.DASHBOARD

  return (
    <AuthLayout>
      <Card>
        <CardHeader>
          <CardTitle>Create Account</CardTitle>
          <CardDescription>Start practicing your interviews with SmartPrep.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <RegisterForm onSuccess={() => navigate(redirectTo, { replace: true })} />

          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <div className="h-px flex-1 bg-border" />
            OR
            <div className="h-px flex-1 bg-border" />
          </div>

          <OAuthButtons redirectTo={redirectTo} />
        </CardContent>
      </Card>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <NavLink to={ROUTES.LOGIN} className="font-medium text-primary hover:underline">
          Log In
        </NavLink>
      </p>
    </AuthLayout>
  )
}

export default Register
