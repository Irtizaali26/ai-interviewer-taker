import { useEffect, useRef } from "react"

import { cn } from "@/lib/utils"
import { formatClock } from "@/lib/format"
import { isSpeaking } from "@/lib/replay"

/**
 * Transcript synchronised with replay playback: the turn at the playhead is
 * highlighted and kept in view; clicking any turn jumps playback to it.
 * Same chat-bubble language as the live Interview transcript.
 * @param {{ turns: object[], activeIndex: number, time: number, onSeek: (sec: number) => void, followPlayback: boolean }} props
 */
export function ReplayTranscript({ turns, activeIndex, time, onSeek, followPlayback }) {
  const containerRef = useRef(null)
  const itemRefs = useRef([])

  // Scroll only the transcript panel (never the page) to keep the active turn visible.
  useEffect(() => {
    if (!followPlayback || activeIndex < 0) return
    const container = containerRef.current
    const item = itemRefs.current[activeIndex]
    if (!container || !item) return
    const target = item.offsetTop - container.clientHeight / 3
    container.scrollTo({ top: Math.max(0, target), behavior: "smooth" })
  }, [activeIndex, followPlayback])

  return (
    <div
      ref={containerRef}
      className="relative flex max-h-[32rem] flex-col gap-3 overflow-y-auto rounded-lg border border-border bg-card p-4"
    >
      {turns.map((turn, index) => {
        const isAssistant = turn.role === "assistant"
        const active = index === activeIndex
        const speaking = active && isSpeaking(turn, time)
        return (
          <div
            key={index}
            ref={(el) => {
              itemRefs.current[index] = el
            }}
            className={cn("flex", isAssistant ? "justify-start" : "justify-end")}
          >
            <button
              type="button"
              onClick={() => onSeek(turn.startSec)}
              aria-current={active ? "true" : undefined}
              className={cn(
                "max-w-[85%] rounded-2xl px-3.5 py-2 text-left text-sm transition-all duration-200",
                isAssistant ? "rounded-tl-sm bg-muted" : "rounded-tr-sm bg-primary/10",
                active ? "text-foreground shadow-sm ring-2 ring-primary" : "text-foreground/60 hover:text-foreground",
              )}
            >
              <span className="mb-0.5 flex items-center gap-2 text-xs font-medium">
                <span className={isAssistant ? "text-primary" : "text-foreground/70"}>
                  {isAssistant ? "Interviewer" : "You"}
                </span>
                <span className="tabular-nums text-muted-foreground">{formatClock(turn.startSec)}</span>
                {speaking && (
                  <span className="flex h-3 items-end gap-0.5" aria-hidden="true">
                    {[0, 0.15, 0.3].map((delay) => (
                      <span
                        key={delay}
                        className="animate-eq w-0.5 rounded-full bg-primary"
                        style={{ height: "100%", animationDelay: `${delay}s` }}
                      />
                    ))}
                  </span>
                )}
              </span>
              {turn.text}
            </button>
          </div>
        )
      })}
    </div>
  )
}
