import { useEffect, useState } from "react"
import { CheckCircle2 } from "lucide-react"

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ProfileForm } from "@/components/profile/ProfileForm"
import { getProfile } from "@/api/profile.api"
import { useAuthStore } from "@/store/useAuthStore"

const initials = (name) =>
  name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?"

const Profile = () => {
  const token = useAuthStore((s) => s.token)
  const setAuth = useAuthStore((s) => s.setAuth)
  const [user, setUser] = useState(null)
  const [error, setError] = useState("")
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    let cancelled = false

    getProfile()
      .then(({ user: fetchedUser }) => {
        if (!cancelled) setUser(fetchedUser)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })

    return () => {
      cancelled = true
    }
  }, [])

  const handleSuccess = (updatedUser) => {
    setUser(updatedUser)
    setAuth(updatedUser, token)
    setSaved(true)
  }

  return (
    <div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-6 lg:grid-cols-[minmax(0,260px)_1fr] lg:items-start">
      <Card className="lg:sticky lg:top-24">
        <CardContent className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-xl font-semibold text-primary">
            {initials(user?.name)}
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-semibold text-foreground">{user?.name ?? "—"}</p>
            <p className="text-xs text-muted-foreground">{user?.email ?? "—"}</p>
          </div>
          <Badge
            variant="outline"
            className={
              user?.isProfileComplete ? "text-score-strong" : "text-muted-foreground"
            }
          >
            {user?.isProfileComplete ? (
              <>
                <CheckCircle2 className="size-3" aria-hidden="true" />
                Profile complete
              </>
            ) : (
              "Profile incomplete"
            )}
          </Badge>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>
            Tell us about your background so interviews can be personalized.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && <p className="text-xs text-destructive">{error}</p>}

          {!user && !error && (
            <div className="flex flex-col gap-4">
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
              <Skeleton className="h-8 w-full" />
            </div>
          )}

          {user && (
            <ProfileForm
              key={user.updatedAt}
              user={user}
              onSuccess={handleSuccess}
            />
          )}

          {saved && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-score-strong">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
              Profile saved.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default Profile
