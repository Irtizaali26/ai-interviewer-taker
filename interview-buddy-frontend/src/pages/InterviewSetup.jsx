import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { CheckCircle2, ArrowRight, Check, Gauge, Sparkles } from "lucide-react"

import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import { createSession } from "@/api/interview.api"
import { useInterviewStore } from "@/store/useInterviewStore"
import { TYPE_ICONS, TYPE_DESCRIPTIONS, PERSONA_ICONS, PERSONA_TOKEN } from "@/config/interviewMeta"
import {
  INTERVIEW_TYPES,
  INTERVIEW_TYPE_LABELS,
  PERSONAS,
  PERSONA_LABELS,
  PERSONA_DESCRIPTIONS,
  DIFFICULTY,
  DIFFICULTY_LABELS,
  DIFFICULTY_DESCRIPTIONS,
  SUBJECT_MODEL_TYPES,
  interviewRoute,
} from "@/config/constants"

const TYPE_OPTIONS = Object.values(INTERVIEW_TYPES)
const PERSONA_OPTIONS = Object.values(PERSONAS)
const DIFFICULTY_OPTIONS = Object.values(DIFFICULTY)

const selectableCardClasses = (selected) =>
  cn(
    "group relative cursor-pointer text-left transition-all duration-200 ring-1 hover:-translate-y-0.5",
    selected
      ? "border-primary ring-2 ring-ring bg-primary/5 shadow-md"
      : "border-border ring-transparent hover:bg-muted/50 hover:shadow-md",
  )

const StepIndicator = ({ number, label, done, active }) => (
  <div className="flex items-center gap-2">
    <span
      className={cn(
        "flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition-colors",
        done
          ? "bg-primary text-primary-foreground"
          : active
            ? "bg-primary/10 text-primary ring-1 ring-primary"
            : "bg-muted text-muted-foreground",
      )}
    >
      {done ? <Check className="size-3.5" /> : number}
    </span>
    <span className={cn("text-sm font-medium", done || active ? "text-foreground" : "text-muted-foreground")}>
      {label}
    </span>
  </div>
)

