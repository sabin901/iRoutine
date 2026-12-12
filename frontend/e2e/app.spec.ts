import { expect, test } from '@playwright/test'

test('public funnel links to the mock workspace', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Try sample dashboard' })).toBeVisible()
  await page.getByRole('link', { name: 'Try sample dashboard' }).click()
  await expect(page).toHaveURL('/dashboard?preview=true')
  await expect(page.getByText('Built onboarding flow and demo-data seeding')).toBeVisible()
})

test('public insights are accessible without login', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Insights' }).click()
  await expect(page).toHaveURL('/dashboard/insights?preview=true')
  await page.getByText('Explore trends & detailed charts', { exact: true }).click()
  await expect(page.getByText('Pattern Review')).toBeVisible()
  await expect(page.getByText('Recommended next moves')).toBeVisible()
})

test('dashboard auto-populates the sample workspace', async ({ page }) => {
  await page.goto('/dashboard?preview=true')
  await page.evaluate(() => localStorage.clear())
  await page.reload()

  await expect(page.getByText('Built onboarding flow and demo-data seeding')).toBeVisible()
  await expect(page.getByText('Reviewed product feedback themes and retention notes')).toBeVisible()
  await expect(page.getByText('First activation')).toHaveCount(0)

  await page.goto('/dashboard/finances')
  await expect(page.getByText('Monthly income')).toBeVisible()
  await expect(page.getByText('Emergency fund')).toBeVisible()
  await expect(page.getByText('No transactions yet')).toHaveCount(0)

  await page.goto('/dashboard/planner')
  await expect(page.getByText('Ship activation checklist')).toBeVisible()
  await expect(page.getByText('Morning plan')).toBeVisible()
  await expect(page.getByText('No tasks for today')).toHaveCount(0)

  await page.goto('/dashboard/insights')
  await page.getByText('Explore trends & detailed charts', { exact: true }).click()
  await expect(page.getByText('Pattern Review')).toBeVisible()
  await expect(page.getByText('Recommended next moves')).toBeVisible()
  await expect(page.getByText('Setup checklist')).toHaveCount(0)
})

test('dashboard forms accept core input', async ({ page }) => {
  await page.goto('/dashboard?preview=true')
  await page.getByPlaceholder('What did you work on?').fill('E2E focus block')
  await page.getByRole('button', { name: 'Log Activity' }).click()
  await expect(page.getByText('Logged!')).toBeVisible()
})

test('settings exposes growth tools and beta feedback', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/dashboard/settings?preview=true')
  await page.getByText('Beta testing tools', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Beta Launch Command Center' })).toBeVisible()
  await page.getByText('Reports, calendar & data tools', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Weekly Digest' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Calendar Import' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Founder Analytics' })).toBeVisible()

  await page.getByLabel('What should we fix or double down on?').fill('The onboarding flow is much clearer now.')
  await page.getByRole('button', { name: 'Send feedback' }).click()
  await expect(page.getByText('Feedback saved')).toBeVisible()
  await expect(page.getByLabel('Timezone', { exact: true })).toBeVisible()
  expect(errors).toEqual([])
})

test('mobile navigation stays visible and links back home', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/dashboard?preview=true')
  const nav = page.getByRole('navigation', { name: 'Workspace' })
  for (const label of ['Today', 'Finances', 'Planner', 'Insights', 'Settings']) {
    await expect(nav.getByRole('link', { name: label, exact: true })).toBeInViewport()
  }
  await nav.getByRole('link', { name: 'Planner' }).click()
  await expect(page.getByRole('heading', { name: 'Your plan' })).toBeVisible()
  await expect(nav.getByRole('link', { name: 'Planner' })).toHaveAttribute('aria-current', 'page')
  await page.getByRole('link', { name: 'iRoutine home' }).click()
  await expect(page).toHaveURL('/')
  await page.setViewportSize({ width: 320, height: 700 })
  await expect(page.getByRole('link', { name: 'Try sample dashboard' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
})

test('secondary tools remain accessible', async ({ page }) => {
  await page.goto('/dashboard?preview=true')
  await expect(page.getByRole('heading', { name: 'Log Interruption', exact: true })).not.toBeVisible()
  await page.getByText('Log an interruption', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Log Interruption', exact: true })).toBeVisible()
  await page.getByText('Daily summary, streaks & achievements', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Achievements', exact: true })).toBeVisible()
  await page.getByText('Reflect on your day', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Daily Reflection', exact: true })).toBeVisible()
  await page.goto('/dashboard/insights')
  await page.getByText('Explore trends & detailed charts', { exact: true }).click()
  await expect(page.getByRole('heading', { name: 'What Changed This Week?' })).toBeVisible()
})

test('auth pages keep password controls and home navigation', async ({ page }) => {
  for (const route of ['/auth/login', '/auth/signup']) {
    await page.goto(route)
    const password = page.getByLabel('Password', { exact: true })
    await password.fill('sample-password')
    await page.getByRole('button', { name: 'Show password' }).click()
    await expect(password).toHaveAttribute('type', 'text')
    await page.getByRole('button', { name: 'Hide password' }).click()
    await expect(password).toHaveAttribute('type', 'password')
    await page.getByRole('link', { name: 'Back home' }).last().click()
    await expect(page).toHaveURL('/')
  }
})
