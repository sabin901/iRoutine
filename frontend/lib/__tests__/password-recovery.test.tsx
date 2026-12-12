import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PasswordRecovery } from '@/components/password-recovery'
const auth = {
  getUser: jest.fn(), resetPasswordForEmail: jest.fn(), updateUser: jest.fn(), signOut: jest.fn(),
}
jest.mock('@/lib/supabase/client', () => ({ createClient: () => ({ auth }) }))
jest.mock('@/lib/env', () => ({ clearPreviewSession: jest.fn(), isDemoMode: () => false }))
beforeEach(() => { jest.clearAllMocks() })

it('requests recovery with a neutral confirmation and the callback destination', async () => {
  auth.resetPasswordForEmail.mockResolvedValue({ error: null })
  render(<PasswordRecovery />)
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Email'), 'person@example.test')
  await user.click(screen.getByRole('button', { name: 'Send reset link' }))
  expect((await screen.findByRole('status')).textContent).toContain('If an account exists')
  expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('person@example.test', {
    redirectTo: `${window.location.origin}/auth/callback?next=/auth/reset-password`,
  })
})

it('blocks password updates without a verified user', async () => {
  auth.getUser.mockResolvedValue({ data: { user: null }, error: null })
  render(<PasswordRecovery reset />)
  expect((await screen.findByRole('alert')).textContent).toContain('Open the link')
  expect((screen.getByRole('button', { name: 'Update password' }) as HTMLButtonElement).disabled).toBe(true)
  expect(auth.updateUser).not.toHaveBeenCalled()
})

it('rejects mismatched passwords before calling the auth service', async () => {
  auth.getUser.mockResolvedValue({ data: { user: { id: 'test' } }, error: null })
  render(<PasswordRecovery reset />)
  const user = userEvent.setup()
  await waitFor(() => expect((screen.getByRole('button', { name: 'Update password' }) as HTMLButtonElement).disabled).toBe(false))
  await user.type(screen.getByLabelText('New password', { exact: true }), 'new-password-123')
  await user.type(screen.getByLabelText('Confirm new password'), 'different-password')
  await user.click(screen.getByRole('button', { name: 'Update password' }))
  expect((await screen.findByRole('alert')).textContent).toContain('must match')
  expect(auth.updateUser).not.toHaveBeenCalled()
})
