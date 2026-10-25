// Pure helpers for session replay: which turn is "now" on the timeline.

/**
 * Index of the turn being played at `time` — the last turn that has started.
 * Between turns the previous one stays highlighted; before the first, -1.
 * @param {{startSec: number, endSec: number}[]} turns - sorted by startSec
 */
export const activeTurnIndex = (turns, time) => {
  let lo = 0
  let hi = turns.length - 1
  let found = -1
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    if (turns[mid].startSec <= time) {
      found = mid
      lo = mid + 1
    } else {
      hi = mid - 1
    }
  }
  return found
}

/** True while `time` is inside the turn's spoken span (not in the pause after it). */
export const isSpeaking = (turn, time) => Boolean(turn) && time >= turn.startSec && time <= turn.endSec

/** 0–100 position of `sec` on a timeline of `duration` seconds. */
export const timelinePercent = (sec, duration) =>
  duration > 0 ? Math.min(100, Math.max(0, (sec / duration) * 100)) : 0
