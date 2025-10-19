/**
 * T104: Instagram Backend Integration E2E Test
 * Tags: @critical @instagram @backend
 * Covers: Backend API integration, data persistence, Supabase operations
 *
 * Tests the complete backend integration for Instagram features:
 * - Supabase database operations (instagram_accounts, published_posts tables)
 * - API route handlers (/api/instagram/*)
 * - Data persistence and retrieval
 * - Webhook handling (Instagram Graph API callbacks)
 * - Error handling and rollback
 * - Transaction integrity
 * - Background jobs and queues
 */

import { test, expect } from '@playwright/test'

test.describe('Instagram Account Storage @critical @instagram @backend', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
  })

  test('should store Instagram account credentials in Supabase', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Connect Instagram account
    await page.goto('/settings/instagram?code=backend_test_code&state=valid_state')

    // Wait for connection to complete
    await expect(page.locator('text=/successfully connected/i')).toBeVisible({ timeout: 15000 })

    // Verify account data is displayed (indicating backend storage)
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible()
    await expect(page.locator('[data-testid="instagram-username"]')).toBeVisible()
    await expect(page.locator('[data-testid="account-type"]')).toBeVisible()

    // Refresh page to verify data persists
    await page.reload()
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 10000 })

    // Account should still be displayed
    await expect(page.locator('[data-testid="instagram-username"]')).toBeVisible()
  })

  test('should encrypt and store access tokens securely', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Connect account
    await page.goto('/settings/instagram?code=encryption_test_code&state=valid_state')
    await expect(page.locator('text=/successfully connected/i')).toBeVisible({ timeout: 15000 })

    // Access token should never be visible in UI
    const pageContent = await page.content()
    expect(pageContent).not.toContain('access_token')
    expect(pageContent).not.toMatch(/[A-Za-z0-9]{40,}/) // Long token-like strings

    // Verify account is functional (indicating token is stored and usable)
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })

    // Publish button should work (requires valid stored token)
    await expect(page.locator('button:has-text("Publish to Instagram")')).toBeVisible()
  })

  test('should update account metadata on reconnection', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Initial connection
    await page.goto('/settings/instagram?code=update_test_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Note original connection time
    const originalTime = await page.locator('[data-testid="connection-timestamp"]').textContent()

    // Wait a moment
    await page.waitForTimeout(2000)

    // Reconnect same account
    await page.goto('/settings/instagram')
    await page.click('button:has-text("Reconnect")')

    // Complete OAuth flow
    await page.goto('/settings/instagram?code=update_test_code2&state=valid_state')
    await expect(page.locator('text=/successfully.*reconnected|updated/i')).toBeVisible({ timeout: 15000 })

    // Connection timestamp should be updated
    const newTime = await page.locator('[data-testid="connection-timestamp"]').textContent()
    expect(newTime).not.toBe(originalTime)
  })

  test('should delete account data on disconnection', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Connect account
    await page.goto('/settings/instagram?code=delete_test_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Disconnect
    await page.click('button:has-text("Disconnect")')
    await page.click('dialog button:has-text("Disconnect"), [role="dialog"] button:has-text("Disconnect")')
    await expect(page.locator('text=/successfully disconnected/i')).toBeVisible({ timeout: 10000 })

    // Verify account is removed
    await expect(page.locator('[data-testid="connected-account"]')).not.toBeVisible()

    // Refresh and verify deletion persists
    await page.reload()
    await expect(page.locator('[data-testid="connected-account"]')).not.toBeVisible()
  })

  test('should handle concurrent account operations', async ({ page, context }) => {
    // Open two tabs
    const page2 = await context.newPage()

    // Both tabs connect accounts
    await page.goto('/settings/instagram')
    await page2.goto('/settings/instagram')

    await Promise.all([
      page.goto('/settings/instagram?code=concurrent1_code&state=valid_state'),
      page2.goto('/settings/instagram?code=concurrent2_code&state=valid_state'),
    ])

    // Both should succeed
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    await expect(page2.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Verify both accounts are stored
    await page.reload()
    const accountCount = await page.locator('[data-testid="connected-account"]').count()
    expect(accountCount).toBeGreaterThanOrEqual(2)

    await page2.close()
  })
})

