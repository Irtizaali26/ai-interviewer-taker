import { Mic, Brain, LineChart } from "lucide-react"

const PANEL_POINTS = [
  { icon: Mic, text: "Real spoken interviews with sub-800ms latency" },
  { icon: Brain, text: "Adaptive follow-ups based on your actual answers" },
  { icon: LineChart, text: "Objective scoring on every session" },
]

/**
 * @param {{ children: React.ReactNode }} props - the auth card content
 */
export function AuthLayout({ children }) {
  return (
    <div className="mx-auto grid w-full max-w-4xl flex-1 grid-cols-1 items-center gap-10 py-6 lg:grid-cols-2 lg:gap-16">
      <div className="hidden flex-col gap-6 lg:flex">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-semibold tracking-tight text-balance text-foreground">
            Walk into your next interview already warmed up.
          </h1>
          <p className="text-sm text-muted-foreground">
            SmartPrep pairs you with a voice AI interviewer that adapts to what
            you say, then scores the session so you know what to work on next.
          </p>
        </div>

        <ul className="flex flex-col gap-3">
          {PANEL_POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-sm text-foreground">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>

      <div className="animate-fade-in-up mx-auto flex w-full max-w-sm flex-col gap-6">
        {children}
      </div>
    </div>
  )
}
