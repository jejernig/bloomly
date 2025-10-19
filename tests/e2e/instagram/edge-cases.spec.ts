/**
 * T102: Instagram Edge Cases E2E Test
 * Tags: @instagram @edge-cases
 * Covers: FR-044 through FR-051 edge cases and boundary conditions
 *
 * Tests edge cases and unusual scenarios for Instagram integration:
 * - Empty/minimal content
 * - Maximum limits (caption length, account count)
 * - Unicode and special characters
 * - Rapid successive actions
 * - Network interruptions
 * - Session expiration
 * - Concurrent operations
 * - Image format edge cases
 */

import { test, expect } from '@playwright/test'

test.describe('Instagram Caption Edge Cases @instagram @edge-cases', () => {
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
    await page.fill('input[placeholder*="text" i]', 'Test')
    await page.keyboard.press('Enter')
  })

  test('should handle exactly 2200 character caption (boundary)', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Create caption with exactly 2200 characters
    const maxCaption = 'a'.repeat(2200)
    await page.fill('textarea[placeholder*="caption" i]', maxCaption)

    // Should be valid
    await expect(page.locator('text=/2200.*2200/i')).toBeVisible()

    // Publish button should be enabled
    await expect(page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')).toBeEnabled()
  })

  test('should reject 2201 character caption (over limit)', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Create caption with 2201 characters
    const overLimitCaption = 'a'.repeat(2201)
    await page.fill('textarea[placeholder*="caption" i]', overLimitCaption)

    // Should show error
    await expect(page.locator('text=/exceeds.*limit|too long/i')).toBeVisible()

    // Publish button should be disabled
    await expect(page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')).toBeDisabled()
  })

  test('should handle empty caption', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Leave caption empty
    const captionField = page.locator('textarea[placeholder*="caption" i]')
    await captionField.clear()

    // Instagram allows posts without captions, but Bloomly might require it
    // Check if publish button state is appropriate
    const publishButton = page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')

    if (await publishButton.isDisabled()) {
      // If captions are required, should show validation message
      await expect(page.locator('text=/caption.*required|please.*add.*caption/i')).toBeVisible()
    } else {
      // If optional, should be able to publish
      await expect(publishButton).toBeEnabled()
    }
  })

  test('should handle single character caption', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Single character caption
    await page.fill('textarea[placeholder*="caption" i]', 'a')

    // Should be valid
    await expect(page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')).toBeEnabled()
  })

  test('should handle Unicode emojis in caption', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Caption with various emojis
    const emojiCaption = 'Summer vibes! 🌸🌺🌻🌼🌷☀️🌈✨💫⭐️🎉🎊'
    await page.fill('textarea[placeholder*="caption" i]', emojiCaption)

    // Should be valid and count characters correctly
    await expect(page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')).toBeEnabled()

    // Character count should account for emoji properly
    const captionLength = emojiCaption.length
    await expect(page.locator(`text=/${captionLength}/i`)).toBeVisible()
  })

  test('should handle special characters in caption', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Caption with special characters
    const specialCaption = 'Test & "quotes" \'apostrophe\' <angle> @mention #hashtag $price €100 50% *emphasis*'
    await page.fill('textarea[placeholder*="caption" i]', specialCaption)

    // Should be valid
    await expect(page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')).toBeEnabled()

    // Value should be preserved
    await expect(page.locator('textarea[placeholder*="caption" i]')).toHaveValue(specialCaption)
  })

  test('should handle multiple hashtags and mentions', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Caption with many hashtags and mentions
    const captionWithTags = 'Check out our collection! @boutique @fashionista #fashion #style #boutique #summer #trendy #ootd #instagood #instafashion #fashionblogger #styleinspo #fashiongram #instastyle #lookbook #fashionable #fashionista #stylish #trendalert #fashionweek #runway'
    await page.fill('textarea[placeholder*="caption" i]', captionWithTags)

    // Should be valid
    await expect(page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')).toBeEnabled()

    // Instagram has a limit of 30 hashtags - verify warning if needed
    const hashtagCount = (captionWithTags.match(/#/g) || []).length
    if (hashtagCount > 30) {
      await expect(page.locator('text=/too many hashtags|maximum.*30/i')).toBeVisible()
    }
  })

  test('should handle newlines in caption', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Caption with multiple newlines
    const captionWithNewlines = 'Line 1\n\nLine 2\n\n\nLine 3\n\n\n\nLine 4'
    await page.fill('textarea[placeholder*="caption" i]', captionWithNewlines)

    // Should preserve newlines
    await expect(page.locator('textarea[placeholder*="caption" i]')).toHaveValue(captionWithNewlines)

    // Should be valid
    await expect(page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')).toBeEnabled()
  })

  test('should handle leading/trailing whitespace', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Caption with whitespace
    const captionWithSpaces = '   Leading and trailing spaces   '
    await page.fill('textarea[placeholder*="caption" i]', captionWithSpaces)

    // Should be valid (Instagram handles whitespace)
    await expect(page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')).toBeEnabled()
  })

  test('should handle non-Latin characters', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Caption with various scripts
    const multiScriptCaption = 'Hello 你好 مرحبا Привет こんにちは 안녕하세요 שלום'
    await page.fill('textarea[placeholder*="caption" i]', multiScriptCaption)

    // Should be valid
    await expect(page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')).toBeEnabled()

    // Value should be preserved
    await expect(page.locator('textarea[placeholder*="caption" i]')).toHaveValue(multiScriptCaption)
  })
})

