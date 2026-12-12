import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import DecisionsPage from '@/app/dashboard/decisions/page'
import { apiRequest } from '@/lib/api'
jest.mock('@/lib/api', () => ({ apiRequest: jest.fn() }))
jest.mock('@/lib/env', () => ({ isDemoMode: () => false }))

it('saves a cash account with exact cents through the authenticated API boundary', async () => {
  const state = { accounts: [], events: [], commitments: [], opportunities: [], timezone: 'America/Chicago', minimum_buffer_cents: 0, minimum_rest_hours: 8, maximum_weekly_work_hours: 48 }
  ;(apiRequest as jest.Mock).mockImplementation(async (_path, options) => options ? { ...JSON.parse(options.body), revision: 1 } : { revision: 0, state })
  Object.defineProperty(global.crypto, 'randomUUID', { value: () => '00000000-0000-0000-0000-000000000001', configurable: true })
  render(<DecisionsPage />)
  const user = userEvent.setup()
  await user.click(await screen.findByRole('button', { name: 'Add account' }))
  await user.type(screen.getByLabelText('Name', { exact: true }), 'Checking')
  await user.clear(screen.getByLabelText('Opening balance (USD)'))
  await user.type(screen.getByLabelText('Opening balance (USD)'), '1234.56')
  await user.click(screen.getByRole('button', { name: 'Save record' }))
  await screen.findByRole('button', { name: 'Edit Checking' })
  const calls = (apiRequest as jest.Mock).mock.calls
  const body = JSON.parse(calls.find(call => call[1]?.method === 'PUT')[1].body)
  expect(body.state.accounts[0].opening_cents).toBe(123456)
  expect(body.revision).toBe(0)
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Save record' })).toBeNull())
})
