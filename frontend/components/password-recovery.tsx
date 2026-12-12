'use client'

import { useEffect, useState } from 'react'
import type { UserResponse } from '@supabase/supabase-js'
import Link from 'next/link'
import { Brand } from '@/components/brand'
import { createClient } from '@/lib/supabase/client'
import { clearPreviewSession, isDemoMode } from '@/lib/env'

export function PasswordRecovery({ reset = false, invalid = false }: { reset?: boolean; invalid?: boolean }) {
  const [ready, setReady] = useState(!reset)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState(invalid ? 'This email link is invalid or expired. Request a new one below.' : '')
  useEffect(() => {
    if (!reset) return
    let active = true
    createClient().auth.getUser().then(({ data, error }: UserResponse) => {
      if (!active) return
      if (error || !data.user) setError('Open the link in your password reset email before choosing a new password.')
      else setReady(true)
    }).catch(() => { if (active) setError('Unable to verify your reset link. Please request another one.') })
    return () => { active = false }
  }, [reset])

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setError(''); setBusy(true)
    try {
      clearPreviewSession()
      if (isDemoMode()) throw new Error('Account recovery is unavailable in the sample workspace.')
      const client = createClient()
      if (reset) {
        const password = String(data.get('password'))
        if (password !== data.get('confirmation')) throw new Error('The two passwords must match.')
        const { error } = await client.auth.updateUser({ password })
        if (error) throw new Error('Unable to update your password. Use a new password with at least 8 characters, or request a fresh reset link.')
        const { error: signOutError } = await client.auth.signOut()
        if (signOutError) throw new Error('Password updated. Please sign out before signing in with your new password.')
        setNotice('Your password has been updated. Sign in with your new password.')
      } else {
        const { error } = await client.auth.resetPasswordForEmail(String(data.get('email')), {
          redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
        })
        if (error) throw new Error('Unable to send a reset link right now. Please try again shortly.')
        setNotice('If an account exists for this email, you will receive a password reset link. Check your inbox and spam folder.')
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.') }
    finally { setBusy(false) }
  }

  return <main className="flex min-h-screen items-center justify-center bg-slate-950 px-5 py-12">
    <div className="w-full max-w-md space-y-8">
      <Link href="/" aria-label="Back home"><Brand dark /></Link>
      <section className="rounded-[2rem] bg-white p-7 shadow-xl sm:p-8">
        <h1 className="text-3xl font-semibold">{reset ? 'Choose a new password' : 'Forgot your password?'}</h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">{reset ? 'Use a strong password you haven’t used here before.' : 'Enter your account email and we’ll send you a reset link.'}</p>
        {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-800">{error}</p>}
        {notice ? <p role="status" className="mt-5 rounded-xl bg-sky-50 p-4 text-sm text-sky-900">{notice}</p> : <form onSubmit={submit} className="mt-6 space-y-5">
          {reset ? <><label className="block text-sm font-medium">New password<input name="password" type="password" autoComplete="new-password" minLength={8} required className="input mt-2 w-full" /></label><label className="block text-sm font-medium">Confirm new password<input name="confirmation" type="password" autoComplete="new-password" minLength={8} required className="input mt-2 w-full" /></label></> : <label className="block text-sm font-medium">Email<input name="email" type="email" autoComplete="email" required className="input mt-2 w-full" /></label>}
          <button disabled={busy || !ready} className="w-full rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Please wait…' : reset ? 'Update password' : 'Send reset link'}</button>
        </form>}
        <Link href="/auth/login" className="mt-6 block text-sm font-semibold text-sky-700">Back to sign in</Link>
        {reset && error && <Link href="/auth/forgot-password" className="mt-3 block text-sm font-semibold text-sky-700">Request a new reset link</Link>}
      </section>
    </div>
  </main>
}