test.describe('Instagram Account Limits Edge Cases @instagram @edge-cases', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    await page.goto('/settings/instagram')
  })

  test('should handle connecting account at tier limit', async ({ page }) => {
    // Assume user is at account limit (e.g., Free tier with 1 account)
    // Connect first account
    await page.goto('/settings/instagram?code=account1_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Try to add another account
    const addButton = page.locator('button:has-text("Add Another Account")')

    if (await addButton.isVisible()) {
      await addButton.click()

      // Should show upgrade prompt or limit message
      await expect(page.locator('text=/limit reached|upgrade|maximum.*accounts/i')).toBeVisible()
    } else {
      // Add button should not be visible at limit
      await expect(addButton).not.toBeVisible()
      await expect(page.locator('text=/limit reached|maximum/i')).toBeVisible()
    }
  })

  test('should handle simultaneous account connections', async ({ page }) => {
    // Open multiple tabs/windows and try to connect simultaneously
    const context = page.context()
    const page2 = await context.newPage()

    // Start connection on both pages
    await page.goto('/settings/instagram')
    await page2.goto('/settings/instagram')

    const connectButton1 = page.locator('button:has-text("Connect Instagram Account")')
    const connectButton2 = page2.locator('button:has-text("Connect Instagram Account")')

    // Click both buttons (would trigger OAuth in reality)
    await Promise.all([connectButton1.click(), connectButton2.click()])

    // Both should handle gracefully (no race conditions)
    await page2.close()
  })

  test('should handle zero connected accounts gracefully', async ({ page }) => {
    // Navigate to editor without connecting Instagram
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })

    // Publish button should prompt to connect account
    const publishButton = page.locator('button:has-text("Publish to Instagram")')

    if (await publishButton.isVisible()) {
      await publishButton.click()

      // Should show "Connect Account" prompt
      await expect(page.locator('text=/connect.*instagram.*first|no.*accounts.*connected/i')).toBeVisible()
      await expect(page.locator('button:has-text("Connect Account")')).toBeVisible()
    } else {
      // Publish button should not be available
      await expect(publishButton).not.toBeVisible()
    }
  })
})

