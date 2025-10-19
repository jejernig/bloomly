import { test, expect } from '@playwright/test'
import { seedAuthState } from '../../utils/auth'
import { runSerf } from '../../utils/serf'

/**
 * Story ID: analytics-greenfield-pro-tier-insights
 * @serf-runbook analytics.greenfield.pro-tier
 */
test.describe('Analytics – Pro Tier Campaign Insights', () => {
  test.beforeEach(async ({ page }) => {
    await runSerf('analytics.greenfield.seed', {
      storyId: 'analytics-greenfield-pro-tier-insights',
    })
    await seedAuthState(page, { tier: 'professional', email: 'priya.desai@bloomly.io' })
    await page.goto('/analytics')
    await expect(page.getByRole('heading', { name: /analytics/i })).toBeVisible()
  })

  test('adjusts date range, switches view, and exports CSV', async ({ page }) => {
    await test.step('Switch to Last 7 days range', async () => {
      await page.getByRole('button', { name: /last 7 days/i }).click()
      await expect(page.getByText(/total posts/i).first()).toBeVisible()
    })

    await test.step('Toggle to Engagement view', async () => {
      await page.getByRole('button', { name: /engagement/i }).click()
      await expect(page.getByText(/engagement rate/i)).toBeVisible()
    })

    await test.step('Export CSV with confirmation', async () => {
      const downloadPromise = page.waitForEvent('download')
      await page.getByRole('button', { name: /export data/i }).click()
      const download = await downloadPromise
      expect(download.suggestedFilename()).toMatch(/bloomly-analytics/)
      await expect(page.getByText(/analytics data exported successfully/i)).toBeVisible()
    })
  })
})
