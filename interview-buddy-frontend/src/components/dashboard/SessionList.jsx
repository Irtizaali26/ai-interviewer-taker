import { NavLink } from "react-router-dom"
import { ChevronRight } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { scoreBand, SCORE_TEXT } from "@/lib/score"
import { TYPE_ICONS } from "@/config/interviewMeta"
import {
  DIFFICULTY_LABELS,
  INTERVIEW_TYPE_LABELS,
  PERSONA_LABELS,
  SESSION_STATUS,
  interviewRoute,
  reportRoute,
} from "@/config/constants"

const STATUS_TOKEN = {
  [SESSION_STATUS.CREATED]: "text-muted-foreground",
  [SESSION_STATUS.IN_PROGRESS]: "text-status-progress",
  [SESSION_STATUS.COMPLETED]: "text-status-completed",
  [SESSION_STATUS.INTERRUPTED]: "text-status-interrupted",
}

const isEnded = (status) => status === SESSION_STATUS.COMPLETED || status === SESSION_STATUS.INTERRUPTED

/** Recent interview sessions — each row links to its report (ended) or the live screen (not started). */
export function SessionList({ sessions }) {
  return (
    <ul className="flex flex-col divide-y divide-border">
      {sessions.map((s) => {
        const Icon = TYPE_ICONS[s.type]
        const score = s.report?.overallScore
        const to = isEnded(s.status) ? reportRoute(s._id) : interviewRoute(s._id)
        return (
          <li key={s._id}>
            <NavLink
              to={to}
              className="flex items-center gap-3 rounded-lg px-2 py-3 transition-colors hover:bg-muted/50"
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                {Icon && <Icon className="size-4" aria-hidden="true" />}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-sm font-medium text-foreground">
                  {INTERVIEW_TYPE_LABELS[s.type]}
                </span>
                <span className="truncate text-xs text-muted-foreground">
                  {PERSONA_LABELS[s.persona]}
                  {s.difficulty && ` · ${DIFFICULTY_LABELS[s.difficulty]}`} ·{" "}
                  {new Date(s.createdAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}
                </span>
              </div>
              <Badge variant="outline" className={cn("hidden shrink-0 gap-1.5 capitalize sm:inline-flex", STATUS_TOKEN[s.status])}>
                <span className="size-1.5 rounded-full bg-current" />
                {s.status.replace("_", " ")}
              </Badge>
              <span
                className={cn(
                  "w-10 shrink-0 text-right text-sm font-semibold tabular-nums",
                  typeof score === "number" ? SCORE_TEXT[scoreBand(score)] : "text-muted-foreground",
                )}
              >
                {typeof score === "number" ? score : "—"}
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </NavLink>
          </li>
        )
      })}
    </ul>
  )
}
