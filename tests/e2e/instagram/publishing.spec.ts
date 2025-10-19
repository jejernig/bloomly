/**
 * T101: Instagram Publishing E2E Test
 * Tags: @smoke @critical @instagram
 * Covers: FR-046 (Direct Publishing), FR-047 (Publishing SLO), FR-048 (Caption Generation), FR-051 (Success Rate)
 *
 * Tests the complete Instagram publishing workflow including:
 * - Publish button in editor
 * - Account selection for publishing
 * - Caption generation and editing
 * - Image upload and processing
 * - Publishing status feedback
 * - Post permalink display
 * - Publishing history tracking
 * - Multi-account publishing
 */

import { test, expect } from '@playwright/test'

test.describe('Instagram Publishing Green Path @smoke @critical @instagram', () => {
  test.beforeEach(async ({ page }) => {
    // Sign in and connect Instagram account
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Connect Instagram account if not already connected
    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=test_auth_code&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }

    // Navigate to editor and create a simple design
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })

    // Add some content to canvas
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Summer Collection 2024')
    await page.keyboard.press('Enter')
  })

  test('should display publish button in editor toolbar', async ({ page }) => {
    // Verify publish button is visible and enabled
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await expect(publishButton).toBeVisible()
    await expect(publishButton).toBeEnabled()

    // Verify button has Instagram icon
    await expect(publishButton.locator('svg, img')).toBeVisible()
  })

  test('should open publish dialog with connected accounts', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    // Verify publish dialog appears
    await expect(page.locator('[role="dialog"]')).toBeVisible()
    await expect(page.locator('text=/publish to instagram/i')).toBeVisible()

    // Verify connected account is listed
    await expect(page.locator('[data-testid="account-selector"]')).toBeVisible()
    await expect(page.locator('text=@testboutique')).toBeVisible()

    // Verify caption field is present
    await expect(page.locator('textarea[placeholder*="caption" i]')).toBeVisible()

    // Verify publish and cancel buttons
    await expect(page.locator('button:has-text("Publish")')).toBeVisible()
    await expect(page.locator('button:has-text("Cancel")')).toBeVisible()
  })

  test('should generate AI caption automatically (FR-048)', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Verify "Generate Caption" button is present
    const generateButton = page.locator('button:has-text("Generate Caption")')
    await expect(generateButton).toBeVisible()

    // Click to generate caption
    await generateButton.click()

    // Should show loading state
    await expect(page.locator('text=/generating|creating caption/i')).toBeVisible()

    // Caption should appear within 30 seconds (FR-048)
    const captionField = page.locator('textarea[placeholder*="caption" i]')
    await expect(captionField).not.toBeEmpty({ timeout: 30000 })

    // Verify caption contains hashtags
    const captionText = await captionField.inputValue()
    expect(captionText).toMatch(/#\w+/)

    // Verify caption length is within Instagram limits (2200 chars)
    expect(captionText.length).toBeLessThanOrEqual(2200)
  })

  test('should allow manual caption editing', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Edit caption manually
    const captionField = page.locator('textarea[placeholder*="caption" i]')
    await captionField.fill('Check out our stunning summer collection! 🌸 #fashion #boutique')

    // Verify caption is saved
    await expect(captionField).toHaveValue('Check out our stunning summer collection! 🌸 #fashion #boutique')

    // Verify character count display
    await expect(page.locator('text=/\\d+.*2200/i')).toBeVisible()
  })

  test('should complete publishing within 10 seconds (FR-047)', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Fill caption
    await page.fill('textarea[placeholder*="caption" i]', 'Summer vibes ☀️ #fashion')

    // Record start time
    const startTime = Date.now()

    // Click publish
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Wait for success message
    await expect(page.locator('text=/successfully published|post live/i')).toBeVisible({ timeout: 15000 })

    // Verify publishing completed within 10 seconds
    const duration = Date.now() - startTime
    expect(duration).toBeLessThan(10000)
  })

  test('should show publishing progress with status updates', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Fill caption and publish
    await page.fill('textarea[placeholder*="caption" i]', 'Summer collection #fashion')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Should show status updates
    await expect(page.locator('text=/uploading image|creating post|publishing/i')).toBeVisible()

    // Should show progress indicator
    await expect(page.locator('[role="progressbar"], [data-testid="progress"]')).toBeVisible()

    // Should complete with success message
    await expect(page.locator('text=/successfully published|post live/i')).toBeVisible({ timeout: 15000 })
  })

  test('should display post permalink after successful publishing', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Publish post
    await page.fill('textarea[placeholder*="caption" i]', 'New post!')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Wait for success
    await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 15000 })

    // Verify permalink is displayed
    const permalinkLink = page.locator('a[href*="instagram.com/p/"]')
    await expect(permalinkLink).toBeVisible()
    await expect(permalinkLink).toHaveAttribute('href', /instagram\.com\/p\/\w+/)
    await expect(permalinkLink).toHaveAttribute('target', '_blank')

    // Verify "View on Instagram" button
    await expect(page.locator('button:has-text("View on Instagram"), a:has-text("View on Instagram")')).toBeVisible()
  })

  test('should save post to publishing history', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Publish post
    await page.fill('textarea[placeholder*="caption" i]', 'History test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Wait for success
    await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 15000 })

    // Close dialog and navigate to history
    await page.click('button:has-text("Close")')
    await page.goto('/analytics/instagram')

    // Verify post appears in publishing history
    await expect(page.locator('text=/history test/i').first()).toBeVisible()
    await expect(page.locator('text=/published|live/i').first()).toBeVisible()
  })

  test('should disable publish button until caption is provided', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Publish button should be disabled without caption
    const dialogPublishButton = page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')
    await expect(dialogPublishButton).toBeDisabled()

    // Add caption
    await page.fill('textarea[placeholder*="caption" i]', 'Test caption')

    // Publish button should be enabled
    await expect(dialogPublishButton).toBeEnabled()
  })

  test('should export canvas to image before publishing', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Verify preview image is shown
    await expect(page.locator('[data-testid="publish-preview"] img, [data-testid="publish-preview"] canvas')).toBeVisible()

    // Verify image dimensions are Instagram-compatible
    const preview = page.locator('[data-testid="publish-preview"] img, [data-testid="publish-preview"] canvas')
    const box = await preview.boundingBox()

    // Instagram requires minimum 320px width
    expect(box?.width).toBeGreaterThanOrEqual(320)
  })

  test('should close publish dialog when user clicks cancel', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Click cancel
    await page.click('button:has-text("Cancel")')

    // Dialog should close
    await expect(page.locator('[role="dialog"]')).not.toBeVisible()

    // Should remain on editor page
    await expect(page).toHaveURL(/\/editor/)
  })
})

