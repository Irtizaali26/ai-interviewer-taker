import { useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

import { cn } from "@/lib/utils"
import { formatDate, formatShortDate } from "@/lib/format"
import { AXIS_PROPS, GRID_PROPS, TOOLTIP_PROPS } from "@/components/dashboard/chartTheme"
import { TYPE_DOT_BG, TYPE_SERIES_COLOR } from "@/config/interviewMeta"
import { INTERVIEW_TYPE_LABELS, SCORE_THRESHOLDS, reportRoute } from "@/config/constants"

const METRICS = [
  { key: "overall", label: "Overall", color: "var(--primary)" },
  { key: "relevance", label: "Relevance", color: "var(--color-metric-relevance)" },
  { key: "keyword", label: "Keywords", color: "var(--color-metric-keyword)" },
  { key: "fluency", label: "Fluency", color: "var(--color-metric-fluency)" },
]

const VIEWS = [
  { value: "overall", label: "Overall score" },
  { value: "breakdown", label: "Sub-scores" },
]

const Pill = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={cn(
      "flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
      active
        ? "border-primary bg-primary/10 text-foreground"
        : "border-border text-muted-foreground hover:text-foreground",
    )}
  >
    {children}
  </button>
)

/** Overall-view dot: coloured by the session's interview type. */
const TypeDot = ({ cx, cy, payload }) =>
  typeof cx === "number" && typeof cy === "number" ? (
    <circle
      cx={cx}
      cy={cy}
      r={4.5}
      fill={TYPE_SERIES_COLOR[payload.type] ?? "var(--primary)"}
      stroke="var(--card)"
      strokeWidth={2}
    />
  ) : null

/**
 * Score trend over time (Module 6). Overall view: one line, dots coloured by
 * interview type; sub-score view: relevance / keywords / fluency lines.
 * Filter to a single type to see its own trend. Clicking a point opens that
 * session's report.
 * @param {{ timeline: {sessionId: string, date: string, type: string, overall: number, relevance: number, keyword: number, fluency: number}[] }} props
 */
export function ScoreTrendChart({ timeline }) {
  const navigate = useNavigate()
  const [view, setView] = useState("overall")
  const [type, setType] = useState("")

  const types = useMemo(() => [...new Set(timeline.map((t) => t.type))], [timeline])
  const data = useMemo(
    () =>
      timeline
        .filter((t) => !type || t.type === type)
        .map((t, i) => ({ ...t, index: i + 1, label: formatShortDate(t.date) })),
    [timeline, type],
  )

  const lines = view === "overall" ? METRICS.slice(0, 1) : METRICS.slice(1)

  // Recharts 3 passes the hovered point's index (activePayload was removed).
  const handleClick = (state) => {
    const point = data[Number(state?.activeIndex)]
    if (point?.sessionId) navigate(reportRoute(point.sessionId))
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Interview type">
          <Pill active={!type} onClick={() => setType("")}>
            All types
          </Pill>
          {types.map((t) => (
            <Pill key={t} active={type === t} onClick={() => setType(t)}>
              <span className={cn("size-2 rounded-full", TYPE_DOT_BG[t])} aria-hidden="true" />
              {INTERVIEW_TYPE_LABELS[t]}
            </Pill>
          ))}
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Chart view">
          {VIEWS.map((v) => (
            <Pill key={v.value} active={view === v.value} onClick={() => setView(v.value)}>
              {v.label}
            </Pill>
          ))}
        </div>
      </div>

      <div className="h-64 w-full" role="img" aria-label="Line chart of interview scores over time">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -16 }} onClick={handleClick}>
            <CartesianGrid {...GRID_PROPS} />
            <XAxis dataKey="index" {...AXIS_PROPS} tickFormatter={(i) => data[i - 1]?.label ?? ""} minTickGap={24} />
            <YAxis domain={[0, 100]} ticks={[0, 25, 50, 75, 100]} {...AXIS_PROPS} />
            <ReferenceLine
              y={SCORE_THRESHOLDS.STRONG}
              stroke="var(--color-score-strong)"
              strokeDasharray="4 4"
              strokeOpacity={0.6}
            />
            <Tooltip
              {...TOOLTIP_PROPS}
              labelFormatter={(_, payload) => {
                const p = payload?.[0]?.payload
                return p ? `${INTERVIEW_TYPE_LABELS[p.type]} · ${formatDate(p.date)}` : ""
              }}
              formatter={(value, name) => [value, METRICS.find((m) => m.key === name)?.label ?? name]}
            />
            {lines.map((m) => (
              <Line
                key={m.key}
                type="monotone"
                dataKey={m.key}
                name={m.key}
                stroke={m.color}
                strokeWidth={2.5}
                dot={view === "overall" && !type ? <TypeDot /> : { r: 3.5, fill: m.color, strokeWidth: 0 }}
                activeDot={{ r: 6, cursor: "pointer" }}
                connectNulls
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {view === "overall" ? (
          types.map((t) => (
            <span key={t} className="flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", TYPE_DOT_BG[t])} aria-hidden="true" />
              {INTERVIEW_TYPE_LABELS[t]}
            </span>
          ))
        ) : (
          lines.map((m) => (
            <span key={m.key} className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 rounded-full" style={{ background: m.color }} aria-hidden="true" />
              {m.label}
            </span>
          ))
        )}
        <span className="flex items-center gap-1.5 sm:ml-auto">
          <span className="h-0 w-3 border-t border-dashed border-score-strong" aria-hidden="true" />
          Strong ({SCORE_THRESHOLDS.STRONG}+) · click a point to open its report
        </span>
      </div>
    </div>
  )
}
