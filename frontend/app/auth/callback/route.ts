import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code')
  const reset = request.nextUrl.searchParams.get('next') === '/auth/reset-password'
  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(reset ? '/auth/reset-password' : '/dashboard', request.url))
  }
  return NextResponse.redirect(new URL('/auth/forgot-password?error=invalid_link', request.url))
}