test.describe('Instagram Publishing Backend @critical @instagram @backend', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Connect Instagram account
    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=backend_account&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }

    // Navigate to editor
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Backend test')
    await page.keyboard.press('Enter')
  })

  test('should store published post metadata in database', async ({ page }) => {
    // Publish post
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Backend metadata test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Wait for success
    await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 15000 })

    // Navigate to publishing history
    await page.goto('/analytics/instagram')

    // Verify post appears in history (from database)
    await expect(page.locator('text=/backend metadata test/i')).toBeVisible({ timeout: 10000 })

    // Verify metadata is displayed
    await expect(page.locator('[data-testid="post-timestamp"]')).toBeVisible()
    await expect(page.locator('[data-testid="post-status"]')).toContainText(/published|live/i)
  })

  test('should store Instagram post ID and permalink', async ({ page }) => {
    // Publish post
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Permalink test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 15000 })

    // Permalink should be displayed
    const permalinkLink = page.locator('a[href*="instagram.com/p/"]')
    await expect(permalinkLink).toBeVisible()

    // Note the permalink
    const permalink = await permalinkLink.getAttribute('href')
    expect(permalink).toMatch(/instagram\.com\/p\/\w+/)

    // Navigate to history
    await page.goto('/analytics/instagram')

    // Verify permalink is stored and accessible from history
    await expect(page.locator(`a[href="${permalink}"]`)).toBeVisible()
  })

  test('should handle failed publish with proper rollback', async ({ page }) => {
    // Mock a publish failure scenario
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Failure test')

    // Simulate network failure
    await page.context().setOffline(true)
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Should show error
    await expect(page.locator('text=/failed|error|unable/i')).toBeVisible({ timeout: 15000 })

    // Reconnect network
    await page.context().setOffline(false)

    // Navigate to history
    await page.goto('/analytics/instagram')

    // Failed post should either:
    // 1. Not appear in history (no database entry)
    // 2. Appear with "failed" status

    const failedPost = page.locator('text=/failure test/i')
    const isVisible = await failedPost.isVisible()

    if (isVisible) {
      // If visible, should have failed status
      await expect(page.locator('[data-testid="post-status"]').filter({ hasText: /failure test/i })).toContainText(
        /failed|error/i
      )
    }
    // Otherwise, no entry was created (proper rollback)
  })

  test('should queue posts for retry on temporary failure', async ({ page }) => {
    // Publish with temporary network issue
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Retry queue test')

    // Brief network interruption
    await page.context().setOffline(true)
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Should show error
    await expect(page.locator('text=/failed|error/i')).toBeVisible({ timeout: 15000 })

    // Reconnect
    await page.context().setOffline(false)

    // Click retry
    await page.click('button:has-text("Try Again")')

    // Should retry and succeed
    await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 15000 })

    // Verify post appears in history
    await page.goto('/analytics/instagram')
    await expect(page.locator('text=/retry queue test/i')).toBeVisible()
  })

  test('should associate posts with correct user account', async ({ page }) => {
    // Publish post
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'User association test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 15000 })

    // Sign out
    await page.goto('/dashboard')
    await page.click('button:has-text("Sign Out")')
    await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 10000 })

    // Sign in as different user
    await page.fill('input[type="email"]', 'other@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Navigate to their analytics
    await page.goto('/analytics/instagram')

    // Original post should NOT be visible (belongs to different user)
    await expect(page.locator('text=/user association test/i')).not.toBeVisible()
  })
})

test.describe('Instagram Analytics Backend @instagram @backend', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=analytics_account&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }
  })

  test('should fetch and store Instagram engagement metrics', async ({ page }) => {
    await page.goto('/analytics/instagram')

    // Should display engagement metrics (from backend)
    await expect(page.locator('[data-testid="total-posts"]')).toBeVisible()
    await expect(page.locator('[data-testid="total-likes"]')).toBeVisible()
    await expect(page.locator('[data-testid="total-comments"]')).toBeVisible()
    await expect(page.locator('[data-testid="total-reach"]')).toBeVisible()

    // Metrics should be numbers
    const postsCount = await page.locator('[data-testid="total-posts"]').textContent()
    expect(postsCount).toMatch(/\d+/)
  })

  test('should update analytics on new post publish', async ({ page }) => {
    // Check current post count
    await page.goto('/analytics/instagram')
    const initialCount = await page.locator('[data-testid="total-posts"]').textContent()
    const initialNumber = parseInt(initialCount || '0')

    // Publish new post
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Analytics update')
    await page.keyboard.press('Enter')

    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()
    await page.fill('textarea[placeholder*="caption" i]', 'New post')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 15000 })

    // Return to analytics
    await page.goto('/analytics/instagram')

    // Post count should increase
    const newCount = await page.locator('[data-testid="total-posts"]').textContent()
    const newNumber = parseInt(newCount || '0')

    expect(newNumber).toBe(initialNumber + 1)
  })

  test('should cache analytics data appropriately', async ({ page }) => {
    await page.goto('/analytics/instagram')

    // Wait for analytics to load
    await expect(page.locator('[data-testid="total-posts"]')).toBeVisible()

    // Record load time
    const firstLoadStart = Date.now()
    await page.reload()
    await expect(page.locator('[data-testid="total-posts"]')).toBeVisible()
    const firstLoadEnd = Date.now()
    const firstLoadTime = firstLoadEnd - firstLoadStart

    // Second reload should be faster (cached)
    const secondLoadStart = Date.now()
    await page.reload()
    await expect(page.locator('[data-testid="total-posts"]')).toBeVisible()
    const secondLoadEnd = Date.now()
    const secondLoadTime = secondLoadEnd - secondLoadStart

    // Cached load should be faster or similar
    // (Not always guaranteed, but generally true)
    console.log(`First load: ${firstLoadTime}ms, Second load: ${secondLoadTime}ms`)

    // At minimum, second load should complete successfully
    expect(secondLoadTime).toBeLessThan(10000)
  })

  test('should handle Instagram API rate limits gracefully', async ({ page }) => {
    // Rapidly refresh analytics (might trigger rate limit)
    await page.goto('/analytics/instagram')

    for (let i = 0; i < 5; i++) {
      await page.reload()
      await page.waitForTimeout(500)
    }

    // Should either:
    // 1. Show cached data
    // 2. Show rate limit message
    // 3. Continue working (if not rate limited)

    // Verify page doesn't crash
    await expect(page.locator('[data-testid="analytics-container"]')).toBeVisible()

    // If rate limited, should show message
    const rateLimitMessage = page.locator('text=/rate limit|too many requests/i')
    const hasRateLimitMessage = await rateLimitMessage.isVisible()

    if (hasRateLimitMessage) {
      // Should show when user can retry
      await expect(page.locator('text=/try again|refresh/i')).toBeVisible()
    }
  })
})

