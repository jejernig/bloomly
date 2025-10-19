import { test, expect } from '@playwright/test'
import { seedAuthState } from '../../utils/auth'
import { runSerf } from '../../utils/serf'

test.describe('SMOKE: analytics-greenfield-pro-tier-insights', () => {
  test('loads analytics overview cards', async ({ page }) => {
    await runSerf('analytics.greenfield.seed', {
      storyId: 'analytics-greenfield-pro-tier-insights',
      footprint: 'smoke',
    })

    await seedAuthState(page, { tier: 'professional' })
    await page.goto('/analytics')

    await expect(page.getByRole('heading', { name: /analytics/i })).toBeVisible()
    await expect(page.getByText(/total posts/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /export data/i })).toBeVisible()
  })
})
