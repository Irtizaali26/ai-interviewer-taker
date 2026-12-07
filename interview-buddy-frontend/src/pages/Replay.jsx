import { useEffect, useState } from "react"
import { NavLink, useParams } from "react-router-dom"
import {
  ArrowLeft,
  FileText,
  Headphones,
  ListVideo,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Waves,
} from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ReplayTimeline } from "@/components/replay/ReplayTimeline"
import { ReplayTranscript } from "@/components/replay/ReplayTranscript"
import { cn } from "@/lib/utils"
import { formatDateTime } from "@/lib/format"
import { activeTurnIndex } from "@/lib/replay"
import { scoreBand, SCORE_TEXT } from "@/lib/score"
import { PLAYBACK_RATES, useReplayPlayback } from "@/hooks/useReplayPlayback"
import { useApiResource } from "@/hooks/useApiResource"
import { getReplay } from "@/api/interview.api"
import { TYPE_ICONS } from "@/config/interviewMeta"
import {
  DIFFICULTY_LABELS,
  INTERVIEW_TYPE_LABELS,
  PERSONA_LABELS,
  REPLAY_SOURCE_LABELS,
  ROUTES,
  reportRoute,
} from "@/config/constants"

const SKIP_SECONDS = 10

const isTypingTarget = (el) =>
  el instanceof HTMLElement && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(el.tagName))

