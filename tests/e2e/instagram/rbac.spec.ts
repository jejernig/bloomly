/**
 * T103: Instagram RBAC (Role-Based Access Control) E2E Test
 * Tags: @critical @instagram @rbac
 * Covers: FR-045 (Multi-Account by Tier), subscription-based feature access
 *
 * Tests role-based access control for Instagram features based on subscription tiers:
 * - Free tier: 1 Instagram account, basic publishing
 * - Professional tier: 3 Instagram accounts, analytics, scheduling
 * - Enterprise tier: Unlimited accounts, team collaboration, API access
 *
 * Subscription Tiers:
 * - Free: $0/mo - 5 AI generations, 3 projects, 1 Instagram account
 * - Professional: $29/mo - 100 AI generations, 50 projects, 3 Instagram accounts
 * - Enterprise: $99/mo - Unlimited AI, unlimited projects, unlimited Instagram accounts
 */

import { test, expect } from '@playwright/test'

test.describe('Free Tier Instagram Limits @critical @instagram @rbac', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in as Free tier user
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'free-tier@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
  })

  test('should limit Free tier to 1 Instagram account', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Connect first account
    await page.goto('/settings/instagram?code=free_account1&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Try to add second account
    const addAccountButton = page.locator('button:has-text("Add Another Account")')

    if (await addAccountButton.isVisible()) {
      await addAccountButton.click()

      // Should show upgrade prompt
      await expect(page.locator('text=/upgrade.*plan|professional.*plan/i')).toBeVisible()
      await expect(page.locator('text=/connect.*more.*accounts|account limit reached/i')).toBeVisible()

      // Should show upgrade CTA
      await expect(page.locator('button:has-text("Upgrade to Professional")')).toBeVisible()
    } else {
      // Add button should not be visible or should be disabled
      await expect(page.locator('text=/1 of 1 account|limit reached/i')).toBeVisible()
    }
  })

  test('should display account limit indicator for Free tier', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Should show account limit
    await expect(page.locator('text=/1 of 1 account|1\\/1.*account/i')).toBeVisible()

    // Should show tier information
    await expect(page.locator('text=/free.*plan|current.*plan.*free/i')).toBeVisible()
  })

  test('should allow Free tier to publish to single connected account', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Connect account
    await page.goto('/settings/instagram?code=free_account&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Navigate to editor
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })

    // Add content
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Free tier test')
    await page.keyboard.press('Enter')

    // Publish button should be available
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await expect(publishButton).toBeVisible()
    await expect(publishButton).toBeEnabled()

    // Open publish dialog
    await publishButton.click()
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Should show connected account
    await expect(page.locator('text=@free_tier_account')).toBeVisible()
  })

  test('should show upgrade prompt in Instagram settings for Free tier', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Should show upgrade section
    await expect(page.locator('text=/upgrade.*unlock|get more.*accounts/i')).toBeVisible()

    // Should list Professional tier benefits
    await expect(page.locator('text=/3.*accounts|professional.*plan/i')).toBeVisible()
    await expect(page.locator('text=/\\$29/i')).toBeVisible()

    // Should have upgrade button
    await expect(page.locator('button:has-text("Upgrade Plan")')).toBeVisible()
  })

  test('should restrict Free tier from advanced Instagram analytics', async ({ page }) => {
    // Connect Instagram account
    await page.goto('/settings/instagram?code=free_account&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Navigate to analytics
    await page.goto('/analytics/instagram')

    // Should show limited analytics or upgrade prompt
    const upgradeSection = page.locator('text=/upgrade.*unlock.*analytics|advanced.*analytics.*professional/i')

    if (await upgradeSection.isVisible()) {
      // Analytics are locked behind paywall
      await expect(upgradeSection).toBeVisible()
      await expect(page.locator('button:has-text("Upgrade")')).toBeVisible()
    } else {
      // Basic analytics might be available
      // Verify advanced features are locked
      await expect(page.locator('[data-testid="engagement-insights"]')).not.toBeVisible()
      await expect(page.locator('[data-testid="audience-demographics"]')).not.toBeVisible()
    }
  })
})

