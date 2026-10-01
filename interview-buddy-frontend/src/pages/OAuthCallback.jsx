import { useEffect, useRef, useState } from "react"
import { useNavigate, useSearchParams, NavLink } from "react-router-dom"
import { Loader2, AlertCircle } from "lucide-react"

import { me } from "@/api/auth.api"
import { useAuthStore } from "@/store/useAuthStore"
import { OAUTH_REDIRECT_KEY } from "@/components/auth/OAuthButtons"
import { ROUTES } from "@/config/constants"

const ERROR_MESSAGES = {
  missing_code: "Sign-in was cancelled or the provider did not return a code.",
  invalid_state: "The sign-in request expired or is invalid. Please try again.",
  access_denied: "Sign-in was cancelled.",
}

const OAuthCallback = () => {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [signInError, setSignInError] = useState("")
  const ran = useRef(false)

  const token = searchParams.get("token")
  const errorParam = searchParams.get("error")
  const errorMessage = searchParams.get("message")
  const paramsError = errorParam
    ? (errorMessage || ERROR_MESSAGES[errorParam] || "Sign-in failed. Please try again.")
    : !token
      ? "Sign-in failed. Please try again."
      : ""

  useEffect(() => {
    if (ran.current || paramsError) return
    ran.current = true

    const finishSignIn = async () => {
      try {
        // Set the token first so the axios interceptor attaches it to /me.
        setAuth(null, token)
        const user = await me()
        setAuth(user, token)

        const redirectTo = sessionStorage.getItem(OAUTH_REDIRECT_KEY) ?? ROUTES.DASHBOARD
        sessionStorage.removeItem(OAUTH_REDIRECT_KEY)
        navigate(redirectTo, { replace: true })
      } catch {
        setAuth(null, null)
        setSignInError("Could not complete sign-in. Please try again.")
      }
    }

    finishSignIn()
  }, [paramsError, token, setAuth, navigate])

  const error = paramsError || signInError

  if (error) {
    return (
      <div className="mx-auto flex max-w-sm flex-1 flex-col items-center justify-center gap-4 text-center">
        <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <AlertCircle className="size-6" aria-hidden="true" />
        </span>
        <p className="text-sm text-destructive">{error}</p>
        <NavLink to={ROUTES.LOGIN} className="text-sm font-medium text-primary hover:underline">
          Back to Log In
        </NavLink>
      </div>
    )
  }

  return (
    <div className="mx-auto flex max-w-sm flex-1 flex-col items-center justify-center gap-4 text-center">
      <Loader2 className="size-8 animate-spin text-primary" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">Completing sign-in…</p>
    </div>
  )
}

export default OAuthCallback
