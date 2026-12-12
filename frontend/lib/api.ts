import { createClient } from '@/lib/supabase/client'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

/**
 * Shared backend fetcher.
 * Adds the Supabase JWT when a user is signed in and returns typed JSON.
 */
export async function apiResponse(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  if (process.env.NODE_ENV === 'production' && !process.env.NEXT_PUBLIC_API_URL) {
    throw new Error('The account service is not configured. Please contact support.')
  }
  const supabase = createClient()
  const {
    data: { session },
  } = await supabase.auth.getSession()

  const headers = new Headers(options.headers)
  if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json')
  if (session?.access_token) headers.set('Authorization', `Bearer ${session.access_token}`)

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  })

  if (!response.ok) {
    const error = await response.json().catch(() => ({ message: 'An error occurred' }))
    const detail = Array.isArray(error.detail) ? error.detail.map((item: { msg: string }) => item.msg).join('; ') : error.detail
    throw new Error(typeof detail === 'string' ? detail : error.message || 'Request failed')
  }

  return response
}

export async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  return (await apiResponse(endpoint, options)).json()
}
