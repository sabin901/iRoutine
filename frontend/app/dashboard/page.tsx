import { TodayTimeline } from '@/components/dashboard/today-timeline'
import { ActivityForm } from '@/components/dashboard/activity-form'
import { InterruptionForm } from '@/components/dashboard/interruption-form'
import { DailyPlanComponent } from '@/components/dashboard/daily-plan'
import { DailySummary } from '@/components/dashboard/daily-summary'
import { StreaksPanel } from '@/components/dashboard/streaks-panel'
import { AchievementsPanel } from '@/components/dashboard/achievements-panel'
import { DashboardStats } from '@/components/dashboard/dashboard-stats'
import { EnergyTracker } from '@/components/dashboard/energy-tracker'
import { DailyReflectionComponent } from '@/components/dashboard/daily-reflection'
import { PageHeader } from '@/components/dashboard/section-shell'
import { ActivationOnboarding } from '@/components/dashboard/activation-onboarding'
import { format } from 'date-fns'
import Link from 'next/link'
import { LayoutDashboard, Plus } from 'lucide-react'

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function DashboardPage() {
  const today = format(new Date(), 'EEEE, MMMM d')
  const greeting = getGreeting()

  return (
    <div className="animate-fade-in pb-16">
      <div className="mb-8">
        <PageHeader
          icon={LayoutDashboard}
          section="Today"
          title={greeting}
          description={`${today}. A little focus. A little progress. Your day, at a glance.`}
          action={
            <Link href="/dashboard/planner" className="btn-primary inline-flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Plan day
            </Link>
          }
        />
      </div>

      <ActivationOnboarding />

      <div className="mb-8 animate-slide-up">
        <DashboardStats />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 xl:grid-cols-3">
        <section className="animate-slide-up xl:col-span-2" style={{ animationDelay: '50ms' }} aria-label="Today's timeline">
          <TodayTimeline />
        </section>
        <section className="animate-slide-up" style={{ animationDelay: '100ms' }} aria-label="Today's plan">
          <DailyPlanComponent />
        </section>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="animate-slide-up" aria-label="Energy">
          <EnergyTracker />
        </section>
        <section className="animate-slide-up" aria-label="Log activity">
          <ActivityForm />
        </section>

      </div>

      <details className="card mt-6 p-5">
        <summary className="font-medium text-slate-700">Log an interruption</summary>
        <div className="mt-5 max-w-xl"><InterruptionForm /></div>
      </details>
      <details className="card mt-4 p-5">
        <summary className="font-medium text-slate-700">Daily summary, streaks & achievements</summary>
        <div className="mt-5 grid gap-5 lg:grid-cols-2"><DailySummary /><div className="space-y-5"><StreaksPanel /><AchievementsPanel /></div></div>
      </details>

      <details className="card mt-4 p-5">
        <summary className="font-medium text-slate-700">Reflect on your day</summary>
        <div className="mt-5"><DailyReflectionComponent /></div>
      </details>
    </div>
  )
}
