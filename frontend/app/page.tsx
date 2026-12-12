import Link from 'next/link'
import { ArrowRight, CalendarDays, WalletCards, LineChart } from 'lucide-react'
import { Brand } from '@/components/brand'

const heroImage = 'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1800&q=90'

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <header className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-6 sm:px-10">
        <Link href="/" aria-label="iRoutine home"><Brand dark /></Link>
        <nav aria-label="Main" className="flex items-center gap-5 text-sm font-medium">
          <Link href="/dashboard/insights?preview=true" className="hidden text-slate-300 hover:text-white sm:block">Insights</Link>
          <Link href="/auth/login" className="text-white hover:text-sky-300">Sign in</Link>
        </nav>
      </header>
      <div className="mx-auto grid max-w-7xl gap-8 px-5 pb-10 sm:px-10 lg:min-h-[calc(100vh-100px)] lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-14">
        <section className="relative flex min-h-72 items-end overflow-hidden rounded-3xl p-7 sm:min-h-96 sm:p-10 lg:min-h-[650px]">
          <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url('${heroImage}')` }} aria-hidden="true" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" aria-hidden="true" />
          <div className="relative max-w-lg">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-sky-200">A little clarity, every day</p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight text-white sm:text-5xl lg:text-6xl">Your day.<br />A clearer direction.</h1>
            <p className="mt-5 max-w-md text-base leading-7 text-slate-200">Make time for what matters. Understand your spending. Plan your next step.</p>
          </div>
        </section>
        <section className="space-y-7">
          <div className="rounded-3xl bg-white p-6 text-slate-950 sm:p-8">
            <h2 className="text-2xl font-semibold">Start with today.</h2>
            <p className="mt-3 leading-7 text-slate-600">One simple workspace for your time, money, and plans.</p>
            <div className="mt-7 flex flex-col gap-3">
              <Link href="/auth/signup" className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-5 py-3.5 text-sm font-semibold text-white hover:bg-sky-800">Create your account <ArrowRight className="h-4 w-4" /></Link>
              <Link href="/dashboard?preview=true" className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-5 py-3.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Try sample dashboard</Link>
            </div>
            <p className="mt-3 text-center text-xs text-slate-500">Explore sample data. No account needed.</p>
            <ul className="mt-8 space-y-5 border-t border-slate-200 pt-6">
              {[{ Icon: CalendarDays, title: 'Plan your day', detail: 'A clear view of your tasks and time.' }, { Icon: WalletCards, title: 'See your money clearly', detail: 'Track spending and plan for upcoming deadlines.' }, { Icon: LineChart, title: 'Find your rhythm', detail: 'Understand patterns in your own records.' }].map(({ Icon, title, detail }) => <li key={title} className="flex items-start gap-3"><Icon className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" /><div><h3 className="text-sm font-semibold">{title}</h3><p className="mt-1 text-sm text-slate-500">{detail}</p></div></li>)}
            </ul>
          </div>
          <footer className="flex items-center justify-between gap-4 px-1 text-xs text-slate-400"><span>iRoutine · One day at a time.</span><Link href="/privacy" className="hover:text-white">Your data</Link></footer>
        </section>
      </div>
    </main>
  )
}
