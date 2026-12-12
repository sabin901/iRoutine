import { PasswordRecovery } from '@/components/password-recovery'
export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams
  return <PasswordRecovery invalid={params.error === 'invalid_link'} />
}
