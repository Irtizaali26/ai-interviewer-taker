import { Button } from '@/components/ui/button'

const App = () => {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 px-6 py-16 text-white sm:px-8 lg:px-12">
      <section className="mx-auto flex max-w-5xl flex-col items-start gap-8 rounded-3xl border border-white/10 bg-white/10 p-8 shadow-2xl shadow-black/20 backdrop-blur md:p-12">
        <div className="inline-flex items-center rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-sm font-medium text-cyan-200">
          Tailwind + shadcn is live
        </div>

        <div className="space-y-4">
          <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
            Practice interviews with a polished, modern experience.
          </h1>
          <p className="max-w-2xl text-lg text-slate-300 sm:text-xl">
            This starter screen shows off Tailwind utility styling and a shadcn button component in one place.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button>Start Practicing</Button>
          <Button variant="outline">View Demo</Button>
        </div>
      </section>
    </main>
  )
}

export default App