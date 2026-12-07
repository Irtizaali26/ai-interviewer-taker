import { useEffect, useRef, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Mic, MicOff, PhoneOff, Clock, ArrowLeft, FileText, PlayCircle, Sparkles } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import { getSession } from "@/api/interview.api"
import { useInterviewStore } from "@/store/useInterviewStore"
import { useVapiSession } from "@/hooks/useVapiSession"
import { CodingPanel } from "@/components/interview/CodingPanel"
import {
  buildAssistantConfig,
  buildCodeReviewMessage,
  INTERVIEW_MAX_DURATION_SECONDS,
} from "@/config/assistantConfig"
import { TYPE_ICONS, PERSONA_ICONS, PERSONA_TOKEN } from "@/config/interviewMeta"
import {
  SESSION_STATUS,
  INTERVIEW_TYPE_LABELS,
  PERSONA_LABELS,
  DIFFICULTY_LABELS,
  CODE_LANGUAGE_LABELS,
  ROUTES,
  reportRoute,
  replayRoute,
} from "@/config/constants"

const STATUS_BADGE_TOKEN = {
  [SESSION_STATUS.CREATED]: "text-muted-foreground",
  [SESSION_STATUS.IN_PROGRESS]: "text-status-progress",
  [SESSION_STATUS.COMPLETED]: "text-status-completed",
  [SESSION_STATUS.INTERRUPTED]: "text-status-interrupted",
}

const EQ_BARS = [0, 0.12, 0.24, 0.12, 0]

