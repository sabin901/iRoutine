'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { clearPreviewSession, isDemoMode } from '@/lib/env'
import { Brand } from '@/components/brand'
import { CalendarDays, Home, LineChart, LogOut, Settings, UserRound, WalletCards } from 'lucide-react'

export type DashboardUser = {
  id: string
  email?: string | null
  user_metadata?: { name?: string }
}

export function DashboardNav({ user }: { user: DashboardUser }) {
  const router = useRouter()
  const pathname = usePathname()
  const supabase = createClient()
  const displayName =
    user.user_metadata?.name ||
    user.email?.split('@')[0] ||
    'Demo User'

  const preview = user.id === 'demo-user-id'

  const handleSignOut = async () => {
    const demo = preview || isDemoMode()
    clearPreviewSession()

    if (demo) {
      router.push('/')
      router.refresh()
      return
    }

    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const navItems = [
    { href: '/dashboard', label: 'Today', Icon: Home },
    { href: '/dashboard/finances', label: 'Finances', Icon: WalletCards },
    { href: '/dashboard/planner', label: 'Planner', Icon: CalendarDays },
    { href: '/dashboard/insights', label: 'Insights', Icon: LineChart },
    { href: '/dashboard/settings', label: 'Settings', Icon: Settings },
  ]

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-3">
          <Link href="/" aria-label="iRoutine home"><Brand /></Link>
          <div className="flex items-center gap-3">
            <span className="hidden items-center gap-2 text-sm text-slate-500 sm:flex"><UserRound className="h-4 w-4" /><span className="max-w-36 truncate">{preview ? 'Sample workspace' : displayName}</span></span>
            {preview && <Link href="/auth/signup" className="hidden text-sm font-medium text-sky-700 sm:block">Create account</Link>}
            <button onClick={handleSignOut} className="inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100">
              <LogOut className="h-4 w-4" /><span>{preview ? 'Exit sample' : 'Sign out'}</span>
            </button>
          </div>
        </div>
        <nav aria-label="Workspace" className="grid grid-cols-5 gap-1 sm:flex sm:gap-6">
          {navItems.map(({ href, label, Icon }) => (
            <Link key={href} href={href} aria-current={(pathname === href || (href !== '/dashboard' && pathname.startsWith(href + '/')) || (href === '/dashboard/finances' && pathname === '/dashboard/decisions')) ? 'page' : undefined}
              className={`flex min-w-0 flex-col items-center gap-1 border-b-2 px-1 py-3 text-xs font-medium transition-colors sm:flex-row sm:gap-2 sm:px-1 sm:text-sm ${(pathname === href || (href !== '/dashboard' && pathname.startsWith(href + '/')) || (href === '/dashboard/finances' && pathname === '/dashboard/decisions')) ? 'border-sky-600 text-sky-700' : 'border-transparent text-slate-500 hover:border-slate-200 hover:text-slate-900'}`}>
              <Icon className="h-4 w-4" /><span>{label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </header>
  )
}
