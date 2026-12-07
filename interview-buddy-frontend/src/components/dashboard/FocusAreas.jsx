import { ThumbsUp, TriangleAlert } from "lucide-react"

import { Badge } from "@/components/ui/badge"

const TagList = ({ items, empty }) =>
  items.length ? (
    <div className="flex flex-wrap gap-1.5">
      {items.map(({ label, count }) => (
        <Badge key={label} variant="secondary" className="gap-1.5">
          {label}
          {count > 1 && <span className="tabular-nums text-muted-foreground">×{count}</span>}
        </Badge>
      ))}
    </div>
  ) : (
    <p className="text-xs text-muted-foreground">{empty}</p>
  )

/**
 * Weak areas and strengths that recur across report cards — what to practise next.
 * @param {{ weakAreas: {label: string, count: number}[], strengths: {label: string, count: number}[] }} props
 */
export function FocusAreas({ weakAreas, strengths }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
      <div className="flex flex-col gap-2">
        <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          <TriangleAlert className="size-4 text-score-weak" aria-hidden="true" />
          Recurring weak areas
        </span>
        <TagList items={weakAreas} empty="No recurring weak areas — nice." />
      </div>
      <div className="flex flex-col gap-2">
        <span className="flex items-center gap-1.5 text-sm font-medium text-foreground">
          <ThumbsUp className="size-4 text-score-strong" aria-hidden="true" />
          Consistent strengths
        </span>
        <TagList items={strengths} empty="Strengths appear once answers score 80+." />
      </div>
    </div>
  )
}