const useElapsedSeconds = (running) => {
  const [seconds, setSeconds] = useState(0)
  const startRef = useRef(null)

  useEffect(() => {
    if (!running) return undefined

    startRef.current = Date.now()
    const interval = setInterval(() => {
      setSeconds(Math.floor((Date.now() - startRef.current) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [running])

  return seconds
}

const formatTime = (totalSeconds) => {
  const m = Math.floor(totalSeconds / 60).toString().padStart(2, "0")
  const s = (totalSeconds % 60).toString().padStart(2, "0")
  return `${m}:${s}`
}

const Interview = () => {
  const { id } = useParams()
  const navigate = useNavigate()

  const status = useInterviewStore((s) => s.status)
  const speaking = useInterviewStore((s) => s.speaking)
  const muted = useInterviewStore((s) => s.muted)
  const error = useInterviewStore((s) => s.error)
  const transcript = useInterviewStore((s) => s.transcript)
  const setSession = useInterviewStore((s) => s.setSession)
  const setStatus = useInterviewStore((s) => s.setStatus)
  const setError = useInterviewStore((s) => s.setError)
  const hydrateTranscript = useInterviewStore((s) => s.hydrateTranscript)

  const { start, stop, toggleMute, notifyInterviewer } = useVapiSession(id)

  const [sessionMeta, setSessionMeta] = useState(null)
  const [codeSubmissions, setCodeSubmissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [connecting, setConnecting] = useState(false)

  const transcriptEndRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    getSession(id)
      .then(({ session, transcript, codeSubmissions: submissions }) => {
        if (cancelled) return
        setSessionMeta(session)
        setCodeSubmissions(submissions ?? [])
        setSession(id)
        setStatus(session.status)
        if (transcript?.length) {
          const flat = transcript.flatMap((pair) => {
            const flatEntries = [{ role: "assistant", transcript: pair.question }]
            if (pair.answerText) flatEntries.push({ role: "user", transcript: pair.answerText })
            return flatEntries
          })
          hydrateTranscript(flat)
        }
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id, setSession, setStatus, hydrateTranscript])

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
  }, [transcript.length])

  const isActive = status === SESSION_STATUS.IN_PROGRESS
  const isEnded = status === SESSION_STATUS.COMPLETED || status === SESSION_STATUS.INTERRUPTED
  const elapsed = useElapsedSeconds(isActive)

  const handleBegin = async () => {
    if (!sessionMeta) return
    setConnecting(true)
    try {
      await start(buildAssistantConfig(sessionMeta))
    } catch (err) {
      setError(err.message || "Could not start the interview.")
    } finally {
      setConnecting(false)
    }
  }

  // Coding feedback is shown in the panel and also spoken by the interviewer.
  const handleCodeReviewed = (submission) => {
    notifyInterviewer(
      buildCodeReviewMessage({
        language: CODE_LANGUAGE_LABELS[submission.language] ?? submission.language,
        question: submission.question,
        score: submission.score,
        feedback: submission.feedback,
      }),
    )
  }

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (loadError) {
    return <p className="text-sm text-destructive">{loadError}</p>
  }

  const TypeIcon = TYPE_ICONS[sessionMeta.type]
  const PersonaIcon = PERSONA_ICONS[sessionMeta.persona]

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <TypeIcon className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-0.5">
            <h1 className="text-xl font-semibold text-foreground">
              {INTERVIEW_TYPE_LABELS[sessionMeta.type]} Interview
            </h1>
            <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <PersonaIcon className={cn("size-3.5", PERSONA_TOKEN[sessionMeta.persona])} aria-hidden="true" />
              {PERSONA_LABELS[sessionMeta.persona]} interviewer
              {sessionMeta.difficulty && (
                <span className="text-muted-foreground">· {DIFFICULTY_LABELS[sessionMeta.difficulty]}</span>
              )}
            </p>
          </div>
        </div>
        <Badge variant="outline" className={cn("shrink-0 gap-1.5 capitalize", STATUS_BADGE_TOKEN[status])}>
          <span className="size-1.5 rounded-full bg-current" />
          {status.replace("_", " ")}
        </Badge>
      </div>

      {sessionMeta.questionPlan?.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-lg border border-border bg-card px-4 py-3 text-sm">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-muted-foreground">
            <span className="font-medium text-foreground">
              {sessionMeta.questionPlan.length} questions selected by the fine-tuned {INTERVIEW_TYPE_LABELS[sessionMeta.type]} model
            </span>{" "}
            covering {[...new Set(sessionMeta.questionPlan.map((q) => q.topic).filter(Boolean))].join(", ")}.
            Your answers are scored against reference answers after the interview.
          </p>
        </div>
      )}

      <Card className="relative overflow-hidden bg-radial-glow">
        <CardContent className="flex flex-col items-center gap-5 py-10">
          <div
            role="status"
            aria-label={speaking ? "Interviewer speaking" : "Listening"}
            className="relative flex size-28 items-center justify-center"
          >
            {isActive && (
              <>
                <span
                  className={cn(
                    "absolute inset-0 rounded-full border-2 border-primary/40",
                    speaking && "animate-ring-pulse",
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    "absolute inset-0 rounded-full border-2 border-primary/40",
                    speaking && "animate-ring-pulse",
                  )}
                  style={{ animationDelay: "0.6s" }}
                  aria-hidden="true"
                />
              </>
            )}
            <div
              className={cn(
                "relative flex h-24 w-24 items-center justify-center rounded-full border-4 shadow-sm transition-all duration-300",
                speaking ? "scale-105 border-primary bg-primary/10" : "border-border bg-muted",
              )}
            >
              {speaking ? (
                <div className="flex h-8 items-end gap-1" aria-hidden="true">
                  {EQ_BARS.map((delay, i) => (
                    <span
                      key={i}
                      className="animate-eq w-1 rounded-full bg-primary"
                      style={{ height: "100%", animationDelay: `${delay}s` }}
                    />
                  ))}
                </div>
              ) : (
                <Mic className={cn("h-8 w-8", "text-muted-foreground")} />
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground tabular-nums">
            {isActive && <Clock className="size-3.5" aria-hidden="true" />}
            {isActive
              ? `${formatTime(elapsed)} / ${formatTime(INTERVIEW_MAX_DURATION_SECONDS)}`
              : isEnded
                ? "Interview ended"
                : "Ready when you are"}
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          {!isActive && !isEnded && (
            <Button size="lg" onClick={handleBegin} disabled={connecting}>
              {connecting ? "Connecting…" : "Begin Interview"}
            </Button>
          )}

          {isActive && (
            <div className="flex gap-2">
              <Button variant="outline" onClick={toggleMute}>
                {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                {muted ? "Unmute" : "Mute"}
              </Button>
              <Button variant="destructive" onClick={stop}>
                <PhoneOff className="h-4 w-4" />
                End Interview
              </Button>
            </div>
          )}

          {isEnded && (
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => navigate(reportRoute(id))}>
                <FileText className="size-4" aria-hidden="true" />
                View Report Card
              </Button>
              <Button variant="outline" onClick={() => navigate(replayRoute(id))}>
                <PlayCircle className="size-4" aria-hidden="true" />
                Replay
              </Button>
              <Button variant="outline" onClick={() => navigate(ROUTES.DASHBOARD)}>
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to Dashboard
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <CodingPanel
        sessionId={id}
        type={sessionMeta.type}
        initialSubmissions={codeSubmissions}
        onReviewed={handleCodeReviewed}
      />

      <section className="flex flex-col gap-2">
        <h2 className="text-sm font-medium text-foreground">Live Transcript</h2>
        <div
          className="flex max-h-96 flex-col gap-3 overflow-y-auto rounded-lg border border-border bg-card p-4"
          style={{
            maskImage: "linear-gradient(to bottom, transparent, black 24px, black 100%)",
            WebkitMaskImage: "linear-gradient(to bottom, transparent, black 24px, black 100%)",
          }}
        >
          {transcript.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {isActive ? "Listening for the first question…" : "Nothing said yet."}
            </p>
          )}
          {transcript.map((entry, index) => {
            const isAssistant = entry.role === "assistant"
            return (
              <div
                key={index}
                className={cn("flex animate-fade-in-up", isAssistant ? "justify-start" : "justify-end")}
              >
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-3.5 py-2 text-sm",
                    isAssistant
                      ? "rounded-tl-sm bg-muted text-foreground"
                      : "rounded-tr-sm bg-primary/10 text-foreground",
                  )}
                >
                  <span className={cn("mb-0.5 block text-xs font-medium", isAssistant ? "text-primary" : "text-foreground/70")}>
                    {isAssistant ? "Interviewer" : "You"}
                  </span>
                  {entry.transcript}
                </div>
              </div>
            )
          })}
          <div ref={transcriptEndRef} />
        </div>
      </section>
    </div>
  )
}

export default Interview