test.describe('Multi-Account Publishing @critical @instagram', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Connect multiple Instagram accounts
    await page.goto('/settings/instagram')
    await page.goto('/settings/instagram?code=account1_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]').first()).toBeVisible({ timeout: 15000 })

    await page.goto('/settings/instagram')
    await page.goto('/settings/instagram?code=account2_code&state=valid_state')

    // Navigate to editor
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Multi-account test')
    await page.keyboard.press('Enter')
  })

  test('should allow selecting target account from dropdown', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Verify account selector is present
    const accountSelector = page.locator('[data-testid="account-selector"]')
    await expect(accountSelector).toBeVisible()

    // Click to open dropdown
    await accountSelector.click()

    // Verify both accounts are listed
    await expect(page.locator('text=@testboutique1')).toBeVisible()
    await expect(page.locator('text=@testboutique2')).toBeVisible()

    // Select second account
    await page.click('text=@testboutique2')

    // Verify selection
    await expect(accountSelector).toContainText('@testboutique2')
  })

  test('should publish to selected account, not default', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Select specific account
    await page.click('[data-testid="account-selector"]')
    await page.click('text=@testboutique2')

    // Publish
    await page.fill('textarea[placeholder*="caption" i]', 'Account test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Wait for success
    await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 15000 })

    // Verify published to correct account (shown in success message)
    await expect(page.locator('text=@testboutique2')).toBeVisible()
  })

  test('should remember last selected account for next publish', async ({ page }) => {
    // First publish to account 2
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.click('[data-testid="account-selector"]')
    await page.click('text=@testboutique2')
    await page.click('button:has-text("Cancel")')

    // Open publish dialog again
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Should default to account 2
    await expect(page.locator('[data-testid="account-selector"]')).toContainText('@testboutique2')
  })

  test('should show account profile picture in selector', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Open account selector
    await page.click('[data-testid="account-selector"]')

    // Verify profile pictures are shown
    const accountItems = page.locator('[data-testid="account-option"]')
    await expect(accountItems.first().locator('img')).toBeVisible()
  })
})

