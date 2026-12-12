import { SettingsForm } from '@/components/dashboard/settings-form'
import { FeedbackForm } from '@/components/dashboard/feedback-form'
import { GrowthTools } from '@/components/dashboard/growth-tools'
import { BetaLaunchPanel } from '@/components/dashboard/beta-launch-panel'
import { PageHeader } from '@/components/dashboard/section-shell'
import { Settings } from 'lucide-react'

export default function SettingsPage() {
  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <PageHeader
        icon={Settings}
        section="Settings"
        title="Settings"
        description="Your profile, preferences and data."
      />

      <SettingsForm />
      <details className="card p-5">
        <summary className="font-medium text-slate-700">Beta testing tools</summary>
        <div className="mt-5"><BetaLaunchPanel /></div>
      </details>
      <details className="card p-5">
        <summary className="font-medium text-slate-700">Reports, calendar & data tools</summary>
        <div className="mt-5"><GrowthTools /></div>
      </details>
      <FeedbackForm />
    </div>
  )
}