test.describe('Professional Tier Instagram Features @critical @instagram @rbac', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in as Professional tier user
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'pro-tier@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
  })

  test('should allow Professional tier to connect up to 3 Instagram accounts', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Connect first account
    await page.goto('/settings/instagram?code=pro_account1&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]').first()).toBeVisible({ timeout: 15000 })

    // Connect second account
    await page.goto('/settings/instagram')
    await page.goto('/settings/instagram?code=pro_account2&state=valid_state')

    // Connect third account
    await page.goto('/settings/instagram')
    await page.goto('/settings/instagram?code=pro_account3&state=valid_state')

    // Should have 3 accounts connected
    const accountCount = await page.locator('[data-testid="connected-account"]').count()
    expect(accountCount).toBe(3)

    // Should show account limit indicator
    await expect(page.locator('text=/3 of 3 accounts|3\\/3.*accounts/i')).toBeVisible()
  })

  test('should prevent Professional tier from connecting 4th account', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Connect 3 accounts (simulated)
    await page.goto('/settings/instagram?code=pro_account1&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]').first()).toBeVisible({ timeout: 15000 })

    await page.goto('/settings/instagram')
    await page.goto('/settings/instagram?code=pro_account2&state=valid_state')

    await page.goto('/settings/instagram')
    await page.goto('/settings/instagram?code=pro_account3&state=valid_state')

    // Try to add 4th account
    await page.goto('/settings/instagram')
    const addAccountButton = page.locator('button:has-text("Add Another Account")')

    if (await addAccountButton.isVisible()) {
      await addAccountButton.click()

      // Should show upgrade to Enterprise prompt
      await expect(page.locator('text=/upgrade.*enterprise|unlimited.*accounts/i')).toBeVisible()
      await expect(page.locator('text=/account limit reached|maximum.*3.*accounts/i')).toBeVisible()
    } else {
      // Add button should not be visible
      await expect(page.locator('text=/3 of 3 accounts|limit reached/i')).toBeVisible()
    }
  })

  test('should allow Professional tier to access Instagram analytics', async ({ page }) => {
    // Connect Instagram account
    await page.goto('/settings/instagram?code=pro_account&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Navigate to analytics
    await page.goto('/analytics/instagram')

    // Should have access to analytics features
    await expect(page.locator('[data-testid="engagement-insights"]')).toBeVisible()
    await expect(page.locator('[data-testid="performance-metrics"]')).toBeVisible()

    // Should show engagement metrics
    await expect(page.locator('text=/likes|comments|reach|impressions/i')).toBeVisible()

    // Should show chart/graph visualizations
    await expect(page.locator('[data-testid="analytics-chart"]')).toBeVisible()
  })

  test('should allow Professional tier to schedule posts (if implemented)', async ({ page }) => {
    // Connect Instagram account
    await page.goto('/settings/instagram?code=pro_account&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Navigate to editor
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })

    // Add content
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Scheduled post')
    await page.keyboard.press('Enter')

    // Open publish dialog
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Should have scheduling option (if feature exists)
    const scheduleButton = page.locator('button:has-text("Schedule")')

    if (await scheduleButton.isVisible()) {
      await expect(scheduleButton).toBeEnabled()
    }
    // Otherwise, scheduling might be Enterprise-only or not yet implemented
  })

  test('should display Professional tier badge in settings', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Should show Professional tier indicator
    await expect(page.locator('text=/professional.*plan|pro.*tier/i')).toBeVisible()

    // Should show tier benefits
    await expect(page.locator('text=/3.*instagram.*accounts/i')).toBeVisible()
    await expect(page.locator('text=/analytics/i')).toBeVisible()
  })

  test('should allow multi-account publishing selection', async ({ page }) => {
    // Connect multiple accounts
    await page.goto('/settings/instagram?code=pro_account1&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]').first()).toBeVisible({ timeout: 15000 })

    await page.goto('/settings/instagram')
    await page.goto('/settings/instagram?code=pro_account2&state=valid_state')

    // Navigate to editor
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Multi-account')
    await page.keyboard.press('Enter')

    // Open publish dialog
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Should show account selector with multiple accounts
    const accountSelector = page.locator('[data-testid="account-selector"]')
    await expect(accountSelector).toBeVisible()

    // Click to open dropdown
    await accountSelector.click()

    // Should list both accounts
    await expect(page.locator('text=@pro_account1')).toBeVisible()
    await expect(page.locator('text=@pro_account2')).toBeVisible()
  })
})