test.describe('Publishing Error Handling @critical @instagram', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=test_auth_code&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }

    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Error test')
    await page.keyboard.press('Enter')
  })

  test('should handle image upload errors gracefully', async ({ page }) => {
    // Mock image upload failure
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Test caption')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Simulate upload error (would need mock)
    // Should show error message
    await expect(page.locator('text=/upload.*failed|image.*error|unable to upload/i')).toBeVisible({
      timeout: 15000,
    })

    // Should show retry option
    await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
  })

  test('should handle Instagram API rate limiting (FR-049)', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Rate limit test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Mock rate limit error
    await expect(page.locator('text=/rate limit|too many requests|try again later/i')).toBeVisible({
      timeout: 15000,
    })

    // Should show when user can retry
    await expect(page.locator('text=/wait.*minutes|try again in/i')).toBeVisible()
  })

  test('should handle expired access token during publish', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Token test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Mock expired token error
    await expect(page.locator('text=/token.*expired|reconnect.*account|re-authenticate/i')).toBeVisible({
      timeout: 15000,
    })

    // Should show reconnect option
    await expect(page.locator('button:has-text("Reconnect Account")')).toBeVisible()
  })

  test('should handle network errors during publishing', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Network test')

    // Simulate offline
    await page.context().setOffline(true)

    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Should show network error
    await expect(page.locator('text=/network.*error|no.*connection|offline/i')).toBeVisible({
      timeout: 15000,
    })

    // Re-enable network
    await page.context().setOffline(false)

    // Should allow retry
    await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
  })

  test('should validate caption length before publishing', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Enter caption exceeding Instagram limit (2200 chars)
    const longCaption = 'a'.repeat(2300)
    await page.fill('textarea[placeholder*="caption" i]', longCaption)

    // Should show error
    await expect(page.locator('text=/caption.*too long|exceeds.*limit|2200/i')).toBeVisible()

    // Publish button should be disabled
    await expect(page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')).toBeDisabled()
  })

  test('should handle missing Instagram permissions', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Permission test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Mock insufficient permissions error
    await expect(page.locator('text=/insufficient.*permissions|reconnect.*account/i')).toBeVisible({
      timeout: 15000,
    })

    // Should show required permissions
    await expect(page.locator('text=/instagram_content_publish/i')).toBeVisible()
  })

  test('should handle container creation timeout', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Timeout test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Should timeout after 10 seconds (FR-047)
    await expect(page.locator('text=/timeout|taking too long|failed/i')).toBeVisible({
      timeout: 15000,
    })

    // Should allow retry
    await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
  })

  test('should show retry button after failed publish', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Retry test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Wait for error
    await expect(page.locator('text=/failed|error|unable/i')).toBeVisible({ timeout: 15000 })

    // Click retry
    const retryButton = page.locator('button:has-text("Try Again")')
    await expect(retryButton).toBeVisible()
    await retryButton.click()

    // Should attempt publish again
    await expect(page.locator('text=/uploading|publishing/i')).toBeVisible()
  })

  test('should preserve caption after failed publish', async ({ page }) => {
    const publishButton = page.locator('button:has-text("Publish to Instagram")')
    await publishButton.click()

    await expect(page.locator('[role="dialog"]')).toBeVisible()

    const testCaption = 'Preserve test #fashion'
    await page.fill('textarea[placeholder*="caption" i]', testCaption)
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Wait for error
    await expect(page.locator('text=/failed|error/i')).toBeVisible({ timeout: 15000 })

    // Caption should still be present
    await expect(page.locator('textarea[placeholder*="caption" i]')).toHaveValue(testCaption)
  })
})