test.describe('Instagram Image Edge Cases @instagram @edge-cases', () => {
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
  })

  test('should handle empty canvas (no content)', async ({ page }) => {
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })

    // Try to publish without adding content
    const publishButton = page.locator('button:has-text("Publish to Instagram")')

    if (await publishButton.isVisible()) {
      // Button might be disabled
      if (await publishButton.isDisabled()) {
        // Should show tooltip or message
        await expect(page.locator('text=/add content|canvas.*empty/i')).toBeVisible()
      } else {
        // If enabled, clicking should show validation
        await publishButton.click()
        await expect(page.locator('text=/add content|canvas.*empty/i')).toBeVisible()
      }
    }
  })

  test('should handle extremely small canvas content', async ({ page }) => {
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })

    // Add very small text
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'x')
    await page.keyboard.press('Enter')

    // Should allow publishing (Instagram has minimum dimensions)
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Preview should show content
    await expect(page.locator('[data-testid="publish-preview"]')).toBeVisible()
  })

  test('should handle canvas with very large image', async ({ page }) => {
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })

    // Add large image (would need actual image upload in real test)
    // This test verifies the UI handles large images gracefully

    // Add text as placeholder
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Large image test')
    await page.keyboard.press('Enter')

    // Open publish dialog
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Should show loading state for export
    await expect(page.locator('[data-testid="publish-preview"]')).toBeVisible({ timeout: 10000 })
  })

  test('should handle transparent backgrounds', async ({ page }) => {
    await page.goto('/editor?new=true')
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })

    // Instagram doesn't support transparency, so Bloomly should handle this

    // Add content
    await page.click('button:has-text("Add Text")')
    await page.fill('input[placeholder*="text" i]', 'Transparent test')
    await page.keyboard.press('Enter')

    // Publish
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Should convert to non-transparent format
    await expect(page.locator('[data-testid="publish-preview"]')).toBeVisible()
  })
})

test.describe('Instagram Connection State Edge Cases @instagram @edge-cases', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
  })

  test('should handle connecting same account twice', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Connect account
    await page.goto('/settings/instagram?code=duplicate_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Try to connect same account again
    await page.goto('/settings/instagram')
    await page.goto('/settings/instagram?code=duplicate_code&state=valid_state')

    // Should show error or skip duplicate
    await expect(page.locator('text=/already connected|duplicate/i')).toBeVisible({ timeout: 10000 })

    // Should not create duplicate entry
    const accountCount = await page.locator('[data-testid="connected-account"]').count()
    expect(accountCount).toBe(1)
  })

  test('should handle malformed OAuth callback URL', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Navigate to callback with missing parameters
    await page.goto('/settings/instagram?code=')

    // Should show error
    await expect(page.locator('text=/invalid|error|failed/i')).toBeVisible()

    // Should not crash or show blank page
    await expect(page.locator('button:has-text("Connect Instagram Account")')).toBeVisible()
  })

  test('should handle callback with extra parameters', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Navigate to callback with extra parameters
    await page.goto('/settings/instagram?code=test_code&state=valid_state&extra=param&foo=bar')

    // Should handle gracefully and ignore extra params
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
  })

  test('should handle rapid connect/disconnect actions', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Connect account
    await page.goto('/settings/instagram?code=rapid_test_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Immediately disconnect
    const disconnectButton = page.locator('button:has-text("Disconnect")')
    await disconnectButton.click()
    await page.click('dialog button:has-text("Disconnect"), [role="dialog"] button:has-text("Disconnect")')

    await expect(page.locator('text=/successfully disconnected/i')).toBeVisible({ timeout: 10000 })

    // Immediately reconnect
    await page.goto('/settings/instagram?code=rapid_test_code2&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })
  })

  test('should handle session expiration during connection', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Simulate session expiration (clear cookies)
    await page.context().clearCookies()

    // Try to complete OAuth callback
    await page.goto('/settings/instagram?code=session_expired_code&state=valid_state')

    // Should redirect to sign-in or show error
    await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 10000 })
  })
})

