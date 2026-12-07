import { TrendingDown, TrendingUp } from "lucide-react"

import { ScoreBar } from "@/components/report/ScoreBar"
import { cn } from "@/lib/utils"
import { formatDelta } from "@/lib/format"
import { TYPE_DOT_BG } from "@/config/interviewMeta"
import { INTERVIEW_TYPE_LABELS } from "@/config/constants"

/**
 * Average score per interview type, with best score and the change from the
 * first to the latest session of that type.
 * @param {{ byType: {type: string, count: number, average: number, best: number, latest: number, change: number|null}[] }} props
 */
export function TypeProgress({ byType }) {
  return (
    <ul className="flex flex-col gap-5">
      {byType.map((t) => {
        const Trend = t.change > 0 ? TrendingUp : TrendingDown
        return (
          <li key={t.type} className="flex flex-col gap-1.5">
            <ScoreBar
              label={INTERVIEW_TYPE_LABELS[t.type]}
              marker={<span className={cn("size-2 rounded-full", TYPE_DOT_BG[t.type])} aria-hidden="true" />}
              value={t.average}
            />
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span>
                {t.count} session{t.count === 1 ? "" : "s"} · best {t.best}
              </span>
              {typeof t.change === "number" && t.change !== 0 && (
                <span
                  className={cn(
                    "ml-auto flex items-center gap-1 font-medium tabular-nums",
                    t.change > 0 ? "text-score-strong" : "text-score-weak",
                  )}
                >
                  <Trend className="size-3.5" aria-hidden="true" />
                  {formatDelta(t.change)} since first
                </span>
              )}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
