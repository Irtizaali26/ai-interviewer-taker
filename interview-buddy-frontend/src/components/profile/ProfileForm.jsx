import { useState } from "react"
import { Check, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { updateProfile } from "@/api/profile.api"
import { INTERVIEW_TYPES, INTERVIEW_TYPE_LABELS } from "@/config/constants"

const DOMAIN_OPTIONS = Object.values(INTERVIEW_TYPES)

/**
 * @param {{ user: object, onSuccess: (user: object) => void }} props
 */
export function ProfileForm({ user, onSuccess }) {
  const [academicBackground, setAcademicBackground] = useState(
    user.profile?.academicBackground ?? "",
  )
  const [targetRoles, setTargetRoles] = useState(user.profile?.targetRoles ?? [])
  const [preferredDomains, setPreferredDomains] = useState(
    user.profile?.preferredDomains ?? [],
  )
  const [roleInput, setRoleInput] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const addRole = () => {
    const role = roleInput.trim()
    if (role && !targetRoles.includes(role)) {
      setTargetRoles([...targetRoles, role])
    }
    setRoleInput("")
  }

  const handleRoleKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault()
      addRole()
    }
  }

  const removeRole = (role) => {
    setTargetRoles(targetRoles.filter((r) => r !== role))
  }

  const toggleDomain = (domain) => {
    setPreferredDomains(
      preferredDomains.includes(domain)
        ? preferredDomains.filter((d) => d !== domain)
        : [...preferredDomains, domain],
    )
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    setError("")
    setLoading(true)
    try {
      const { user: updatedUser } = await updateProfile({
        academicBackground,
        targetRoles,
        preferredDomains,
      })
      onSuccess(updatedUser)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="profile-email">Email</Label>
        <Input id="profile-email" value={user.email} disabled readOnly />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="profile-academic-background">Academic Background</Label>
        <Input
          id="profile-academic-background"
          placeholder="e.g. BS Computer Science"
          value={academicBackground}
          onChange={(e) => setAcademicBackground(e.target.value)}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="profile-target-roles">Target Roles</Label>
        <div className="flex gap-2">
          <Input
            id="profile-target-roles"
            placeholder="e.g. Frontend Engineer"
            value={roleInput}
            onChange={(e) => setRoleInput(e.target.value)}
            onKeyDown={handleRoleKeyDown}
          />
          <Button type="button" variant="outline" onClick={addRole}>
            Add
          </Button>
        </div>
        {targetRoles.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {targetRoles.map((role) => (
              <Badge key={role} variant="secondary" className="gap-1">
                {role}
                <button
                  type="button"
                  onClick={() => removeRole(role)}
                  aria-label={`Remove ${role}`}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label>Preferred Domains</Label>
        <div className="flex flex-wrap gap-2">
          {DOMAIN_OPTIONS.map((domain) => {
            const selected = preferredDomains.includes(domain)
            return (
              <button
                key={domain}
                type="button"
                onClick={() => toggleDomain(domain)}
                aria-pressed={selected}
                className={cn(
                  "flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-sm transition-colors",
                  selected
                    ? "border-primary ring-2 ring-ring bg-primary/10 text-foreground"
                    : "border-border bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {selected && <Check className="size-3.5 text-primary" aria-hidden="true" />}
                {INTERVIEW_TYPE_LABELS[domain]}
              </button>
            )
          })}
        </div>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <Button type="submit" disabled={loading}>
        {loading ? "Saving…" : "Save Profile"}
      </Button>
    </form>
  )
}
