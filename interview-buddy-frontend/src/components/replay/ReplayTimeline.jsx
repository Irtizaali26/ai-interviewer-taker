import { cn } from "@/lib/utils"
import { formatClock } from "@/lib/format"
import { timelinePercent } from "@/lib/replay"

/**
 * Scrubbable replay timeline. Each spoken turn is drawn as a segment
 * (interviewer muted, candidate primary) so pauses and long answers are
 * visible at a glance. A native range input on top keeps it keyboard- and
 * screen-reader-accessible.
 * @param {{ turns: {role: string, startSec: number, endSec: number}[], time: number, duration: number, onSeek: (sec: number) => void }} props
 */
export function ReplayTimeline({ turns, time, duration, onSeek }) {
  const playhead = timelinePercent(time, duration)

  return (
    <div className="flex flex-col gap-1.5">
      <div className="relative h-8">
        <div className="absolute inset-x-0 top-1/2 h-2 -translate-y-1/2 overflow-hidden rounded-full bg-score-track">
          {turns.map((turn, i) => {
            const left = timelinePercent(turn.startSec, duration)
            const width = Math.max(0.4, timelinePercent(turn.endSec, duration) - left)
            return (
              <span
                key={i}
                aria-hidden="true"
                className={cn(
                  "absolute inset-y-0",
                  turn.role === "assistant" ? "bg-muted-foreground/35" : "bg-primary/60",
                )}
                style={{ left: `${left}%`, width: `${width}%` }}
              />
            )
          })}
          <span
            aria-hidden="true"
            className="absolute inset-y-0 left-0 bg-primary/15"
            style={{ width: `${playhead}%` }}
          />
        </div>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-primary shadow-sm"
          style={{ left: `${playhead}%` }}
        />
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(time, duration)}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Seek replay"
          aria-valuetext={`${formatClock(time)} of ${formatClock(duration)}`}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
      </div>
      <div className="flex items-center justify-between text-xs tabular-nums text-muted-foreground">
        <span>{formatClock(time)}</span>
        <span className="flex items-center gap-3">
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-muted-foreground/35" aria-hidden="true" />
            Interviewer
          </span>
          <span className="flex items-center gap-1">
            <span className="size-2 rounded-full bg-primary/60" aria-hidden="true" />
            You
          </span>
        </span>
        <span>{formatClock(duration)}</span>
      </div>
    </div>
  )
}
