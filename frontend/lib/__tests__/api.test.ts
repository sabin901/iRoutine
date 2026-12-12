import { apiRequest, apiResponse } from '../api'
jest.mock('@/lib/supabase/client', () => ({ createClient: () => ({ auth: { getSession: async () => ({ data: { session: { access_token: 'test-token' } } }) } }) }))

describe('authenticated API responses', () => {
  beforeEach(() => { global.fetch = jest.fn() })
  it('preserves a raw CSV response and sends authentication', async () => {
    const response = { ok: true, blob: jest.fn(), json: jest.fn() }
    ;(fetch as jest.Mock).mockResolvedValue(response)
    expect(await apiResponse('/api/export')).toBe(response)
    expect(response.json).not.toHaveBeenCalled()
    expect((fetch as jest.Mock).mock.calls[0][1].headers.get('Authorization')).toBe('Bearer test-token')
  })
  it('continues parsing JSON for existing callers', async () => {
    ;(fetch as jest.Mock).mockResolvedValue({ ok: true, json: async () => ({ count: 2 }) })
    expect(await apiRequest('/api/example')).toEqual({ count: 2 })
  })
  it('surfaces backend error details', async () => {
    ;(fetch as jest.Mock).mockResolvedValue({ ok: false, json: async () => ({ detail: 'Export unavailable' }) })
    await expect(apiResponse('/api/export')).rejects.toThrow('Export unavailable')
  })
})
