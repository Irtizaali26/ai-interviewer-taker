import { useEffect, useMemo, useState } from "react"
import { NavLink } from "react-router-dom"
import { ArrowRight, CalendarClock, Gauge, Mic, Sparkles } from "lucide-react"

import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { SessionList } from "@/components/dashboard/SessionList"
import { ScoreBar } from "@/components/report/ScoreBar"
import { useAuthStore } from "@/store/useAuthStore"
import { listSessions } from "@/api/interview.api"
import { INTERVIEW_TYPE_LABELS, ROUTES, SESSION_STATUS } from "@/config/constants"

const WEEK_MS = 7 * 24 * 60 * 60 * 1000

const computeStats = (sessions) => {
  const ended = sessions.filter(
    (s) => s.status === SESSION_STATUS.COMPLETED || s.status === SESSION_STATUS.INTERRUPTED,
  )
  const scored = sessions.filter((s) => typeof s.report?.overallScore === "number")
  const average = scored.length
    ? Math.round(scored.reduce((sum, s) => sum + s.report.overallScore, 0) / scored.length)
    : null
  // Compare against a timestamp captured once per computation (keeps render pure).
  const weekAgo = new Date().getTime() - WEEK_MS
  const thisWeek = sessions.filter((s) => new Date(s.createdAt).getTime() >= weekAgo).length

  const byType = {}
  for (const s of scored) {
    byType[s.type] ??= []
    byType[s.type].push(s.report.overallScore)
  }
  const perType = Object.entries(byType).map(([type, scores]) => ({
    type,
    average: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    count: scores.length,
  }))

  return { completed: ended.length, average, thisWeek, perType }
}

const Dashboard = () => {
  const user = useAuthStore((s) => s.user)
  const isProfileComplete = user?.isProfileComplete
  const firstName = user?.name?.split(" ")[0]

  const [sessions, setSessions] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    listSessions()
      .then(({ sessions: list }) => {
        if (!cancelled) setSessions(list)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const stats = useMemo(() => computeStats(sessions), [sessions])

  const tiles = [
    { icon: Mic, label: "Sessions completed", value: stats.completed },
    { icon: Gauge, label: "Average score", value: stats.average ?? "—" },
    { icon: CalendarClock, label: "This week", value: stats.thisWeek },
  ]

  return (
    <div className="flex flex-col gap-6">
      <Card className="relative overflow-hidden bg-radial-glow">
        <CardHeader className="gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" aria-hidden="true" />
            Welcome back
          </span>
          <CardTitle className="text-2xl">
            {firstName ? `Ready to practice, ${firstName}?` : "Ready to practice?"}
          </CardTitle>
          <CardDescription>
            Pick a track and a persona, and hold a real spoken mock interview in under five minutes.
          </CardDescription>
          <CardAction className="row-start-1 self-center">
            <Button render={<NavLink to={ROUTES.INTERVIEW_SETUP} />}>
              Start New Interview
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </CardAction>
        </CardHeader>
      </Card>

      {isProfileComplete === false && (
        <Card>
          <CardHeader>
            <CardTitle>Complete your profile</CardTitle>
            <CardDescription>
              Add your academic background, target roles, and preferred domains
              so interviews can be personalized to you.
            </CardDescription>
            <CardAction>
              <Button size="sm" variant="outline" render={<NavLink to={ROUTES.PROFILE} />}>
                Complete Profile
              </Button>
            </CardAction>
          </CardHeader>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {tiles.map(({ icon: Icon, label, value }) => (
          <Card key={label}>
            <CardContent className="flex items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              <div className="flex flex-col">
                {loading ? (
                  <Skeleton className="h-6 w-10" />
                ) : (
                  <span className="text-lg font-semibold tabular-nums text-foreground">{value}</span>
                )}
                <span className="text-xs text-muted-foreground">{label}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {stats.perType.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Progress by subject</CardTitle>
            <CardDescription>Average report-card score for each interview type.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {stats.perType.map(({ type, average, count }) => (
              <ScoreBar
                key={type}
                label={INTERVIEW_TYPE_LABELS[type]}
                value={average}
                hint={`${count} scored session${count === 1 ? "" : "s"}`}
              />
            ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Recent Sessions</CardTitle>
          <CardDescription>Open a finished session to see its report card.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : sessions.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border py-10 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Mic className="size-5" aria-hidden="true" />
              </span>
              <p className="text-sm text-muted-foreground">No interviews yet — start your first one.</p>
              <Button size="sm" variant="outline" render={<NavLink to={ROUTES.INTERVIEW_SETUP} />}>
                Start New Interview
              </Button>
            </div>
          ) : (
            <SessionList sessions={sessions.slice(0, 10)} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default Dashboard
