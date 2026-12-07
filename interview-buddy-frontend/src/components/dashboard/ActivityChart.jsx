import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

import { formatShortDate } from "@/lib/format"
import { AXIS_PROPS, GRID_PROPS, TOOLTIP_PROPS } from "@/components/dashboard/chartTheme"

/**
 * Sessions per week for the last eight weeks.
 * @param {{ activity: {weekStart: string, count: number}[] }} props
 */
export function ActivityChart({ activity }) {
  const data = activity.map((w) => ({ ...w, label: formatShortDate(w.weekStart) }))

  return (
    <div className="h-44 w-full" role="img" aria-label="Bar chart of practice sessions per week">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -24 }}>
          <CartesianGrid {...GRID_PROPS} />
          <XAxis dataKey="label" {...AXIS_PROPS} interval="preserveStartEnd" minTickGap={12} />
          <YAxis allowDecimals={false} {...AXIS_PROPS} />
          <Tooltip
            {...TOOLTIP_PROPS}
            cursor={{ fill: "var(--muted)" }}
            labelFormatter={(label) => `Week of ${label}`}
            formatter={(value) => [value, "Sessions"]}
          />
          <Bar dataKey="count" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={32} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
