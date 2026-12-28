import { useState } from "react"
import { User, Mail, Lock, Eye, EyeOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { register } from "@/api/auth.api"
import { useAuthStore } from "@/store/useAuthStore"

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
// Letters only, with single spaces, hyphens or apostrophes between parts.
const NAME_RE = /^\p{L}+(?:[ '-]\p{L}+)*$/u

/** Mirrors validators/auth.validator.js on the backend so the user sees the error before submitting. */
const validate = ({ name, email, password }) => {
  const trimmedName = name.trim()
  if (trimmedName.length < 2) return "Name must be at least 2 characters."
  if (trimmedName.length > 50) return "Name must be at most 50 characters."
  if (!NAME_RE.test(trimmedName)) return "Name can only contain letters, spaces, hyphens and apostrophes."
  if (!EMAIL_RE.test(email)) return "Invalid email address."
  if (password.length < 8) return "Password must be at least 8 characters."
  return ""
}

/**
 * @param {{ onSuccess: () => void }} props - called after auth is stored
 */
export function RegisterForm({ onSuccess }) {
  const setAuth = useAuthStore((s) => s.setAuth)
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()

    const validationError = validate({ name, email, password })
    if (validationError) {
      setError(validationError)
      return
    }

    setError("")
    setLoading(true)
    try {
      const { user, token } = await register({ name, email, password })
      setAuth(user, token)
      onSuccess()
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="register-name">Name</Label>
        <div className="relative">
          <User
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="register-name"
            autoComplete="name"
            placeholder="Jane Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="pl-8"
            required
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="register-email">Email</Label>
        <div className="relative">
          <Mail
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="pl-8"
            required
          />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="register-password">Password</Label>
        <div className="relative">
          <Lock
            className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="register-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="pl-8 pr-8"
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          >
            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">At least 8 characters.</p>
      </div>

      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}

      <Button type="submit" disabled={loading} className="w-full">
        {loading ? "Creating account…" : "Create Account"}
      </Button>
    </form>
  )
}
