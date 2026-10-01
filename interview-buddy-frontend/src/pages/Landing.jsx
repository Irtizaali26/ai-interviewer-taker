import { NavLink } from "react-router-dom"
import { ArrowRight, Mic, Brain, LineChart, MessageSquareText, CheckCircle2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ROUTES } from "@/config/constants"

const FEATURES = [
  {
    icon: Mic,
    title: "Real spoken interviews",
    description:
      "Full-duplex voice conversation, not a form. Answer out loud like you would in the real room.",
  },
  {
    icon: Brain,
    title: "Adaptive follow-ups",
    description:
      "The AI interviewer listens to what you actually said and asks a relevant follow-up — every time.",
  },
  {
    icon: MessageSquareText,
    title: "Four interview tracks",
    description:
      "HR/Behavioral, Python, System Design, and Web Development, each with a persona that matches the room.",
  },
  {
    icon: LineChart,
    title: "Objective feedback",
    description:
      "Relevance, keyword coverage, and fluency scored per answer, rolled into one clear Report Card.",
  },
]

const STEPS = [
  { step: "01", title: "Pick a track & persona", description: "Choose the interview type and the interviewer style you want to practice against." },
  { step: "02", title: "Talk it out", description: "Speak your answers naturally — the AI listens, adapts, and keeps the conversation moving." },
  { step: "03", title: "Review your Report Card", description: "See exactly where you were strong and where to improve before the real interview." },
]

const Landing = () => {
  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative -mx-4 -mt-8 flex flex-col items-center gap-6 overflow-hidden bg-radial-glow px-4 pt-20 pb-16 text-center sm:-mx-6 sm:px-6">
        <Badge variant="outline" className="gap-1.5 text-muted-foreground">
          <span className="size-1.5 rounded-full bg-primary" />
          Voice-first mock interviews
        </Badge>

        <h1 className="animate-fade-in-up max-w-2xl text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          Practice interviews that actually{" "}
          <span className="text-primary">talk back.</span>
        </h1>

        <p
          className="animate-fade-in-up max-w-md text-base text-muted-foreground"
          style={{ animationDelay: "80ms" }}
        >
          SmartPrep runs real, spoken mock interviews with an AI interviewer that
          adapts to your answers, then scores your performance so you know
          exactly what to improve.
        </p>

        <div
          className="animate-fade-in-up flex flex-col items-center gap-3 sm:flex-row"
          style={{ animationDelay: "160ms" }}
        >
          <Button size="lg" render={<NavLink to={ROUTES.REGISTER} />}>
            Get Started
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
          <Button size="lg" variant="ghost" render={<NavLink to={ROUTES.LOGIN} />}>
            Log In
          </Button>
        </div>

        <div
          className="animate-fade-in-up flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground"
          style={{ animationDelay: "220ms" }}
        >
          {["Sub-800ms voice latency", "4 interview tracks", "Free to start"].map((item) => (
            <span key={item} className="flex items-center gap-1.5">
              <CheckCircle2 className="size-3.5 text-primary" aria-hidden="true" />
              {item}
            </span>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="flex flex-col gap-8 py-16">
        <div className="mx-auto flex max-w-lg flex-col gap-2 text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">
            Everything a real interview needs
          </h2>
          <p className="text-sm text-muted-foreground">
            Built around the parts of interview prep that static question banks can&apos;t replicate.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {FEATURES.map(({ icon: Icon, title, description }) => (
            <Card key={title} className="transition-shadow hover:shadow-md">
              <CardHeader className="gap-3">
                <span className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <CardTitle>{title}</CardTitle>
                <CardDescription>{description}</CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="flex flex-col gap-8 border-t border-border py-16">
        <div className="mx-auto flex max-w-lg flex-col gap-2 text-center">
          <h2 className="text-2xl font-semibold tracking-tight text-foreground">How it works</h2>
          <p className="text-sm text-muted-foreground">Three steps, start to finish.</p>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {STEPS.map(({ step, title, description }) => (
            <div key={step} className="flex flex-col gap-2">
              <span className="text-sm font-semibold text-primary">{step}</span>
              <h3 className="text-base font-semibold text-foreground">{title}</h3>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Final CTA */}
      <section className="border-t border-border py-16">
        <Card className="relative overflow-hidden bg-radial-glow">
          <CardHeader className="items-center gap-4 text-center">
            <CardTitle className="text-xl">Ready to practice out loud?</CardTitle>
            <CardDescription className="max-w-sm">
              Create a free account and start your first mock interview in under five minutes.
            </CardDescription>
            <Button render={<NavLink to={ROUTES.REGISTER} />}>
              Get Started
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </CardHeader>
        </Card>
      </section>
    </div>
  )
}

export default Landing
