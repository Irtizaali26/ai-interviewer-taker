import { useState } from 'react'

/**
 * Temporary design-token showcase (not a real route).
 * Renders every semantic token from index.css so the palette, typography,
 * radius, and app tokens (score / persona / status) can be eyeballed in
 * both light and dark mode. Uses semantic token utilities only — no raw
 * Tailwind color classes. Replaced by the real app shell in feature 01.
 */

const Swatch = ({ label, className }) => (
  <div className="flex flex-col gap-2">
    <div className={`h-16 rounded-lg border border-border ${className}`} />
    <span className="text-xs text-muted-foreground">{label}</span>
  </div>
)

const ScoreBar = ({ label, value, className }) => (
  <div className="flex flex-col gap-1.5">
    <div className="flex items-center justify-between text-xs">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-foreground">{value}</span>
    </div>
    <div className="h-1.5 w-full rounded-full bg-score-track">
      <div className={`h-1.5 rounded-full ${className}`} style={{ width: `${value}%` }} />
    </div>
  </div>
)

const Badge = ({ children, className }) => (
  <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>
    {children}
  </span>
)

const Section = ({ title, children }) => (
  <section className="flex flex-col gap-4">
    <h2 className="text-base font-semibold text-foreground">{title}</h2>
    {children}
  </section>
)

const App = () => {
  const [dark, setDark] = useState(false)

  const toggleTheme = () => {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle('dark', next)
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-6 py-8">
        {/* Header */}
        <header className="flex items-center justify-between border-b border-border pb-4">
          <div className="flex flex-col gap-1">
            <span className="text-lg font-semibold text-primary">SmartPrep</span>
            <span className="text-xs text-muted-foreground">Design token showcase</span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground"
          >
            {dark ? 'Light mode' : 'Dark mode'}
          </button>
        </header>

        {/* Typography scale */}
        <Section title="Typography (Inter)">
          <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
            <p className="text-3xl font-semibold text-foreground">30 · Dashboard stat number</p>
            <p className="text-xl font-semibold text-foreground">20 · Page / section heading</p>
            <p className="text-base font-semibold text-foreground">16 · Card title</p>
            <p className="text-sm font-medium text-foreground">14 · Body / primary text</p>
            <p className="text-xs text-muted-foreground">12 · Secondary / label / timestamp</p>
          </div>
        </Section>

        {/* Core semantic tokens */}
        <Section title="Core semantic tokens">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            <Swatch label="background" className="bg-background" />
            <Swatch label="card" className="bg-card" />
            <Swatch label="primary" className="bg-primary" />
            <Swatch label="primary-foreground" className="bg-primary-foreground" />
            <Swatch label="secondary" className="bg-secondary" />
            <Swatch label="muted" className="bg-muted" />
            <Swatch label="accent" className="bg-accent" />
            <Swatch label="destructive" className="bg-destructive" />
            <Swatch label="border" className="bg-border" />
            <Swatch label="input" className="bg-input" />
          </div>
        </Section>

        {/* Buttons */}
        <Section title="Buttons">
          <div className="flex flex-wrap gap-3">
            <button className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
              Primary
            </button>
            <button className="rounded-md bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground hover:opacity-90">
              Secondary
            </button>
            <button className="rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground">
              Outline
            </button>
            <button className="rounded-md px-4 py-2 text-sm font-medium text-foreground hover:bg-accent hover:text-accent-foreground">
              Ghost
            </button>
            <button className="rounded-md bg-destructive px-4 py-2 text-sm font-medium text-white hover:opacity-90">
              Destructive
            </button>
          </div>
        </Section>

        {/* App tokens: score bands, personas, statuses */}
        <div className="grid gap-6 lg:grid-cols-3">
          <Section title="Score bands">
            <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
              <ScoreBar label="Strong (80–100)" value={88} className="bg-score-strong" />
              <ScoreBar label="Good (60–79)" value={72} className="bg-score-good" />
              <ScoreBar label="Weak (< 60)" value={45} className="bg-score-weak" />
            </div>
          </Section>

          <Section title="Persona identity">
            <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-6 shadow-sm">
              <Badge className="bg-persona-strict/10 text-persona-strict">Strict</Badge>
              <Badge className="bg-persona-friendly/10 text-persona-friendly">Friendly</Badge>
              <Badge className="bg-persona-technical/10 text-persona-technical">Technical</Badge>
            </div>
          </Section>

          <Section title="Session status">
            <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-6 shadow-sm">
              <Badge className="bg-status-completed/10 text-status-completed">Completed</Badge>
              <Badge className="bg-status-progress/10 text-status-progress">In progress</Badge>
              <Badge className="bg-status-interrupted/10 text-status-interrupted">Interrupted</Badge>
            </div>
          </Section>
        </div>

        {/* Radius scale */}
        <Section title="Radius scale">
          <div className="flex flex-wrap items-end gap-4">
            {['rounded-sm', 'rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-2xl'].map((r) => (
              <div key={r} className="flex flex-col items-center gap-2">
                <div className={`h-16 w-16 border border-border bg-primary/15 ${r}`} />
                <span className="text-xs text-muted-foreground">{r}</span>
              </div>
            ))}
          </div>
        </Section>

        {/* Sample interview card */}
        <Section title="Sample card">
          <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-foreground">System Design Mock</h3>
              <Badge className="bg-status-completed/10 text-status-completed">Completed</Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              45-minute session · Technical persona · scored across relevance, keywords, and fluency.
            </p>
            <ScoreBar label="Overall score" value={82} className="bg-score-strong" />
            <div className="flex gap-2">
              <Badge className="bg-persona-technical/10 text-persona-technical">Technical</Badge>
              <Badge className="bg-muted text-muted-foreground">System Design</Badge>
            </div>
          </div>
        </Section>
      </div>
    </main>
  )
}

export default App
