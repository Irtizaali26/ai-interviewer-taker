import { useCallback, useState } from "react"
import { NavLink } from "react-router-dom"
import { ChevronLeft, ChevronRight, History as HistoryIcon, Mic } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { HistoryRow } from "@/components/history/HistoryRow"
import { cn } from "@/lib/utils"
import { useApiResource } from "@/hooks/useApiResource"
import { deleteSession, listSessions } from "@/api/interview.api"
import {
  INTERVIEW_TYPE_LABELS,
  INTERVIEW_TYPES,
  ROUTES,
  SESSION_STATUS,
  SESSION_STATUS_LABELS,
} from "@/config/constants"

const PAGE_SIZE = 10

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "oldest", label: "Oldest" },
]

/** Pill toggle group — same selected/unselected tokens as the setup + profile pickers. */
const FilterGroup = ({ label, options, value, onChange }) => (
  <div className="flex flex-col gap-1.5">
    <span className="text-xs font-medium text-muted-foreground">{label}</span>
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          aria-pressed={value === opt.value}
          className={cn(
            "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
            value === opt.value
              ? "border-primary bg-primary/10 text-foreground ring-2 ring-ring"
              : "border-border bg-background text-muted-foreground hover:text-foreground",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  </div>
)

const TYPE_OPTIONS = [
  { value: "", label: "All types" },
  ...Object.values(INTERVIEW_TYPES).map((t) => ({ value: t, label: INTERVIEW_TYPE_LABELS[t] })),
]

const STATUS_OPTIONS = [
  { value: "", label: "Any status" },
  ...Object.values(SESSION_STATUS).map((s) => ({ value: s, label: SESSION_STATUS_LABELS[s] })),
]

const History = () => {
  const [type, setType] = useState("")
  const [status, setStatus] = useState("")
  const [sort, setSort] = useState("newest")
  const [page, setPage] = useState(1)

  const [reload, setReload] = useState(0)
  const [actionError, setActionError] = useState("")

  const query = {
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
    sort,
    page,
    limit: PAGE_SIZE,
  }
  const { data, error: loadError, loading } = useApiResource(JSON.stringify({ ...query, reload }), () =>
    listSessions(query),
  )
  const result = data ?? { sessions: [], total: 0, pages: 1 }
  const error = actionError || loadError

  // Any filter change starts again from page 1.
  const changeFilter = (setter) => (value) => {
    setter(value)
    setPage(1)
  }

  const handleDelete = useCallback(
    async (id) => {
      setActionError("")
      try {
        await deleteSession(id)
        // Step back a page if this deleted the last row of the current page.
        if (result.sessions.length === 1 && page > 1) setPage((p) => p - 1)
        else setReload((n) => n + 1)
      } catch (err) {
        setActionError(err.message)
      }
    },
    [result.sessions.length, page],
  )

  const filtered = Boolean(type || status)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="flex items-center gap-2 text-xl font-semibold text-foreground">
            <HistoryIcon className="size-5 text-primary" aria-hidden="true" />
            Interview History
          </h1>
          <p className="text-sm text-muted-foreground">
            Every practice session you have taken. Open a report, replay the conversation, or clean up old sessions.
          </p>
        </div>
        <Button render={<NavLink to={ROUTES.INTERVIEW_SETUP} />}>
          <Mic className="size-4" aria-hidden="true" />
          New Interview
        </Button>
      </div>

      <Card>
        <CardContent className="flex flex-col gap-4">
          <FilterGroup label="Interview type" options={TYPE_OPTIONS} value={type} onChange={changeFilter(setType)} />
          <div className="flex flex-wrap gap-6">
            <FilterGroup label="Status" options={STATUS_OPTIONS} value={status} onChange={changeFilter(setStatus)} />
            <FilterGroup label="Sort" options={SORTS} value={sort} onChange={changeFilter(setSort)} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sessions</CardTitle>
          <CardDescription>
            {loading ? "Loading…" : `${result.total} session${result.total === 1 ? "" : "s"}${filtered ? " match these filters" : ""}`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <div className="mb-3 flex items-center gap-3">
              <p className="text-sm text-destructive">{error}</p>
              <Button variant="outline" size="sm" onClick={() => setReload((n) => n + 1)}>
                Retry
              </Button>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col gap-3">
              {Array.from({ length: 4 }, (_, i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : result.sessions.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border py-10 text-center">
              <span className="flex size-10 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <HistoryIcon className="size-5" aria-hidden="true" />
              </span>
              <p className="text-sm text-muted-foreground">
                {filtered ? "No sessions match these filters." : "No interviews yet — start your first one."}
              </p>
              {filtered ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setType("")
                    setStatus("")
                    setPage(1)
                  }}
                >
                  Clear filters
                </Button>
              ) : (
                <Button size="sm" variant="outline" render={<NavLink to={ROUTES.INTERVIEW_SETUP} />}>
                  Start New Interview
                </Button>
              )}
            </div>
          ) : (
            <ul className="flex flex-col divide-y divide-border">
              {result.sessions.map((s) => (
                <HistoryRow key={s._id} session={s} onDelete={handleDelete} />
              ))}
            </ul>
          )}

          {result.pages > 1 && (
            <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
              <Button variant="outline" size="sm" onClick={() => setPage((p) => p - 1)} disabled={page <= 1 || loading}>
                <ChevronLeft className="size-4" aria-hidden="true" />
                Previous
              </Button>
              <span className="text-xs tabular-nums text-muted-foreground">
                Page {page} of {result.pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => p + 1)}
                disabled={page >= result.pages || loading}
              >
                Next
                <ChevronRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default History