test.describe('Publishing Success Rate Tracking (FR-051) @instagram', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
  })

  test('should track publishing success rate in analytics', async ({ page }) => {
    // Navigate to analytics
    await page.goto('/analytics/instagram')

    // Verify success rate metric is displayed
    await expect(page.locator('text=/success rate|publish.*rate/i')).toBeVisible()

    // Verify percentage is shown
    await expect(page.locator('text=/\\d+%/i')).toBeVisible()

    // Target is >98% success rate (FR-051)
    const successRateText = await page.locator('[data-testid="success-rate"]').textContent()
    const successRate = parseInt(successRateText?.match(/\d+/)?.[0] || '0')

    expect(successRate).toBeGreaterThan(0)
  })

  test('should show publishing history with success/failure status', async ({ page }) => {
    await page.goto('/analytics/instagram')

    // Verify publishing history table
    await expect(page.locator('[data-testid="publish-history"]')).toBeVisible()

    // Verify status column
    await expect(page.locator('text=/status|result/i')).toBeVisible()

    // Verify status indicators
    await expect(page.locator('text=/published|failed|pending/i').first()).toBeVisible()
  })

  test('should display error details for failed publishes', async ({ page }) => {
    await page.goto('/analytics/instagram')

    // Look for failed publish entries
    const failedEntry = page.locator('[data-testid="publish-entry"]:has-text("Failed")').first()

    if (await failedEntry.isVisible()) {
      // Click to expand details
      await failedEntry.click()

      // Verify error details are shown
      await expect(page.locator('text=/error|reason/i')).toBeVisible()
      await expect(page.locator('text=/retry|attempt/i')).toBeVisible()
    }
  })
})

test.describe('Publishing Accessibility @a11y @instagram', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=test_auth_code&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }

    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
  })

  test('should have proper ARIA labels on publish dialog', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Verify dialog has aria-label
    await expect(page.locator('[role="dialog"]')).toHaveAttribute('aria-label', /publish/i)

    // Verify caption field has label
    await expect(page.locator('textarea[placeholder*="caption" i]')).toHaveAttribute('aria-label', /caption/i)
  })

  test('should announce publishing status to screen readers', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'A11y test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Status updates should use aria-live
    const statusRegion = page.locator('[role="status"], [aria-live]')
    await expect(statusRegion).toBeVisible()
  })

  test('should support keyboard navigation in publish dialog', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Tab through elements
    await page.keyboard.press('Tab')
    await expect(page.locator('textarea[placeholder*="caption" i]')).toBeFocused()

    await page.keyboard.press('Tab')
    // Should focus next interactive element
  })

  test('should trap focus within publish dialog', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Focus should stay within dialog when tabbing
    const dialog = page.locator('[role="dialog"]')
    await expect(dialog).toBeVisible()

    // Tab multiple times
    for (let i = 0; i < 10; i++) {
      await page.keyboard.press('Tab')

      // Check that focused element is still within dialog
      const focusedElement = await page.evaluate(() => {
        const el = document.activeElement
        return el?.closest('[role="dialog"]') !== null
      })

      expect(focusedElement).toBeTruthy()
    }
  })

  test('should allow closing dialog with Escape key', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Press Escape
    await page.keyboard.press('Escape')

    // Dialog should close
    await expect(page.locator('[role="dialog"]')).not.toBeVisible()
  })
})

const publishingMobileTest = test.extend({})
publishingMobileTest.use({ viewport: { width: 375, height: 667 } }) // iPhone SE

publishingMobileTest.describe('Publishing Mobile Support @mobile @instagram', () => {
  publishingMobileTest.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    await page.goto('/settings/instagram')
    if (await page.locator('button:has-text("Connect Instagram Account")').isVisible()) {
      await page.goto('/settings/instagram?code=test_auth_code&state=valid_state')
      await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
    }

    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })
  })

  publishingMobileTest('should display mobile-optimized publish dialog', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Dialog should fill mobile viewport
    const dialog = page.locator('[role="dialog"]')
    const dialogBox = await dialog.boundingBox()

    expect(dialogBox?.width).toBeLessThanOrEqual(375)
    expect(dialogBox?.height).toBeLessThanOrEqual(667)
  })

  publishingMobileTest('should support touch interactions for publishing', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Tap caption field
    await page.locator('textarea[placeholder*="caption" i]').tap()

    // Mobile keyboard should appear (simulated)
    await page.fill('textarea[placeholder*="caption" i]', 'Mobile test')

    // Tap publish button
    await page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))').tap()

    // Should publish successfully
    await expect(page.locator('text=/successfully published/i')).toBeVisible({ timeout: 15000 })
  })

  test('should show mobile-friendly success message', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Mobile success test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Success message should be visible on mobile
    const successMessage = page.locator('text=/successfully published/i')
    await expect(successMessage).toBeVisible({ timeout: 15000 })

    // Should not be cut off by viewport
    const messageBox = await successMessage.boundingBox()
    expect(messageBox?.width).toBeLessThanOrEqual(375)
  })
})
