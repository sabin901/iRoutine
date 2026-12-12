import { render, screen, waitFor } from '@testing-library/react'
import { DemoWorkspaceProvider, useWorkspaceStorage } from '@/components/dashboard/demo-workspace-provider'
function ReadPlan() { const storage = useWorkspaceStorage(); return <p>{storage.getItem('routine_daily_plans') || 'Empty'}</p> }
it('keeps account-local plans separate from other users and sample data', async () => {
  localStorage.clear()
  localStorage.setItem('iroutine:alice:routine_daily_plans', 'Alice private plan')
  localStorage.setItem('iroutine:bob:routine_daily_plans', 'Bob private plan')
  localStorage.setItem('routine_daily_plans', 'Sample plan')
  const { rerender } = render(<DemoWorkspaceProvider userId="alice"><ReadPlan /></DemoWorkspaceProvider>)
  await screen.findByText('Alice private plan')
  rerender(<DemoWorkspaceProvider userId="bob"><ReadPlan /></DemoWorkspaceProvider>)
  await screen.findByText('Bob private plan')
  await waitFor(() => expect(screen.queryByText('Alice private plan')).toBeNull())
  expect(screen.queryByText('Sample plan')).toBeNull()
})