/** Player for one loaded replay — split out so the playback hook gets stable inputs. */
const ReplayPlayer = ({ session, replay, reportScore }) => {
  const { turns, recordingUrl, durationSec, source } = replay
  const {
    audioRef,
    time,
    duration,
    playing,
    rate,
    usesAudio,
    audioFailed,
    toggle,
    seek,
    skip,
    setRate,
  } = useReplayPlayback({ durationSec, recordingUrl })
  const [follow, setFollow] = useState(true)

  const activeIndex = activeTurnIndex(turns, time)
  const activeTurn = turns[activeIndex]

  // Space toggles playback; ←/→ skip — unless the user is typing or on a control.
  useEffect(() => {
    const onKey = (e) => {
      if (isTypingTarget(e.target)) return
      if (e.code === "Space") {
        e.preventDefault()
        toggle()
      } else if (e.code === "ArrowLeft") {
        skip(-5)
      } else if (e.code === "ArrowRight") {
        skip(5)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [toggle, skip])

  const TypeIcon = TYPE_ICONS[session.type]
  const answers = turns.filter((t) => t.role === "user").length

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            {TypeIcon && <TypeIcon className="size-5" aria-hidden="true" />}
          </span>
          <div className="flex flex-col gap-0.5">
            <h1 className="text-xl font-semibold text-foreground">
              Replay — {INTERVIEW_TYPE_LABELS[session.type]} Interview
            </h1>
            <p className="text-sm text-muted-foreground">
              {PERSONA_LABELS[session.persona]} interviewer
              {session.difficulty && ` · ${DIFFICULTY_LABELS[session.difficulty]}`} · {formatDateTime(session.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" render={<NavLink to={ROUTES.HISTORY} />}>
            <ArrowLeft className="size-4" aria-hidden="true" />
            History
          </Button>
          <Button variant="outline" size="sm" render={<NavLink to={reportRoute(session._id)} />}>
            <FileText className="size-4" aria-hidden="true" />
            Report
          </Button>
        </div>
      </div>

      <Card className="bg-radial-glow">
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline" className="gap-1">
              {usesAudio ? (
                <Headphones className="size-3" aria-hidden="true" />
              ) : (
                <Waves className="size-3" aria-hidden="true" />
              )}
              {usesAudio ? "Audio replay" : "Transcript replay"}
            </Badge>
            <span>{REPLAY_SOURCE_LABELS[source]}</span>
            {typeof reportScore === "number" && (
              <span className="ml-auto">
                Score{" "}
                <span className={cn("font-semibold tabular-nums", SCORE_TEXT[scoreBand(reportScore)])}>
                  {reportScore}
                </span>
              </span>
            )}
          </div>

          {audioFailed && (
            <p className="text-xs text-muted-foreground">
              The call recording is no longer available, so the transcript is replayed on its own timeline.
            </p>
          )}

          {usesAudio && <audio ref={audioRef} src={recordingUrl} preload="metadata" className="hidden" />}

          <div
            className="min-h-20 rounded-xl border border-border bg-card px-4 py-3"
            aria-live="polite"
          >
            {activeTurn ? (
              <>
                <span className={cn("text-xs font-medium", activeTurn.role === "assistant" ? "text-primary" : "text-foreground/70")}>
                  {activeTurn.role === "assistant" ? "Interviewer" : "You"}
                </span>
                <p className="mt-0.5 line-clamp-4 text-base leading-relaxed text-foreground">{activeTurn.text}</p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">Press play to replay the interview.</p>
            )}
          </div>

          <ReplayTimeline turns={turns} time={time} duration={duration} onSeek={seek} />

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon-lg" onClick={() => skip(-SKIP_SECONDS)} aria-label={`Back ${SKIP_SECONDS} seconds`}>
                <RotateCcw className="size-4" aria-hidden="true" />
              </Button>
              <Button size="lg" onClick={toggle} className="min-w-28">
                {playing ? <Pause className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
                {playing ? "Pause" : "Play"}
              </Button>
              <Button variant="outline" size="icon-lg" onClick={() => skip(SKIP_SECONDS)} aria-label={`Forward ${SKIP_SECONDS} seconds`}>
                <RotateCw className="size-4" aria-hidden="true" />
              </Button>
            </div>
            <div className="flex items-center gap-1" role="group" aria-label="Playback speed">
              {PLAYBACK_RATES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRate(r)}
                  aria-pressed={rate === r}
                  className={cn(
                    "rounded-lg border px-2 py-1 text-xs font-medium tabular-nums transition-colors",
                    rate === r
                      ? "border-primary bg-primary/10 text-foreground"
                      : "border-border text-muted-foreground hover:text-foreground",
                  )}
                >
                  {r}×
                </button>
              ))}
            </div>
          </div>
          <p className="hidden text-xs text-muted-foreground sm:block">
            Shortcuts: Space to play/pause, ← / → to skip 5 seconds. Click any line of the transcript to jump to it.
          </p>
        </CardContent>
      </Card>

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-medium text-foreground">
            Transcript <span className="font-normal text-muted-foreground">· {answers} answer{answers === 1 ? "" : "s"}</span>
          </h2>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={follow}
              onChange={(e) => setFollow(e.target.checked)}
              className="size-3.5 accent-primary"
            />
            Follow playback
          </label>
        </div>
        <ReplayTranscript
          turns={turns}
          activeIndex={activeIndex}
          time={time}
          onSeek={seek}
          followPlayback={follow && playing}
        />
      </section>
    </div>
  )
}

const Replay = () => {
  const { id } = useParams()
  const [attempt, setAttempt] = useState(0)
  const { data, error, loading } = useApiResource(`${id}:${attempt}`, () => getReplay(id))

  const hasTurns = data?.replay?.turns?.length > 0

  if (loading) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-56 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-start gap-3">
        <p className="text-sm text-destructive">{error}</p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)}>
            Try again
          </Button>
          <Button variant="outline" size="sm" render={<NavLink to={ROUTES.HISTORY} />}>
            Back to History
          </Button>
        </div>
      </div>
    )
  }

  if (!hasTurns) {
    return (
      <div className="mx-auto w-full max-w-3xl">
        <Card>
          <CardHeader className="items-center text-center">
            <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ListVideo className="size-6" aria-hidden="true" />
            </span>
            <CardTitle>Nothing to replay yet</CardTitle>
            <CardDescription>This interview has no recorded conversation.</CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Button variant="outline" size="sm" render={<NavLink to={ROUTES.HISTORY} />}>
              Back to History
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return <ReplayPlayer key={id} session={data.session} replay={data.replay} reportScore={data.reportScore} />
}

export default Replay