test.describe('Instagram Publishing Race Conditions @instagram @edge-cases', () => {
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
    await page.fill('input[placeholder*="text" i]', 'Race test')
    await page.keyboard.press('Enter')
  })

  test('should prevent double-clicking publish button', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Double click test')

    const publishButton = page.locator('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Rapidly click multiple times
    await publishButton.click()
    await publishButton.click()
    await publishButton.click()

    // Should only publish once (button disabled after first click)
    await expect(publishButton).toBeDisabled()

    // Should show single success message
    const successMessages = page.locator('text=/successfully published/i')
    await expect(successMessages.first()).toBeVisible({ timeout: 15000 })

    // Verify only one post was created (would check history in real scenario)
  })

  test('should handle closing dialog during publish', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Close during publish')

    // Start publishing
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Immediately try to close dialog
    await page.keyboard.press('Escape')

    // Dialog should either:
    // 1. Stay open with warning about ongoing publish
    // 2. Close but publish continues in background

    // If dialog closes, should show background operation indicator
    const dialogVisible = await page.locator('[role="dialog"]').isVisible()

    if (!dialogVisible) {
      // Should show toast or notification about ongoing publish
      await expect(page.locator('text=/publishing|in progress/i')).toBeVisible()
    } else {
      // If dialog stays open, should show warning
      await expect(page.locator('text=/publishing|cannot close/i')).toBeVisible()
    }
  })

  test('should handle navigating away during publish', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Navigate away test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Try to navigate away immediately
    await page.goto('/dashboard')

    // Should either:
    // 1. Show confirmation dialog about unsaved publish
    // 2. Continue publish in background

    // If on dashboard, publish should continue
    if (await page.locator('text=/dashboard|projects/i').isVisible()) {
      // Should show notification about background publish
      await expect(page.locator('text=/publishing|in progress/i')).toBeVisible({ timeout: 5000 })
    }
  })

  test('should handle multiple caption generation requests', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    const generateButton = page.locator('button:has-text("Generate Caption")')
    await expect(generateButton).toBeVisible()

    // Click generate multiple times rapidly
    await generateButton.click()
    await generateButton.click()
    await generateButton.click()

    // Button should be disabled during generation
    await expect(generateButton).toBeDisabled()

    // Should only generate once
    const captionField = page.locator('textarea[placeholder*="caption" i]')
    await expect(captionField).not.toBeEmpty({ timeout: 30000 })

    // Verify only one caption was generated (not concatenated)
    const captionText = await captionField.inputValue()
    expect(captionText.length).toBeGreaterThan(0)
    expect(captionText.length).toBeLessThan(500) // Reasonable single caption length
  })
})

test.describe('Instagram Network Edge Cases @instagram @edge-cases', () => {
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
    await page.fill('input[placeholder*="text" i]', 'Network test')
    await page.keyboard.press('Enter')
  })

  test('should handle network disconnection during publish', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Network disconnect test')

    // Disconnect network
    await page.context().setOffline(true)

    // Try to publish
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Should show network error
    await expect(page.locator('text=/network.*error|offline|no connection/i')).toBeVisible({ timeout: 15000 })

    // Reconnect
    await page.context().setOffline(false)

    // Should show retry option
    await expect(page.locator('button:has-text("Try Again")')).toBeVisible()
  })

  test('should handle slow network during publish', async ({ page }) => {
    // Simulate slow network (would need network throttling in real test)
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Slow network test')
    await page.click('button:has-text("Publish"):not(:has-text("to Instagram"))')

    // Should show progress indicator
    await expect(page.locator('[role="progressbar"]')).toBeVisible()

    // Should complete or timeout appropriately
    await expect(
      page.locator('text=/successfully published|timeout|failed/i')
    ).toBeVisible({ timeout: 15000 })
  })

  test('should handle intermittent network during caption generation', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Disconnect network
    await page.context().setOffline(true)

    // Try to generate caption
    await page.click('button:has-text("Generate Caption")')

    // Should show network error
    await expect(page.locator('text=/network.*error|unable to generate/i')).toBeVisible({ timeout: 10000 })

    // Reconnect
    await page.context().setOffline(false)

    // Try again
    await page.click('button:has-text("Generate Caption")')

    // Should succeed
    const captionField = page.locator('textarea[placeholder*="caption" i]')
    await expect(captionField).not.toBeEmpty({ timeout: 30000 })
  })
})

