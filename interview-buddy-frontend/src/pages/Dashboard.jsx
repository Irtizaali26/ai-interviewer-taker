import { useState } from "react"
import { NavLink } from "react-router-dom"
import {
  ArrowRight,
  Award,
  CalendarClock,
  Flame,
  Gauge,
  History as HistoryIcon,
  LineChart as LineChartIcon,
  Mic,
  Sparkles,
  Timer,
  TrendingUp,
} from "lucide-react"

import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { SessionList } from "@/components/dashboard/SessionList"
import { ScoreTrendChart } from "@/components/dashboard/ScoreTrendChart"
import { ActivityChart } from "@/components/dashboard/ActivityChart"
import { TypeProgress } from "@/components/dashboard/TypeProgress"
import { FocusAreas } from "@/components/dashboard/FocusAreas"
import { cn } from "@/lib/utils"
import { formatDelta } from "@/lib/format"
import { useApiResource } from "@/hooks/useApiResource"
import { useAuthStore } from "@/store/useAuthStore"
import { listSessions } from "@/api/interview.api"
import { getProgress } from "@/api/progress.api"
import { ROUTES } from "@/config/constants"

const RECENT_COUNT = 5

const buildTiles = (totals) => [
  { icon: Mic, label: "Sessions", value: totals.sessions },
  { icon: Gauge, label: "Average score", value: totals.averageScore ?? "—" },
  { icon: Award, label: "Best score", value: totals.bestScore ?? "—" },
  {
    icon: TrendingUp,
    label: "Improvement",
    value: typeof totals.improvement === "number" ? formatDelta(totals.improvement) : "—",
    tone: totals.improvement > 0 ? "text-score-strong" : totals.improvement < 0 ? "text-score-weak" : null,
    hint: "Latest vs first sessions",
  },
  { icon: Flame, label: "Day streak", value: totals.streakDays },
  { icon: Timer, label: "Minutes practised", value: totals.practiceMinutes },
  { icon: CalendarClock, label: "This week", value: totals.thisWeek },
]

const Dashboard = () => {
  const user = useAuthStore((s) => s.user)
  const isProfileComplete = user?.isProfileComplete
  const firstName = user?.name?.split(" ")[0]

  const [attempt, setAttempt] = useState(0)
  const { data, error, loading } = useApiResource(String(attempt), () =>
    Promise.all([getProgress(), listSessions({ limit: RECENT_COUNT })]),
  )
  const progress = data?.[0] ?? null
  const recent = data?.[1]?.sessions ?? []

  const tiles = progress ? buildTiles(progress.totals) : []
  const hasScores = progress?.timeline.length > 0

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

      {error && (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-destructive">{error}</p>
            <Button variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)}>
              Retry
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {(loading ? Array.from({ length: 7 }, (_, i) => ({ label: i })) : tiles).map((tile) => (
          <Card key={tile.label} className={cn(!loading && tile.label === "Improvement" && "col-span-2 sm:col-span-1")}>
            <CardContent className="flex flex-col gap-2">
              {loading ? (
                <>
                  <Skeleton className="size-8 rounded-lg" />
                  <Skeleton className="h-6 w-12" />
                  <Skeleton className="h-3 w-16" />
                </>
              ) : (
                <>
                  <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <tile.icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className={cn("text-xl font-semibold tabular-nums text-foreground", tile.tone)}>
                    {tile.value}
                  </span>
                  <span className="text-xs leading-tight text-muted-foreground" title={tile.hint}>
                    {tile.label}
                  </span>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <LineChartIcon className="size-4 text-primary" aria-hidden="true" />
            Score trend
          </CardTitle>
          <CardDescription>How your report-card scores change from session to session.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <Skeleton className="h-64 w-full" />
          ) : hasScores ? (
            <ScoreTrendChart timeline={progress.timeline} />
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-12 text-center">
              <LineChartIcon className="size-6 text-muted-foreground" aria-hidden="true" />
              <p className="text-sm text-muted-foreground">
                Your trend appears here after your first scored interview.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {!loading && progress && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Progress by subject</CardTitle>
              <CardDescription>Average report-card score for each interview type.</CardDescription>
            </CardHeader>
            <CardContent>
              {progress.byType.length ? (
                <TypeProgress byType={progress.byType} />
              ) : (
                <p className="text-sm text-muted-foreground">No scored interviews yet.</p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Weekly activity</CardTitle>
              <CardDescription>Practice sessions over the last eight weeks.</CardDescription>
            </CardHeader>
            <CardContent>
              <ActivityChart activity={progress.activity} />
            </CardContent>
          </Card>
        </div>
      )}

      {!loading && hasScores && (
        <Card>
          <CardHeader>
            <CardTitle>What to practise next</CardTitle>
            <CardDescription>Topics that keep coming up across your report cards.</CardDescription>
          </CardHeader>
          <CardContent>
            <FocusAreas weakAreas={progress.weakAreas} strengths={progress.strengths} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Recent Sessions</CardTitle>
          <CardDescription>Open a finished session to see its report card.</CardDescription>
          {recent.length > 0 && (
            <CardAction>
              <Button size="sm" variant="outline" render={<NavLink to={ROUTES.HISTORY} />}>
                <HistoryIcon className="size-4" aria-hidden="true" />
                View all
              </Button>
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : recent.length === 0 ? (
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
            <SessionList sessions={recent} />
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default Dashboard
