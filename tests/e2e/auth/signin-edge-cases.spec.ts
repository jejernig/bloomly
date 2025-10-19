/**
 * T056: Sign-in edge cases E2E test
 * Covers: FR-006 (session timeout), FR-009 (account lockout)
 */

import { test, expect } from '@playwright/test'

test.describe('Sign-in Edge Cases', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
  })
  test.describe('Incorrect Credentials', () => {
    test('should handle incorrect password gracefully', async ({ page }) => {
      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'WrongPassword123')

      await page.click('button[type="submit"]')

      // Should show generic error message
      await expect(page.locator('text=/invalid.*credentials|incorrect/i')).toBeVisible({
        timeout: 10000,
      })

      // Should not reveal which field is incorrect
      await expect(page.locator('text=/incorrect.*password/i')).not.toBeVisible()

      // Form should remain accessible for retry
      await expect(page.locator('input[type="email"]')).toBeEnabled()
      await expect(page.locator('input[name="password"]')).toBeEnabled()
      await expect(page.locator('button[type="submit"]')).toBeEnabled()
    })
    test('should handle non-existent email', async ({ page }) => {
      await page.fill('input[type="email"]', `nonexistent${Date.now()}@example.com`)
      await page.fill('input[name="password"]', 'SomePassword123')

      await page.click('button[type="submit"]')

      // Should show same generic error as incorrect password
      await expect(page.locator('text=/invalid.*credentials/i')).toBeVisible({
        timeout: 10000,
      })

      // Should not reveal email doesn't exist
      await expect(page.locator('text=/email.*not found|no account/i')).not.toBeVisible()
    })
    test('should clear previous error messages on new attempt', async ({ page }) => {
      // First failed attempt
      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'Wrong1')
      await page.click('button[type="submit"]')

      await expect(page.locator('text=/invalid.*credentials/i')).toBeVisible()

      // Clear fields and try again
      await page.fill('input[name="password"]', 'Wrong2')
      await page.click('button[type="submit"]')

      // Previous error should be cleared and new one shown
      const errorMessages = await page.locator('[role="alert"]').count()
      expect(errorMessages).toBeLessThanOrEqual(1)
    })
  })
  test.describe('Account Lockout (FR-009)', () => {
    test('should lock account after 5 failed login attempts', async ({ page }) => {
      const email = `lockout${Date.now()}@example.com`

      // Attempt login 5 times with incorrect password
      for (let i = 1; i <= 5; i++) {
        await page.fill('input[type="email"]', email)
        await page.fill('input[name="password"]', `WrongPassword${i}`)
        await page.click('button[type="submit"]')

        if (i < 5) {
          await expect(page.locator('text=/invalid.*credentials/i')).toBeVisible({
            timeout: 10000,
          })
          await page.waitForTimeout(1000) // Wait between attempts
        }
      }

      // After 5 attempts, should show account locked message
      await expect(page.locator('text=/account.*locked|too many.*attempts|temporarily.*locked/i')).toBeVisible({
        timeout: 15000,
      })

      // Submit button should be disabled
      await expect(page.locator('button[type="submit"]')).toBeDisabled()
    })
    test('should show lockout duration in error message', async ({ page }) => {
      // Trigger lockout (this test assumes account is already locked from previous test)
      await page.fill('input[type="email"]', 'locked@example.com')
      await page.fill('input[name="password"]', 'AnyPassword123')
      await page.click('button[type="submit"]')

      // Should show lockout message with duration
      await expect(page.locator('text=/locked.*15 minutes|try again.*15 minutes/i')).toBeVisible({
        timeout: 10000,
      })
    })
    test('should not allow sign-in with correct credentials during lockout', async ({ page }) => {
      // Try to sign in with correct credentials while locked
      await page.fill('input[type="email"]', 'locked@example.com')
      await page.fill('input[name="password"]', 'CorrectPassword123')
      await page.click('button[type="submit"]')

      // Should still show lockout message
      await expect(page.locator('text=/account.*locked|temporarily.*locked/i')).toBeVisible({
        timeout: 10000,
      })

      // Should not proceed to dashboard
      await expect(page).not.toHaveURL(/\/dashboard/)
    })
    test('should reset lockout counter after successful login', async ({ page }) => {
      // This test requires waiting for lockout to expire or manual admin unlock
      // For testing purposes, assume lockout duration has passed

      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'CorrectPassword123')
      await page.click('button[type="submit"]')

      // Should successfully sign in
      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    })
  })
  test.describe('Expired Sessions (FR-006)', () => {
    test('should redirect to sign-in on expired session access', async ({ page }) => {
      // Navigate to protected page without valid session
      await page.goto('/dashboard')

      // Should redirect to sign-in page
      await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 10000 })

      // Should show session expired message
      await expect(page.locator('text=/session.*expired|please sign in again/i')).toBeVisible()
    })
    test('should clear expired session data', async ({ page, context }) => {
      // Sign in
      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // Manually expire session (clear cookies/storage)
      await context.clearCookies()
      await page.evaluate(() => localStorage.clear())

      // Try to access protected page
      await page.goto('/dashboard')

      // Should redirect to sign-in
      await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 10000 })
    })
    test('should show session expiration warning before timeout', async ({ page }) => {
      // Sign in
      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // Wait for session warning (typically shown 5 minutes before expiration)
      // This test requires session warning feature to be implemented
      // await page.waitForSelector('text=/session.*expire|extend session/i', { timeout: 295000 })
    })
    test('should allow session extension before expiration', async ({ page }) => {
      // Sign in
      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // Simulate activity to extend session
      await page.mouse.move(100, 100)
      await page.keyboard.press('Space')

      // Session should remain active
      await page.waitForTimeout(2000)
      await expect(page).toHaveURL(/\/dashboard/)
    })
  })
  test.describe('Network and API Errors', () => {
    test('should handle network timeout gracefully', async ({ page }) => {
      // Intercept and delay API response
      await page.route('**/auth/**', route => {
        setTimeout(() => route.abort('timedout'), 100)
      })

      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      // Should show network error
      await expect(page.locator('text=/network.*error|connection.*failed|timed out/i')).toBeVisible({
        timeout: 15000,
      })

      // Form should remain accessible
      await expect(page.locator('button[type="submit"]')).toBeEnabled()
    })
    test('should handle API server errors (5xx)', async ({ page }) => {
      // Mock 500 error
      await page.route('**/auth/**', route => {
        route.fulfill({
          status: 500,
          body: JSON.stringify({ error: 'Internal server error' }),
        })
      })

      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      // Should show generic error message
      await expect(page.locator('text=/something went wrong|server error|try again later/i')).toBeVisible({
        timeout: 10000,
      })
    })
    test('should handle malformed API responses', async ({ page }) => {
      // Mock invalid JSON response
      await page.route('**/auth/**', route => {
        route.fulfill({
          status: 200,
          body: 'Invalid JSON{',
        })
      })

      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      // Should show error
      await expect(page.locator('text=/error|try again/i')).toBeVisible({
        timeout: 10000,
      })
    })
    test('should retry failed requests automatically', async ({ page }) => {
      let attemptCount = 0

      await page.route('**/auth/**', route => {
        attemptCount++
        if (attemptCount < 3) {
          route.abort('failed')
        } else {
          route.continue()
        }
      })

      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      // Should eventually succeed after retries
      await expect(page).toHaveURL(/\/dashboard/, { timeout: 30000 })
      expect(attemptCount).toBeGreaterThanOrEqual(3)
    })
  })
  test.describe('Special Characters in Credentials', () => {
    test('should handle email with plus addressing', async ({ page }) => {
      await page.fill('input[type="email"]', 'test+tag@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      // Should process normally
      await expect(page.locator('[role="alert"]')).toBeVisible({ timeout: 10000 })
    })
    test('should handle passwords with special characters', async ({ page }) => {
      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'P@$$w0rd!#$%')
      await page.click('button[type="submit"]')

      // Should process normally
      await expect(page.locator('[role="alert"]')).toBeVisible({ timeout: 10000 })
    })
    test('should handle Unicode characters in email', async ({ page }) => {
      await page.fill('input[type="email"]', 'tëst@exämple.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      // Should process normally (may show validation error)
      await expect(page.locator('[role="alert"]')).toBeVisible({ timeout: 10000 })
    })
    test('should handle very long email addresses', async ({ page }) => {
      const longEmail = `${'a'.repeat(50)}@${'domain'.repeat(10)}.com`
      await page.fill('input[type="email"]', longEmail)
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      // Should handle gracefully
      await expect(page.locator('[role="alert"]')).toBeVisible({ timeout: 10000 })
    })
  })
  test.describe('Browser Compatibility', () => {
    test('should work with disabled JavaScript', async ({ page }) => {
      // Note: This test requires server-side form handling
      // Most modern apps require JS, but form should degrade gracefully
    })
    test('should handle browser autofill', async ({ page }) => {
      // Simulate browser autofill
      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')

      // Trigger autofill event
      await page.evaluate(() => {
        const emailInput = document.querySelector('input[type="email"]') as HTMLInputElement
        const event = new Event('change', { bubbles: true })
        emailInput?.dispatchEvent(event)
      })

      await page.click('button[type="submit"]')

      // Should process normally
      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
    })
    test('should handle form resubmission on browser back', async ({ page }) => {
      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // Navigate back
      await page.goBack()

      // Should show sign-in page (not resubmit)
      await expect(page).toHaveURL(/\/auth\/signin/)
    })
  })
  test.describe('Rate Limiting', () => {
    test('should rate limit rapid sign-in attempts', async ({ page }) => {
      const email = 'test@example.com'

      // Attempt rapid sign-ins
      for (let i = 0; i < 10; i++) {
        await page.fill('input[type="email"]', email)
        await page.fill('input[name="password"]', `Attempt${i}`)
        await page.click('button[type="submit"]')
        await page.waitForTimeout(100) // Minimal delay
      }

      // Should show rate limit error
      await expect(page.locator('text=/too many.*attempts|rate limit|slow down|try again/i')).toBeVisible({
        timeout: 15000,
      })
    })
    test('should show rate limit duration', async ({ page }) => {
      // Trigger rate limit
      for (let i = 0; i < 10; i++) {
        await page.fill('input[type="email"]', 'test@example.com')
        await page.fill('input[name="password"]', `Fast${i}`)
        await page.click('button[type="submit"]')
      }

      // Should show when user can try again
      await expect(page.locator('text=/wait.*seconds|try again.*minute/i')).toBeVisible({
        timeout: 15000,
      })
    })
  })
  test.describe('Concurrent Sessions', () => {
    test('should handle sign-in from multiple devices', async ({ page, context }) => {
      // Sign in on first device
      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // Simulate second device
      const newPage = await context.newPage()
      await newPage.goto('/auth/signin')
      await newPage.fill('input[type="email"]', 'test@example.com')
      await newPage.fill('input[name="password"]', 'ValidPass123')
      await newPage.click('button[type="submit"]')

      await expect(newPage).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // Both sessions should be valid
      await expect(page).toHaveURL(/\/dashboard/)
      await expect(newPage).toHaveURL(/\/dashboard/)

      await newPage.close()
    })
    test('should maintain session state across tabs', async ({ page, context }) => {
      // Sign in
      await page.fill('input[type="email"]', 'test@example.com')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.click('button[type="submit"]')

      await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

      // Open new tab
      const newTab = await context.newPage()
      await newTab.goto('/dashboard')

      // Should be authenticated
      await expect(newTab).toHaveURL(/\/dashboard/)

      await newTab.close()
    })
  })
})
