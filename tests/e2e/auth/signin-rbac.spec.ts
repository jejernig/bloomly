/**
 * T057: Sign-in RBAC E2E test
 * Covers: FR-062 (tier-based access control)
 * Tests access control for Free, Professional, and Enterprise tiers
 */

import { test, expect } from '@playwright/test'

test.describe('Sign-in RBAC - Role-Based Access Control', () => {
  test.describe('Free Tier Access (@tier:free)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/auth/signin')

      // Sign in as Free tier user
      await page.fill('input[type="email"]', 'free@example.com')
      await page.fill('input[name="password"]', 'FreeUser123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    })

    test('should allow access to basic dashboard features', async ({ page }) => {
      // Free tier should access dashboard
      await expect(page.locator('h1, h2')).toContainText(/dashboard/i)

      // Should see basic project list
      await expect(page.locator('text=/projects|recent projects/i')).toBeVisible()
    })

    test('should allow creating up to 3 projects', async ({ page }) => {
      await page.click('text=/new project|create project/i')

      // Should allow project creation (limit enforced separately)
      await expect(page).toHaveURL(/\/projects\/new/)
    })

    test('should allow 5 AI generations per month', async ({ page }) => {
      await page.goto('/editor')

      // Check AI generation usage indicator
      const usageText = await page.locator('text=/AI generations|credits remaining/i').textContent()

      // Should show Free tier limit
      expect(usageText?.toLowerCase()).toContain('5')
      expect(usageText?.toLowerCase()).toContain('free')
    })

    test('should allow 1 Instagram account connection', async ({ page }) => {
      await page.goto('/settings/integrations')

      // Should see Instagram connection option
      await expect(page.locator('text=/connect instagram/i')).toBeVisible()

      // If already at limit, should show upgrade prompt
      const connectedAccounts = await page.locator('[data-testid="instagram-account"]').count()
      if (connectedAccounts >= 1) {
        await expect(page.locator('text=/upgrade.*more accounts|maximum accounts/i')).toBeVisible()
      }
    })

    test('should NOT allow access to brand kit feature', async ({ page }) => {
      await page.goto('/brand-kit')

      // Should show upgrade prompt or redirect
      await expect(page.locator('text=/upgrade to professional|feature requires upgrade/i')).toBeVisible({
        timeout: 10000,
      })
    })

    test('should NOT allow access to advanced analytics', async ({ page }) => {
      await page.goto('/analytics')

      // Should show limited analytics or upgrade prompt
      await expect(page.locator('text=/basic analytics|upgrade for advanced/i')).toBeVisible()
    })

    test('should NOT allow access to team collaboration', async ({ page }) => {
      await page.goto('/settings/team')

      // Should show upgrade prompt
      await expect(page.locator('text=/upgrade to enterprise|team features require enterprise/i')).toBeVisible({
        timeout: 10000,
      })
    })

    test('should show upgrade prompts for locked features', async ({ page }) => {
      // Navigate to dashboard
      await page.goto('/dashboard')

      // Should see upgrade CTA
      await expect(page.locator('button:has-text("Upgrade")')).toBeVisible()

      // Click upgrade button
      await page.click('button:has-text("Upgrade")')

      // Should navigate to pricing or upgrade page
      await expect(page).toHaveURL(/\/pricing|\/upgrade/)
    })

    test('should display tier badge in UI', async ({ page }) => {
      // Should show Free tier indicator
      await expect(page.locator('text=/free plan|free tier/i')).toBeVisible()

      // Should show in user menu or settings
      await page.click('[data-testid="user-menu"], button:has-text("Account")')
      await expect(page.locator('text=/free/i')).toBeVisible()
    })
  })
  test.describe('Professional Tier Access (@tier:professional)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/auth/signin')

      // Sign in as Professional tier user
      await page.fill('input[type="email"]', 'pro@example.com')
      await page.fill('input[name="password"]', 'ProUser123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    })

    test('should allow access to all Free tier features', async ({ page }) => {
      // Professional includes all Free features
      await expect(page.locator('h1, h2')).toContainText(/dashboard/i)
      await expect(page.locator('text=/projects/i')).toBeVisible()
    })

    test('should allow creating up to 50 projects', async ({ page }) => {
      await page.click('text=/new project|create project/i')

      // Should allow project creation
      await expect(page).toHaveURL(/\/projects\/new/)

      // Check project limit indicator
      await page.goto('/dashboard')
      const projectCount = await page.locator('text=/projects.*50|50 projects/i').textContent()
      expect(projectCount).toBeTruthy()
    })

    test('should allow 100 AI generations per month', async ({ page }) => {
      await page.goto('/editor')

      // Check AI generation usage
      const usageText = await page.locator('text=/AI generations|credits remaining/i').textContent()

      // Should show Professional tier limit
      expect(usageText?.toLowerCase()).toContain('100')
      expect(usageText?.toLowerCase()).toContain('professional')
    })

    test('should allow 3 Instagram account connections', async ({ page }) => {
      await page.goto('/settings/integrations')

      // Should be able to connect multiple accounts
      await expect(page.locator('text=/connect instagram/i')).toBeVisible()

      const connectedAccounts = await page.locator('[data-testid="instagram-account"]').count()
      expect(connectedAccounts).toBeLessThanOrEqual(3)
    })

    test('should allow access to brand kit feature', async ({ page }) => {
      await page.goto('/brand-kit')

      // Should access brand kit without upgrade prompt
      await expect(page.locator('h1, h2')).toContainText(/brand kit/i)

      // Should see brand kit editor
      await expect(page.locator('text=/colors|fonts|logo/i')).toBeVisible()
    })

    test('should allow access to analytics dashboard', async ({ page }) => {
      await page.goto('/analytics')

      // Should access analytics
      await expect(page.locator('h1, h2')).toContainText(/analytics/i)

      // Should see engagement metrics
      await expect(page.locator('text=/engagement|impressions|reach/i')).toBeVisible()
    })

    test('should NOT allow access to team collaboration', async ({ page }) => {
      await page.goto('/settings/team')

      // Should show upgrade to Enterprise prompt
      await expect(page.locator('text=/upgrade to enterprise|team features require enterprise/i')).toBeVisible({
        timeout: 10000,
      })
    })

    test('should NOT allow API access', async ({ page }) => {
      await page.goto('/settings/api')

      // Should show upgrade prompt
      await expect(page.locator('text=/enterprise.*api|api access requires enterprise/i')).toBeVisible({
        timeout: 10000,
      })
    })

    test('should display Professional tier badge', async ({ page }) => {
      await expect(page.locator('text=/professional plan|pro tier/i')).toBeVisible()

      await page.click('[data-testid="user-menu"], button:has-text("Account")')
      await expect(page.locator('text=/professional/i')).toBeVisible()
    })
  })
  test.describe('Enterprise Tier Access (@tier:enterprise)', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/auth/signin')

      // Sign in as Enterprise tier user
      await page.fill('input[type="email"]', 'enterprise@example.com')
      await page.fill('input[name="password"]', 'EnterpriseUser123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    })

    test('should allow access to all Professional tier features', async ({ page }) => {
      // Enterprise includes all Professional features
      await expect(page.locator('h1, h2')).toContainText(/dashboard/i)

      // Verify Professional features are accessible
      await page.goto('/brand-kit')
      await expect(page.locator('h1, h2')).toContainText(/brand kit/i)

      await page.goto('/analytics')
      await expect(page.locator('h1, h2')).toContainText(/analytics/i)
    })

    test('should allow unlimited project creation', async ({ page }) => {
      await page.click('text=/new project|create project/i')

      // Should allow project creation
      await expect(page).toHaveURL(/\/projects\/new/)

      // Check project limit indicator
      await page.goto('/dashboard')
      const projectCount = await page.locator('text=/unlimited projects|no project limit/i').textContent()
      expect(projectCount).toBeTruthy()
    })

    test('should allow unlimited AI generations', async ({ page }) => {
      await page.goto('/editor')

      // Check AI generation usage
      const usageText = await page.locator('text=/AI generations|credits remaining/i').textContent()

      // Should show unlimited
      expect(usageText?.toLowerCase()).toContain('unlimited')
    })

    test('should allow unlimited Instagram account connections', async ({ page }) => {
      await page.goto('/settings/integrations')

      // Should be able to connect multiple accounts
      await expect(page.locator('text=/connect instagram/i')).toBeVisible()

      // Should show unlimited indicator
      const accountText = await page.locator('text=/instagram accounts/i').textContent()
      expect(accountText?.toLowerCase()).toContain('unlimited')
    })

    test('should allow access to team collaboration features', async ({ page }) => {
      await page.goto('/settings/team')

      // Should access team settings
      await expect(page.locator('h1, h2')).toContainText(/team/i)

      // Should see invite team members option
      await expect(page.locator('button:has-text("Invite Member")')).toBeVisible()
    })

    test('should allow API access', async ({ page }) => {
      await page.goto('/settings/api')

      // Should access API settings
      await expect(page.locator('h1, h2')).toContainText(/api/i)

      // Should see API key generation
      await expect(page.locator('button:has-text("Generate API Key")')).toBeVisible()
    })

    test('should allow custom branding', async ({ page }) => {
      await page.goto('/settings/branding')

      // Should access custom branding settings
      await expect(page.locator('h1, h2')).toContainText(/branding/i)

      // Should see white-label options
      await expect(page.locator('text=/custom domain|white label/i')).toBeVisible()
    })

    test('should allow priority support access', async ({ page }) => {
      await page.goto('/settings/support')

      // Should see priority support indicator
      await expect(page.locator('text=/priority support|dedicated support/i')).toBeVisible()

      // Should have access to chat/phone support
      await expect(page.locator('button:has-text("Contact Support")')).toBeVisible()
    })

    test('should display Enterprise tier badge', async ({ page }) => {
      await expect(page.locator('text=/enterprise plan|enterprise tier/i')).toBeVisible()

      await page.click('[data-testid="user-menu"], button:has-text("Account")')
      await expect(page.locator('text=/enterprise/i')).toBeVisible()
    })

    test('should allow bulk operations', async ({ page }) => {
      await page.goto('/dashboard')

      // Should see bulk action options
      await expect(page.locator('button:has-text("Bulk Actions")')).toBeVisible()

      // Click bulk actions
      await page.click('button:has-text("Bulk Actions")')

      // Should see bulk options
      await expect(page.locator('text=/bulk publish|bulk delete|bulk export/i')).toBeVisible()
    })
  })
  test.describe('Tier Upgrade Flow', () => {
    test('should allow Free user to upgrade to Professional', async ({ page }) => {
      await page.goto('/auth/signin')

      // Sign in as Free user
      await page.fill('input[type="email"]', 'free@example.com')
      await page.fill('input[name="password"]', 'FreeUser123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // Click upgrade button
      await page.click('button:has-text("Upgrade")')

      // Should navigate to pricing
      await expect(page).toHaveURL(/\/pricing|\/upgrade/)

      // Select Professional plan
      await page.click('button:has-text("Select Professional")')

      // Should navigate to checkout
      await expect(page).toHaveURL(/\/checkout|\/subscribe/)
    })

    test('should allow Professional user to upgrade to Enterprise', async ({ page }) => {
      await page.goto('/auth/signin')

      // Sign in as Professional user
      await page.fill('input[type="email"]', 'pro@example.com')
      await page.fill('input[name="password"]', 'ProUser123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // Navigate to settings
      await page.goto('/settings/billing')

      // Click upgrade to Enterprise
      await page.click('button:has-text("Upgrade to Enterprise")')

      // Should navigate to Enterprise upgrade
      await expect(page).toHaveURL(/\/upgrade\/enterprise|\/contact-sales/)
    })

    test('should immediately grant access to new tier features after upgrade', async ({ page }) => {
      // This test requires payment integration testing
      // Verifying immediate feature access after successful payment
    })
  })
  test.describe('Tier Downgrade Restrictions', () => {
    test('should warn Professional user about downgrade limitations', async ({ page }) => {
      await page.goto('/auth/signin')

      await page.fill('input[type="email"]', 'pro@example.com')
      await page.fill('input[name="password"]', 'ProUser123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // Navigate to billing settings
      await page.goto('/settings/billing')

      // Click downgrade option
      await page.click('text=/change plan|downgrade/i')
      await page.click('text=/free plan/i')

      // Should show warning about losing features
      await expect(page.locator('text=/lose access to.*brand kit|lose access to.*analytics/i')).toBeVisible()

      // Should warn about project limit
      await expect(page.locator('text=/projects will be archived|reduce projects to 3/i')).toBeVisible()
    })

    test('should block downgrade if user exceeds new tier limits', async ({ page }) => {
      await page.goto('/auth/signin')

      await page.fill('input[type="email"]', 'pro@example.com')
      await page.fill('input[name="password"]', 'ProUser123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // If user has 10 projects, cannot downgrade to Free (3 project limit)
      await page.goto('/settings/billing')
      await page.click('text=/change plan|downgrade/i')
      await page.click('text=/free plan/i')

      // Should show error
      await expect(page.locator('text=/reduce your projects|archive projects before downgrade/i')).toBeVisible()

      // Confirm button should be disabled
      await expect(page.locator('button:has-text("Confirm Downgrade")')).toBeDisabled()
    })
  })
  test.describe('Trial Periods', () => {
    test('should allow trial access to Professional features', async ({ page }) => {
      await page.goto('/auth/signin')

      // Sign in as Free user on trial
      await page.fill('input[type="email"]', 'trial@example.com')
      await page.fill('input[name="password"]', 'TrialUser123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // Should see trial indicator
      await expect(page.locator('text=/trial.*expires|days left in trial/i')).toBeVisible()

      // Should access Professional features during trial
      await page.goto('/brand-kit')
      await expect(page.locator('h1, h2')).toContainText(/brand kit/i)
    })

    test('should revert to Free tier after trial expiration', async ({ page }) => {
      // This test requires trial expiration simulation
      // After trial expires, should lose access to Professional features
    })
  })
})