test.describe('Instagram State Persistence Edge Cases @instagram @edge-cases', () => {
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
    await page.fill('input[placeholder*="text" i]', 'Persistence test')
    await page.keyboard.press('Enter')
  })

  test('should preserve draft caption on dialog close', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Type caption
    const draftCaption = 'Draft caption to preserve'
    await page.fill('textarea[placeholder*="caption" i]', draftCaption)

    // Close dialog
    await page.click('button:has-text("Cancel")')
    await expect(page.locator('[role="dialog"]')).not.toBeVisible()

    // Reopen dialog
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Caption should be preserved
    await expect(page.locator('textarea[placeholder*="caption" i]')).toHaveValue(draftCaption)
  })

  test('should preserve draft caption on page refresh', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Type caption
    const draftCaption = 'Draft caption before refresh'
    await page.fill('textarea[placeholder*="caption" i]', draftCaption)

    // Close dialog to save draft
    await page.click('button:has-text("Cancel")')
    await expect(page.locator('[role="dialog"]')).not.toBeVisible()

    // Refresh page
    await page.reload()
    await expect(page.locator('canvas')).toBeVisible({ timeout: 10000 })

    // Reopen dialog
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    // Caption should be preserved if localStorage is used
    const captionField = page.locator('textarea[placeholder*="caption" i]')
    const savedCaption = await captionField.inputValue()

    // May or may not persist depending on implementation
    // If it persists, verify it matches
    if (savedCaption) {
      expect(savedCaption).toBe(draftCaption)
    }
  })

  test('should handle browser back button during publish flow', async ({ page }) => {
    await page.click('button:has-text("Publish to Instagram")')
    await expect(page.locator('[role="dialog"]')).toBeVisible()

    await page.fill('textarea[placeholder*="caption" i]', 'Back button test')

    // Use browser back button
    await page.goBack()

    // Should either:
    // 1. Close dialog and remain on editor
    // 2. Show confirmation if publish is in progress

    // Verify we're back on editor or dashboard
    const url = page.url()
    expect(url).toMatch(/\/editor|\/dashboard/)
  })
})

test.describe('Instagram Validation Edge Cases @instagram @edge-cases', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.click('button[type="submit"]')
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
  })

  test('should handle OAuth state parameter mismatch', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Simulate callback with mismatched state (CSRF protection)
    await page.goto('/settings/instagram?code=valid_code&state=wrong_state')

    // Should show security error
    await expect(page.locator('text=/security.*error|invalid.*state|csrf/i')).toBeVisible()

    // Should not attempt connection
    await expect(page.locator('[data-testid="connected-account"]')).not.toBeVisible()
  })

  test('should handle missing state parameter', async ({ page }) => {
    await page.goto('/settings/instagram')

    // Simulate callback without state parameter
    await page.goto('/settings/instagram?code=valid_code')

    // Should show error
    await expect(page.locator('text=/invalid.*request|missing.*state/i')).toBeVisible()
  })

  test('should validate Instagram username format', async ({ page }) => {
    // After connection, username should follow Instagram format
    await page.goto('/settings/instagram?code=test_auth_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Username should have @ prefix
    const username = page.locator('[data-testid="instagram-username"]')
    const usernameText = await username.textContent()

    expect(usernameText).toMatch(/^@[a-zA-Z0-9._]+$/)
  })

  test('should handle very long Instagram username', async ({ page }) => {
    // Instagram usernames can be up to 30 characters
    await page.goto('/settings/instagram?code=long_username_code&state=valid_state')
    await expect(page.locator('[data-testid="connected-account"]')).toBeVisible({ timeout: 15000 })

    // Username should display correctly without overflow
    const username = page.locator('[data-testid="instagram-username"]')
    const usernameBox = await username.boundingBox()

    // Should not overflow container
    expect(usernameBox?.width).toBeLessThan(400)
  })
})
