import { cn } from "@/lib/utils"
import { scoreBand, SCORE_BG } from "@/lib/score"

/**
 * Labelled horizontal score bar (track + band-coloured fill), per ui-tokens.md.
 * `marker` is an optional decoration (e.g. a type-colour dot) before the label.
 * @param {{ label: string, value: number, hint?: string, marker?: import("react").ReactNode }} props
 */
export function ScoreBar({ label, value, hint, marker }) {
  const v = Math.max(0, Math.min(100, Math.round(value ?? 0)))
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          {marker}
          {label}
        </span>
        <span className="text-sm tabular-nums text-muted-foreground">{v}</span>
      </div>
      <div
        className="h-1.5 w-full rounded-full bg-score-track"
        role="progressbar"
        aria-valuenow={v}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label}
      >
        <div className={cn("h-1.5 rounded-full transition-all duration-500", SCORE_BG[scoreBand(v)])} style={{ width: `${v}%` }} />
      </div>
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </div>
  )
}
