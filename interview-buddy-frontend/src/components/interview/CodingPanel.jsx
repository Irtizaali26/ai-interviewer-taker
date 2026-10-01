import { useState } from "react"
import { ChevronDown, Code2, Send } from "lucide-react"

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { scoreBand, SCORE_TEXT } from "@/lib/score"
import { submitCode } from "@/api/interview.api"
import { CODE_LANGUAGES, CODE_LANGUAGE_LABELS, INTERVIEW_TYPES } from "@/config/constants"

const DEFAULT_LANGUAGE = {
  [INTERVIEW_TYPES.DATABASE]: CODE_LANGUAGES.PYTHON,
  [INTERVIEW_TYPES.WEB_DEVELOPMENT]: CODE_LANGUAGES.JAVASCRIPT,
}

/**
 * Inline coding workspace (Module 4 / FR-6). Collapsible so it doesn't
 * crowd the voice UI; opens when the interviewer asks a coding question.
 * @param {{ sessionId: string, type: string, initialSubmissions?: object[] }} props
 */
export function CodingPanel({ sessionId, type, initialSubmissions = [] }) {
  const [open, setOpen] = useState(false)
  const [language, setLanguage] = useState(DEFAULT_LANGUAGE[type] ?? CODE_LANGUAGES.PYTHON)
  const [question, setQuestion] = useState("")
  const [code, setCode] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState("")
  const [submissions, setSubmissions] = useState(initialSubmissions)

  const latest = submissions[submissions.length - 1]

  const handleKeyDown = (event) => {
    // Tab inserts spaces instead of moving focus — expected in a code editor.
    if (event.key === "Tab") {
      event.preventDefault()
      const { selectionStart, selectionEnd, value } = event.currentTarget
      const next = `${value.slice(0, selectionStart)}    ${value.slice(selectionEnd)}`
      setCode(next)
      requestAnimationFrame(() => {
        event.target.selectionStart = event.target.selectionEnd = selectionStart + 4
      })
    }
  }

  const handleSubmit = async () => {
    setError("")
    setSubmitting(true)
    try {
      const { submission } = await submitCode(sessionId, { code, language, question })
      setSubmissions((prev) => [...prev, submission])
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full items-center justify-between gap-3 text-left"
        >
          <span className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Code2 className="size-4" aria-hidden="true" />
            </span>
            <span className="flex flex-col gap-0.5">
              <CardTitle>Coding Workspace</CardTitle>
              <CardDescription>Write and submit code when the interviewer asks a coding question.</CardDescription>
            </span>
          </span>
          <ChevronDown
            className={cn("size-4 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")}
            aria-hidden="true"
          />
        </button>
      </CardHeader>

      {open && (
        <CardContent className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto]">
            <div className="flex flex-col gap-2">
              <Label htmlFor="code-question">Question (optional)</Label>
              <Input
                id="code-question"
                placeholder="e.g. Write a SQL query for the second highest salary"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label>Language</Label>
              <div className="flex flex-wrap gap-1.5">
                {Object.values(CODE_LANGUAGES).map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setLanguage(lang)}
                    aria-pressed={language === lang}
                    className={cn(
                      "rounded-lg border px-2.5 py-1 text-sm transition-colors",
                      language === lang
                        ? "border-primary bg-primary/10 text-foreground ring-2 ring-ring"
                        : "border-border bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {CODE_LANGUAGE_LABELS[lang]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="code-editor">Your code</Label>
            <textarea
              id="code-editor"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={handleKeyDown}
              spellCheck={false}
              rows={12}
              placeholder="# Write your solution here"
              className="min-h-56 w-full resize-y rounded-lg border border-input bg-muted/40 p-3 font-mono text-sm leading-relaxed text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
            />
          </div>

          {error && <p className="text-xs text-destructive">{error}</p>}

          <div className="flex justify-end">
            <Button onClick={handleSubmit} disabled={submitting || !code.trim()}>
              <Send className="size-4" aria-hidden="true" />
              {submitting ? "Reviewing…" : "Submit Code"}
            </Button>
          </div>

          {latest && (
            <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium text-foreground">Code review</span>
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{latest.reviewer === "gemini" ? "Gemini review" : "Offline check"}</Badge>
                  {typeof latest.score === "number" && (
                    <span className={cn("text-sm font-semibold tabular-nums", SCORE_TEXT[scoreBand(latest.score)])}>
                      {latest.score}/100
                    </span>
                  )}
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{latest.feedback}</p>
              {submissions.length > 1 && (
                <p className="text-xs text-muted-foreground">{submissions.length} submissions this session</p>
              )}
            </div>
          )}
        </CardContent>
      )}
    </Card>
  )
}
