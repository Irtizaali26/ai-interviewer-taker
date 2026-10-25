import { useState } from "react"
import { NavLink } from "react-router-dom"
import { FileText, Mic, PlayCircle, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { formatDateTime, formatClock } from "@/lib/format"
import { scoreBand, SCORE_TEXT } from "@/lib/score"
import { TYPE_ICONS } from "@/config/interviewMeta"
import {
  DIFFICULTY_LABELS,
  INTERVIEW_TYPE_LABELS,
  PERSONA_LABELS,
  SESSION_STATUS,
  SESSION_STATUS_LABELS,
  interviewRoute,
  replayRoute,
  reportRoute,
} from "@/config/constants"

const STATUS_TOKEN = {
  [SESSION_STATUS.CREATED]: "text-muted-foreground",
  [SESSION_STATUS.IN_PROGRESS]: "text-status-progress",
  [SESSION_STATUS.COMPLETED]: "text-status-completed",
  [SESSION_STATUS.INTERRUPTED]: "text-status-interrupted",
}

const isEnded = (status) => status === SESSION_STATUS.COMPLETED || status === SESSION_STATUS.INTERRUPTED

// Sessions recorded before start times were back-dated have a near-zero
// span; a duration under this is not shown rather than shown wrong.
const MIN_SHOWN_DURATION_SEC = 10

const durationSec = (s) => {
  if (!s.startTime || !s.endTime) return null
  const sec = (new Date(s.endTime) - new Date(s.startTime)) / 1000
  return sec >= MIN_SHOWN_DURATION_SEC ? sec : null
}

/**
 * One session in the History list, with its actions. Delete is a two-step
 * inline confirm (no modal) so a stray click can't remove a session.
 * @param {{ session: object, onDelete: (id: string) => Promise<void> }} props
 */
export function HistoryRow({ session: s, onDelete }) {
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const Icon = TYPE_ICONS[s.type]
  const score = s.report?.overallScore
  const ended = isEnded(s.status)
  const duration = durationSec(s)

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await onDelete(s._id)
    } finally {
      setDeleting(false)
      setConfirming(false)
    }
  }

  return (
    <li className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          {Icon && <Icon className="size-4" aria-hidden="true" />}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-2">
            <span className="truncate text-sm font-medium text-foreground">{INTERVIEW_TYPE_LABELS[s.type]}</span>
            <Badge variant="outline" className={cn("shrink-0 gap-1.5", STATUS_TOKEN[s.status])}>
              <span className="size-1.5 rounded-full bg-current" />
              {SESSION_STATUS_LABELS[s.status]}
            </Badge>
          </span>
          <span className="truncate text-xs text-muted-foreground">
            {PERSONA_LABELS[s.persona]}
            {s.difficulty && ` · ${DIFFICULTY_LABELS[s.difficulty]}`} · {formatDateTime(s.createdAt)}
            {duration !== null && ` · ${formatClock(duration)}`}
          </span>
        </div>
        <span
          className={cn(
            "w-10 shrink-0 text-right text-lg font-semibold tabular-nums",
            typeof score === "number" ? SCORE_TEXT[scoreBand(score)] : "text-muted-foreground",
          )}
          aria-label={typeof score === "number" ? `Score ${score}` : "Not scored"}
        >
          {typeof score === "number" ? score : "—"}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 sm:justify-end">
        {ended ? (
          <>
            <Button variant="outline" size="sm" render={<NavLink to={reportRoute(s._id)} />}>
              <FileText className="size-3.5" aria-hidden="true" />
              Report
            </Button>
            <Button variant="outline" size="sm" render={<NavLink to={replayRoute(s._id)} />}>
              <PlayCircle className="size-3.5" aria-hidden="true" />
              Replay
            </Button>
          </>
        ) : (
          <Button variant="outline" size="sm" render={<NavLink to={interviewRoute(s._id)} />}>
            <Mic className="size-3.5" aria-hidden="true" />
            Open
          </Button>
        )}
        {confirming ? (
          <>
            <Button variant="destructive" size="sm" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Confirm delete"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={deleting}>
              Cancel
            </Button>
          </>
        ) : (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => setConfirming(true)}
            aria-label={`Delete ${INTERVIEW_TYPE_LABELS[s.type]} interview from ${formatDateTime(s.createdAt)}`}
            className="text-muted-foreground hover:text-destructive"
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    </li>
  )
}