const InterviewSetup = () => {
  const navigate = useNavigate()
  const setSession = useInterviewStore((s) => s.setSession)

  const [type, setType] = useState(null)
  const [persona, setPersona] = useState(null)
  const [difficulty, setDifficulty] = useState(DIFFICULTY.MEDIUM)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  const canStart = Boolean(type && persona) && !loading

  const handleStart = async () => {
    setError("")
    setLoading(true)
    try {
      const { session } = await createSession({ type, persona, difficulty })
      setSession(session._id)
      navigate(interviewRoute(session._id))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col gap-8 pb-36 sm:pb-24">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold text-foreground">New Interview</h1>
          <p className="text-sm text-muted-foreground">
            Choose an interview type, an interviewer persona and a difficulty level to get started.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <StepIndicator number="1" label="Interview Type" done={Boolean(type)} active={!type} />
          <div className="h-px w-8 bg-border" />
          <StepIndicator number="2" label="Persona" done={Boolean(persona)} active={Boolean(type) && !persona} />
          <div className="h-px w-8 bg-border" />
          <StepIndicator number="3" label="Difficulty" done={Boolean(type && persona)} active={false} />
        </div>
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-foreground">1. Interview Type</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {TYPE_OPTIONS.map((option) => {
            const Icon = TYPE_ICONS[option]
            const selected = type === option
            return (
              <Card
                key={option}
                role="button"
                tabIndex={0}
                onClick={() => setType(option)}
                onKeyDown={(e) => e.key === "Enter" && setType(option)}
                className={selectableCardClasses(selected)}
              >
                <CardHeader className="gap-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "flex size-9 items-center justify-center rounded-lg transition-colors",
                        selected ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
                      )}
                    >
                      <Icon className="size-4.5" aria-hidden="true" />
                    </span>
                    {selected && (
                      <CheckCircle2 className="size-4.5 animate-fade-in-up text-primary" aria-hidden="true" />
                    )}
                  </div>
                  <CardTitle>{INTERVIEW_TYPE_LABELS[option]}</CardTitle>
                  {SUBJECT_MODEL_TYPES.includes(option) && (
                    <Badge variant="outline" className="w-fit gap-1 text-primary">
                      <Sparkles className="size-3" aria-hidden="true" />
                      Fine-tuned model
                    </Badge>
                  )}
                  <CardDescription>{TYPE_DESCRIPTIONS[option]}</CardDescription>
                </CardHeader>
              </Card>
            )
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-foreground">2. Persona</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {PERSONA_OPTIONS.map((option) => {
            const Icon = PERSONA_ICONS[option]
            const selected = persona === option
            return (
              <Card
                key={option}
                role="button"
                tabIndex={0}
                onClick={() => setPersona(option)}
                onKeyDown={(e) => e.key === "Enter" && setPersona(option)}
                className={selectableCardClasses(selected)}
              >
                <CardHeader className="gap-2">
                  <div className="flex items-center justify-between">
                    <span className={cn("flex size-9 items-center justify-center rounded-lg bg-muted", PERSONA_TOKEN[option])}>
                      <Icon className="size-4.5" aria-hidden="true" />
                    </span>
                    {selected && (
                      <CheckCircle2 className="size-4.5 animate-fade-in-up text-primary" aria-hidden="true" />
                    )}
                  </div>
                  <CardTitle>{PERSONA_LABELS[option]}</CardTitle>
                  <CardDescription>{PERSONA_DESCRIPTIONS[option]}</CardDescription>
                </CardHeader>
              </Card>
            )
          })}
        </div>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-foreground">3. Difficulty</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {DIFFICULTY_OPTIONS.map((option) => {
            const selected = difficulty === option
            return (
              <Card
                key={option}
                role="button"
                tabIndex={0}
                onClick={() => setDifficulty(option)}
                onKeyDown={(e) => e.key === "Enter" && setDifficulty(option)}
                className={selectableCardClasses(selected)}
              >
                <CardHeader className="gap-2">
                  <div className="flex items-center justify-between">
                    <CardTitle>{DIFFICULTY_LABELS[option]}</CardTitle>
                    {selected && (
                      <CheckCircle2 className="size-4.5 animate-fade-in-up text-primary" aria-hidden="true" />
                    )}
                  </div>
                  <CardDescription>{DIFFICULTY_DESCRIPTIONS[option]}</CardDescription>
                </CardHeader>
              </Card>
            )
          })}
        </div>
      </section>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/90 backdrop-blur-md sm:sticky sm:inset-x-auto sm:bottom-auto sm:border-0 sm:bg-transparent sm:backdrop-blur-none">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-0 sm:py-0">
          <div className="flex flex-wrap items-center gap-2">
            {type && (
              <Badge variant="secondary" className="gap-1">
                {(() => {
                  const Icon = TYPE_ICONS[type]
                  return <Icon className="size-3" aria-hidden="true" />
                })()}
                {INTERVIEW_TYPE_LABELS[type]}
              </Badge>
            )}
            {persona && (
              <Badge variant="secondary" className="gap-1">
                {(() => {
                  const Icon = PERSONA_ICONS[persona]
                  return <Icon className="size-3" aria-hidden="true" />
                })()}
                {PERSONA_LABELS[persona]}
              </Badge>
            )}
            {type && persona && (
              <Badge variant="secondary" className="gap-1">
                <Gauge className="size-3" aria-hidden="true" />
                {DIFFICULTY_LABELS[difficulty]}
              </Badge>
            )}
            {!type && !persona && (
              <p className="text-xs text-muted-foreground">Choose a type and persona to continue</p>
            )}
          </div>
          <Button onClick={handleStart} disabled={!canStart} className="w-full sm:w-auto">
            {loading
              ? SUBJECT_MODEL_TYPES.includes(type)
                ? "Preparing questions…"
                : "Starting…"
              : "Start Interview"}
            {!loading && <ArrowRight className="size-4" aria-hidden="true" />}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default InterviewSetup
