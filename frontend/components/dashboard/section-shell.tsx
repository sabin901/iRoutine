import type React from 'react'
import type { LucideIcon } from 'lucide-react'

export function PageHeader({
  icon: _Icon,
  section,
  title,
  description,
  action,
  children,
}: {
  icon?: LucideIcon
  section: string
  title: string
  description: string
  action?: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="section-label mb-2">{section}</p>
          <h1 className="text-2xl font-semibold leading-tight text-slate-900 sm:text-3xl">{title}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">{description}</p>
        </div>
        {action ? <div className="flex shrink-0 flex-wrap gap-2">{action}</div> : null}
      </div>
      {children ? <div className="mt-6">{children}</div> : null}
    </div>
  )
}

export function InsightStrip({
  items,
}: {
  items: Array<{
    label: string
    value: string
    tone?: 'sky' | 'emerald' | 'amber' | 'red' | 'slate'
  }>
}) {

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-xl border border-slate-200/80 bg-white px-4 py-3">
          <p className="text-xs font-medium text-slate-500">{item.label}</p>
          <p className="mt-1 text-sm font-semibold leading-5">{item.value}</p>
        </div>
      ))}
    </div>
  )
}

export function EmptyState({
  icon: _Icon,
  title,
  description,
  action,
}: {
  icon?: LucideIcon
  title: string
  description: string
  action?: React.ReactNode
}) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-6 py-8 text-center">
      <div className="mx-auto mb-4 h-1.5 w-14 rounded-full bg-slate-300" aria-hidden="true" />
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-slate-500">{description}</p>
      {action ? <div className="mt-5 flex justify-center">{action}</div> : null}
    </div>
  )
}
