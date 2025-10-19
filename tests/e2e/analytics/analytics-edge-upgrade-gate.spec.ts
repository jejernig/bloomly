import { test, expect } from '@playwright/test'
import { seedAuthState } from '../../utils/auth'
import { runSerf } from '../../utils/serf'

/**
 * Story ID: analytics-edge-upgrade-gate
 * @serf-runbook analytics.edge.upgrade-gate
 */
test.describe('Analytics – Upgrade Gate', () => {
  test('shows upgrade messaging and routes to settings', async ({ page }) => {
    await runSerf('analytics.edge.seed-upgrade-gate', {
      storyId: 'analytics-edge-upgrade-gate',
    })

    await seedAuthState(page, { tier: 'free', email: 'sophia.reyes@boutique.co' })

    await page.route('**/api/analytics?**', async route => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ requiresUpgrade: true }),
      })
    })

    await page.goto('/analytics')

    await expect(page.getByRole('heading', { name: /unlock analytics/i })).toBeVisible()
    await expect(page.getByText(/analytics is a professional feature/i)).toBeVisible()
    await expect(page.getByRole('button', { name: /upgrade to professional/i })).toBeVisible()

    await test.step('Upgrade CTA navigates to settings', async () => {
      await page.getByRole('button', { name: /upgrade to professional/i }).click()
      await expect(page).toHaveURL(/\/settings/)
    })
  })
})
