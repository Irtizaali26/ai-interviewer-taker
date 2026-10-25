import { useCallback, useEffect, useState } from "react"
import { NavLink, useParams } from "react-router-dom"
import {
  ArrowLeft,
  ChevronDown,
  Gauge,
  Lightbulb,
  PlayCircle,
  RefreshCw,
  Sparkles,
  ThumbsUp,
  TriangleAlert,
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ScoreGauge } from "@/components/report/ScoreGauge"
import { ScoreBar } from "@/components/report/ScoreBar"
import { cn } from "@/lib/utils"
import { scoreBand, SCORE_TEXT } from "@/lib/score"
import { getReport, regenerateReport } from "@/api/report.api"
import {
  DIFFICULTY_LABELS,
  INTERVIEW_TYPE_LABELS,
  PERSONA_LABELS,
  ROUTES,
  SCORING_ENGINE_LABELS,
  SCORING_ENGINES,
  interviewRoute,
  replayRoute,
} from "@/config/constants"

const EMPTY_STATE = {
  not_finished: {
    title: "This interview hasn't finished yet",
    body: "Complete or end the interview to generate its report card.",
  },
  no_transcript: {
    title: "No answers were recorded",
    body: "The interview ended before any question was answered, so there is nothing to score.",
  },
}

const QuestionCard = ({ item, index }) => {
  const [open, setOpen] = useState(false)
  const band = scoreBand(item.overall ?? 0)
  const hasDetails =
    item.coveredKeywords?.length > 0 || item.missingKeywords?.length > 0 || Boolean(item.idealAnswer)

  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              Question {index + 1}
              {item.topic && ` · ${item.topic}`}
            </span>
            <CardTitle className="text-base leading-snug">{item.question}</CardTitle>
          </div>
          <span className={cn("shrink-0 text-2xl font-semibold tabular-nums", SCORE_TEXT[band])}>
            {item.overall ?? 0}
          </span>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="rounded-lg bg-muted/50 px-3 py-2 text-sm text-foreground">
          <span className="mb-0.5 block text-xs font-medium text-muted-foreground">Your answer</span>
          {item.answer || <span className="text-muted-foreground">No answer recorded.</span>}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <ScoreBar label="Relevance" value={item.relevance} />
          <ScoreBar label="Keywords" value={item.keyword} />
          <ScoreBar label="Fluency" value={item.fluency} />
        </div>

        {item.notes && (
          <p className="flex items-start gap-2 text-sm text-muted-foreground">
            <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
            {item.notes}
          </p>
        )}

        {typeof item.modelScore === "number" && (
          <Badge variant="outline" className="w-fit gap-1">
            <Sparkles className="size-3" aria-hidden="true" />
            Fine-tuned model grade: {item.modelScore}/10
          </Badge>
        )}

        {typeof item.aiScore === "number" && (
          <Badge variant="outline" className="w-fit gap-1">
            <Sparkles className="size-3" aria-hidden="true" />
            AI grade: {item.aiScore}/10
          </Badge>
        )}

        {hasDetails && (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              className="flex w-fit items-center gap-1 text-sm font-medium text-primary"
            >
              {open ? "Hide" : "Show"} {item.idealAnswer ? "reference answer & key points" : "key points"}
              <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden="true" />
            </button>
            {open && (
              <div className="flex flex-col gap-3 rounded-lg border border-border p-3">
                {item.coveredKeywords?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium text-muted-foreground">Covered:</span>
                    {item.coveredKeywords.map((k) => (
                      <Badge key={k} variant="secondary">{k}</Badge>
                    ))}
                  </div>
                )}
                {item.missingKeywords?.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-medium text-muted-foreground">Missing:</span>
                    {item.missingKeywords.map((k) => (
                      <Badge key={k} variant="outline" className="text-score-weak">{k}</Badge>
                    ))}
                  </div>
                )}
                {item.idealAnswer && (
                  <p className="text-sm text-foreground">
                    <span className="mb-0.5 block text-xs font-medium text-muted-foreground">Reference answer</span>
                    {item.idealAnswer}
                  </p>
                )}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

const Report = () => {
  const { id } = useParams()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    let cancelled = false
    getReport(id)
      .then((result) => {
        if (!cancelled) setData(result)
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
  }, [id])

  const handleRegenerate = useCallback(async () => {
    setRefreshing(true)
    setError("")
    try {
      setData(await regenerateReport(id))
    } catch (err) {
      setError(err.message)
    } finally {
      setRefreshing(false)
    }
  }, [id])

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-40 w-full" />
        <p className="text-center text-xs text-muted-foreground">Scoring your answers…</p>
      </div>
    )
  }

  if (error && !data) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <p className="text-sm text-destructive">{error}</p>
        <Button variant="outline" className="w-fit" render={<NavLink to={ROUTES.DASHBOARD} />}>
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Dashboard
        </Button>
      </div>
    )
  }

  const { session, report, reason } = data
  const title = `${INTERVIEW_TYPE_LABELS[session.type]} Interview`
  const subtitle = [
    `${PERSONA_LABELS[session.persona]} interviewer`,
    session.difficulty && DIFFICULTY_LABELS[session.difficulty],
    new Date(session.createdAt).toLocaleString(),
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold text-foreground">Report Card — {title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" render={<NavLink to={ROUTES.DASHBOARD} />}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            Dashboard
          </Button>
          {report && (
            <Button variant="outline" size="sm" render={<NavLink to={replayRoute(id)} />}>
              <PlayCircle className="size-4" aria-hidden="true" />
              Replay
            </Button>
          )}
          {report && (
            <Button variant="outline" size="sm" onClick={handleRegenerate} disabled={refreshing}>
              <RefreshCw className={cn("size-4", refreshing && "animate-spin")} aria-hidden="true" />
              {refreshing ? "Re-scoring…" : "Re-score"}
            </Button>
          )}
        </div>
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      {!report ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-12 text-center">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Gauge className="size-6" aria-hidden="true" />
            </span>
            <p className="font-medium text-foreground">{EMPTY_STATE[reason]?.title ?? "No report yet"}</p>
            <p className="max-w-md text-sm text-muted-foreground">{EMPTY_STATE[reason]?.body}</p>
            {reason === "not_finished" && (
              <Button size="sm" render={<NavLink to={interviewRoute(id)} />}>
                Go to interview
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="bg-radial-glow">
            <CardContent className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
              <ScoreGauge score={report.overallScore ?? 0} />
              <div className="flex w-full flex-1 flex-col gap-4">
                <ScoreBar label="Relevance" value={report.relevanceScore} hint="How closely your answers match the expected content" />
                <ScoreBar label="Keyword coverage" value={report.keywordScore} hint="Key concepts you mentioned" />
                <ScoreBar label="Fluency" value={report.fluencyScore} hint="Pace, filler words and completeness" />
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline">
              {SCORING_ENGINE_LABELS[report.engine] ?? SCORING_ENGINE_LABELS[SCORING_ENGINES.MODEL_SERVICE]}
            </Badge>
            {report.modelUsed && (
              <Badge variant="outline" className="gap-1 text-primary">
                <Sparkles className="size-3" aria-hidden="true" />
                Fine-tuned model used
              </Badge>
            )}
            <span>{report.perQuestion.length} questions scored</span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <TriangleAlert className="size-4 text-score-weak" aria-hidden="true" />
                  Areas to improve
                </CardTitle>
                <CardDescription>
                  {report.weakAreas.length ? "Focus your next practice session here." : "No major weak areas detected."}
                </CardDescription>
              </CardHeader>
              {report.weakAreas.length > 0 && (
                <CardContent className="flex flex-wrap gap-1.5">
                  {report.weakAreas.map((area) => (
                    <Badge key={area} variant="secondary">{area}</Badge>
                  ))}
                </CardContent>
              )}
            </Card>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <ThumbsUp className="size-4 text-score-strong" aria-hidden="true" />
                  Strengths
                </CardTitle>
                <CardDescription>
                  {report.strengths?.length ? "Keep doing this." : "Strengths appear once answers score 80+."}
                </CardDescription>
              </CardHeader>
              {report.strengths?.length > 0 && (
                <CardContent className="flex flex-wrap gap-1.5">
                  {report.strengths.map((s) => (
                    <Badge key={s} variant="secondary">{s}</Badge>
                  ))}
                </CardContent>
              )}
            </Card>
          </div>

          <section className="flex flex-col gap-3">
            <h2 className="text-sm font-medium text-foreground">Question-by-question breakdown</h2>
            {report.perQuestion.map((item, index) => (
              <QuestionCard key={index} item={item} index={index} />
            ))}
          </section>
        </>
      )}
    </div>
  )
}

export default Report
