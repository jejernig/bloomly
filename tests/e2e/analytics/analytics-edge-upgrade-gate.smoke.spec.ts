import { test, expect } from '@playwright/test'
import { seedAuthState } from '../../utils/auth'
import { runSerf } from '../../utils/serf'

test.describe('SMOKE: analytics-edge-upgrade-gate', () => {
  test('displays upgrade gate banner', async ({ page }) => {
    await runSerf('analytics.edge.seed-upgrade-gate', {
      storyId: 'analytics-edge-upgrade-gate',
      footprint: 'smoke',
    })

    await seedAuthState(page, { tier: 'free' })

    await page.route('**/api/analytics?**', async route => {
      await route.fulfill({
        status: 403,
        contentType: 'application/json',
        body: JSON.stringify({ requiresUpgrade: true }),
      })
    })

    await page.goto('/analytics')

    await expect(page.getByRole('heading', { name: /unlock analytics/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /upgrade to professional/i })).toBeVisible()
  })
})
