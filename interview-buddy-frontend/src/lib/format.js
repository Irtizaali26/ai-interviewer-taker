/** 75 → "01:15"; 3725 → "1:02:05". */
export const formatClock = (totalSeconds) => {
  const s = Math.max(0, Math.floor(totalSeconds ?? 0))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const mm = String(m).padStart(2, "0")
  const ss = String(sec).padStart(2, "0")
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

/** "12 Oct" — compact chart axis label. */
export const formatShortDate = (date) =>
  new Date(date).toLocaleDateString(undefined, { day: "numeric", month: "short" })

/** "12 Oct 2026" */
export const formatDate = (date) =>
  new Date(date).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })

/** "12 Oct 2026, 14:05" */
export const formatDateTime = (date) =>
  new Date(date).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

/** +12 → "+12", -4 → "−4", 0 → "±0". */
export const formatDelta = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "±0")