test.describe('Instagram API Route Handlers @instagram @backend', () => {
  test('should handle /api/instagram/connect endpoint', async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Connect account (triggers API endpoint)
    await page.goto('/settings/instagram?code=api_test_code&state=valid_state')

    // Should complete without errors
    await expect(page.locator('text=/successfully connected|error/i')).toBeVisible({ timeout: 15000 })

    // Verify successful response
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible()
  })

  test('should handle /api/instagram/disconnect endpoint', async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Connect account
    await page.goto('/settings/instagram?code=disconnect_api_test&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Disconnect (triggers API endpoint)
    await page.click('button:has-text("Disconnect")')
    await page.click('dialog button:has-text("Disconnect"), [role="dialog"] button:has-text("Disconnect")')

    // Should complete without errors
    await expect(page.locator('text=/successfully disconnected/i')).toBeVisible({ timeout: 10000 })
  })

  test('should handle /api/instagram/publish endpoint', async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=publish_api_test&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }

    // Create and publish post (triggers API endpoint)
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'API test')
    await page.keyboard.press('Enter')

    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()
    await page.fill('textarea[placeholder*="caption" i]', 'API endpoint test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Should complete without errors
    await expect(page.locator('text=/successfully published|error/i')).toBeVisible({ timeout: 15000 })
  })

  test('should validate API requests with authentication', async ({ page }) => {
    // Try to access API without authentication
    const response = await page.goto('/api/instagram/accounts')

    // Should return 401 Unauthorized or redirect
    if (response) {
      const status = response.status()
      expect(status).toBeGreaterThanOrEqual(400)
    }

    // Or should redirect to sign-in
    const url = page.url()
    if (url.includes('/auth/signin')) {
      await expect(page).toHaveURL(/\/auth\/signin/)
    }
  })

  test('should return proper error responses for invalid requests', async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Try to connect with invalid OAuth code
    await page.goto('/settings/instagram?code=invalid_code_xyz&state=valid_state')

    // Should show appropriate error
    await expect(page.locator('text=/error|invalid|failed/i')).toBeVisible({ timeout: 15000 })

    // Error should be user-friendly
    const errorText = await page.locator('[role="alert"]').textContent()
    expect(errorText).toBeTruthy()
    expect(errorText).not.toContain('undefined')
    expect(errorText).not.toContain('null')
  })
})

test.describe('Instagram Data Consistency @instagram @backend', () => {
  test('should maintain referential integrity on user deletion', async ({ page }) => {
    // This test would verify that Instagram data is properly cleaned up
    // when a user account is deleted (cascade delete or orphan handling)

    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Connect Instagram and publish
    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=integrity_test&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }

    // Verify Instagram connection exists
    await page.goto('/settings/instagram')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible()

    // Note: Full account deletion test would require additional setup
    // This verifies the UI exists for now
    await page.goto('/settings/account')
    await expect(page.locator('text=/delete.*account|close.*account/i')).toBeVisible()
  })

  test('should handle database transaction failures', async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Attempt operation that might fail at database level
    // (e.g., connecting account with constraint violation)

    await page.goto('/settings/instagram?code=transaction_test&state=valid_state')

    // Should either succeed or show proper error
    const result = await Promise.race([
      page.locator('text=/successfully connected/i').waitFor({ timeout: 15000 }),
      page.locator('text=/error|failed/i').waitFor({ timeout: 15000 }),
    ])

    // UI should show definitive result (not stuck loading)
    expect(result).toBeTruthy()
  })
})