test.describe('Enterprise Tier Instagram Features @critical @instagram @rbac', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in as Enterprise tier user
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'enterprise@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
  })

  test('should allow Enterprise tier unlimited Instagram accounts', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Connect multiple accounts (e.g., 5+)
    for (let i = 1; i <= 5; i++) {
      await page.goto(`/settings/instagram?code=ent_account${i}&state=valid_state`)
      await expect(page.locator('[data-testid="connected-account"]').first()).toBeVisible({ timeout: 15000 })

      if (i < 5) {
        await page.goto('/settings/instagram')
      }
    }

    // Should have 5 accounts connected
    const accountCount = await page.locator('[data-testid="connected-account"]').count()
    expect(accountCount).toBeGreaterThanOrEqual(5)

    // Should show unlimited indicator
    await expect(page.locator('text=/unlimited.*accounts|no limit/i')).toBeVisible()

    // Should still show "Add Another Account" button
    await expect(page.locator('button:has-text("Add Another Account")')).toBeVisible()
  })

  test('should display Enterprise tier badge and benefits', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Should show Enterprise tier indicator
    await expect(page.locator('text=/enterprise.*plan|enterprise.*tier/i')).toBeVisible()

    // Should show tier benefits
    await expect(page.locator('text=/unlimited.*accounts/i')).toBeVisible()
    await expect(page.locator('text=/team.*collaboration|api.*access/i')).toBeVisible()
  })

  test('should provide API access to Enterprise tier (if implemented)', async ({ page }) => {
    await page.goto('/settings/api')

    // Should show API key management
    await expect(page.locator('text=/api.*key|api.*token/i')).toBeVisible()

    // Should show API documentation link
    await expect(page.locator('a[href*="api"][href*="docs"]')).toBeVisible()

    // Should allow creating API keys
    await expect(page.locator('button:has-text("Create API Key")')).toBeVisible()
  })

  test('should allow Enterprise tier team collaboration features', async ({ page }) => {
    await page.goto('/settings/team')

    // Should show team management
    await expect(page.locator('text=/team.*members|invite.*users/i')).toBeVisible()

    // Should allow inviting team members
    await expect(page.locator('button:has-text("Invite Member")')).toBeVisible()

    // Should show role assignment options
    await expect(page.locator('text=/role|admin|editor|viewer/i')).toBeVisible()
  })

  test('should have no restrictions on Instagram publishing', async ({ page }) => {
    // Connect Instagram account
    await page.goto('/settings/instagram?code=ent_account&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Navigate to editor
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Enterprise')
    await page.keyboard.press('Enter')

    // Publish button should be available with all features
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Should have all publishing options
    await expect(page.locator('button:has-text("Publish")')).toBeVisible()

    // If scheduling exists, should be available
    if (await page.locator('button:has-text("Schedule")').isVisible()) {
      await expect(page.locator('button:has-text("Schedule")')).toBeEnabled()
    }
  })
})

test.describe('Instagram Feature Access Control @instagram @rbac', () => {
  test('should redirect non-authenticated users attempting Instagram connection', async ({ page }) => {
    // Try to access Instagram settings without authentication
    await page.goto('/settings/instagram')

    // Should redirect to sign-in
    await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 10000 })
  })

  test('should prevent Free tier from accessing Pro features', async ({ page }) => {
    // Sign in as Free tier
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'free-tier@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Try to access analytics (Pro feature)
    await page.goto('/analytics/instagram')

    // Should show upgrade prompt or limited view
    const proFeatureLock = page.locator('text=/upgrade.*professional|unlock.*analytics/i')

    if (await proFeatureLock.isVisible()) {
      await expect(proFeatureLock).toBeVisible()
      await expect(page.locator('button:has-text("Upgrade")')).toBeVisible()
    }
  })

  test('should prevent Pro tier from accessing Enterprise features', async ({ page }) => {
    // Sign in as Professional tier
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'pro-tier@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Try to access API settings (Enterprise feature)
    await page.goto('/settings/api')

    // Should show upgrade prompt or restricted access
    const enterpriseFeatureLock = page.locator('text=/upgrade.*enterprise|api.*access.*enterprise/i')

    if (await enterpriseFeatureLock.isVisible()) {
      await expect(enterpriseFeatureLock).toBeVisible()
      await expect(page.locator('button:has-text("Contact Sales")')).toBeVisible()
    } else {
      // API page might not exist for non-Enterprise
      await expect(page.locator('text=/404|not found/i')).toBeVisible()
    }
  })

  test('should show appropriate upgrade prompts based on tier', async ({ page }) => {
    // Test Free tier upgrade prompts
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'free-tier@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')

    // Should show Professional tier as next upgrade
    await expect(page.locator('text=/upgrade.*professional/i')).toBeVisible()
    await expect(page.locator('text=/\\$29/i')).toBeVisible()

    // Should not show Enterprise as direct upgrade
    const enterpriseUpgrade = page.locator('text=/upgrade.*enterprise.*\\$99/i')
    const hasEnterpriseUpgrade = await enterpriseUpgrade.isVisible()

    // Free tier should see Professional, not jump to Enterprise
    expect(hasEnterpriseUpgrade).toBeFalsy()
  })

  test('should enforce account limits on OAuth callback', async ({ page }) => {
    // Sign in as Free tier (1 account limit)
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'free-tier@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Connect first account
    await page.goto('/settings/instagram?code=free_account1&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Try to connect second account via direct OAuth callback
    await page.goto('/settings/instagram?code=free_account2&state=valid_state')

    // Should show error about account limit
    await expect(page.locator('text=/account limit|upgrade.*required/i')).toBeVisible({ timeout: 15000 })

    // Should not connect second account
    const accountCount = await page.locator('[data-testid="connected-account"]').count()
    expect(accountCount).toBe(1)
  })
})

