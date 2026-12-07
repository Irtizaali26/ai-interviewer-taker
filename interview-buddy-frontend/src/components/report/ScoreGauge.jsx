import { cn } from "@/lib/utils"
import { scoreBand, scoreLabel, SCORE_STROKE, SCORE_TEXT } from "@/lib/score"

const RADIUS = 52
const CIRCUMFERENCE = 2 * Math.PI * RADIUS

/** Circular overall-score gauge (Report Card). */
export function ScoreGauge({ score, size = 148 }) {
  const band = scoreBand(score)
  const offset = CIRCUMFERENCE * (1 - Math.max(0, Math.min(100, score)) / 100)

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={RADIUS} fill="none" strokeWidth="10" className="stroke-score-track" />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={offset}
          className={cn("transition-[stroke-dashoffset] duration-700", SCORE_STROKE[band])}
        />
      </svg>
      <div className="absolute flex flex-col items-center" role="img" aria-label={`Overall score ${score} out of 100`}>
        <span className={cn("text-4xl font-semibold tabular-nums", SCORE_TEXT[band])}>{score}</span>
        <span className="text-xs text-muted-foreground">{scoreLabel(score)}</span>
      </div>
    </div>
  )
}