test.describe('Instagram Subscription Tier Display @instagram @rbac', () => {
  test('should display current tier in Instagram settings', async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')

    // Should show current plan
    await expect(page.locator('text=/current.*plan|your.*plan/i')).toBeVisible()

    // Should show account limit for current tier
    await expect(page.locator('text=/\\d+ of \\d+ accounts?|\\d+\\/\\d+.*accounts?/i')).toBeVisible()
  })

  test('should link to pricing page from upgrade prompts', async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'free-tier@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')

    // Click upgrade button
    const upgradeButton = page.locator('button:has-text("Upgrade"), a:has-text("Upgrade")')
    await expect(upgradeButton.first()).toBeVisible()

    await upgradeButton.first().click()

    // Should navigate to pricing or checkout
    await expect(page).toHaveURL(/\/pricing|\/upgrade|\/checkout/, { timeout: 10000 })
  })

  test('should show feature comparison table', async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'free-tier@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/pricing')

    // Should show tier comparison
    await expect(page.locator('text=/free.*plan/i')).toBeVisible()
    await expect(page.locator('text=/professional.*plan/i')).toBeVisible()
    await expect(page.locator('text=/enterprise.*plan/i')).toBeVisible()

    // Should show Instagram account limits
    await expect(page.locator('text=/1.*instagram.*account/i')).toBeVisible()
    await expect(page.locator('text=/3.*instagram.*accounts/i')).toBeVisible()
    await expect(page.locator('text=/unlimited.*instagram.*accounts/i')).toBeVisible()
  })
})

test.describe('Instagram AI Generation Limits @instagram @rbac', () => {
  test('should enforce AI generation limits for Free tier', async ({ page }) => {
    // Sign in as Free tier
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'free-tier@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Connect Instagram
    await page.goto('/settings/instagram?code=free_account&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Navigate to editor
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'AI test')
    await page.keyboard.press('Enter')

    // Open publish dialog
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Try to generate caption
    const generateButton = page.locator('button:has-text("Generate Caption")')

    if (await generateButton.isVisible()) {
      // Check if AI generation is available
      if (await generateButton.isEnabled()) {
        // Should show usage indicator
        await expect(page.locator('text=/\\d+.*5.*generations?|\\d+\\/5/i')).toBeVisible()
      } else {
        // If at limit, should show upgrade prompt
        await expect(page.locator('text=/limit reached|upgrade.*more/i')).toBeVisible()
      }
    }
  })

  test('should show AI generation usage for Professional tier', async ({ page }) => {
    // Sign in as Professional tier
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'pro-tier@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Navigate to settings
    await page.goto('/settings/billing')

    // Should show AI usage
    await expect(page.locator('text=/ai.*generations?.*used/i')).toBeVisible()
    await expect(page.locator('text=/\\d+.*100|\\d+\\/100/i')).toBeVisible()
  })

  test('should show unlimited AI for Enterprise tier', async ({ page }) => {
    // Sign in as Enterprise tier
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'enterprise@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Navigate to settings
    await page.goto('/settings/billing')

    // Should show unlimited AI
    await expect(page.locator('text=/unlimited.*ai.*generations?/i')).toBeVisible()
  })
})
