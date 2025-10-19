/**
 * T043: Sign-up edge cases E2E test
 * Tags: @critical
 * Covers: FR-002 (validation), FR-081 (error handling)
 */

import { test, expect } from '@playwright/test'

test.describe('Sign-up Edge Cases @critical', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signup')
  })

  test('should handle invalid email formats gracefully', async ({ page }) => {
    const invalidEmails = [
      'invalid',
      'invalid@',
      '@example.com',
      'user@',
      'user example@test.com',
      'user..double@test.com',
      'user@test',
    ]

    for (const email of invalidEmails) {
      await page.fill('input[type="email"]', email)
      await page.fill('input[name="fullName"]', 'Test User')
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.fill('input[name="confirmPassword"]', 'ValidPass123')
      await page.check('input[type="checkbox"]')

      await page.click('button[type="submit"]')

      // Should show email validation error
      await expect(page.locator('text=/valid email/i')).toBeVisible()

      // Clear form for next iteration
      await page.fill('input[type="email"]', '')
    }
  })

  test('should reject weak passwords with specific error messages', async ({ page }) => {
    const weakPasswords = [
      { password: 'short', expectedError: /at least 8 characters/i },
      { password: 'nouppercase123', expectedError: /uppercase letter/i },
      { password: 'NOLOWERCASE123', expectedError: /lowercase letter/i },
      { password: 'NoNumbers', expectedError: /number/i },
    ]

    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', 'test@example.com')

    for (const { password, expectedError } of weakPasswords) {
      await page.fill('input[name="password"]', password)
      await page.fill('input[name="confirmPassword"]', password)
      await page.check('input[type="checkbox"]')

      await page.click('button[type="submit"]')

      // Should show specific password error
      await expect(page.locator(`text=${expectedError.source}`)).toBeVisible()

      // Clear password for next iteration
      await page.fill('input[name="password"]', '')
      await page.fill('input[name="confirmPassword"]', '')
    }
  })

  test('should handle duplicate account registration', async ({ page }) => {
    const existingEmail = `existing${Date.now()}@example.com`

    // First registration
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', existingEmail)
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')
    await page.check('input[type="checkbox"]')
    await page.click('button[type="submit"]')

    // Wait for success
    await expect(page.locator('text=/account created successfully/i')).toBeVisible({
      timeout: 10000,
    })

    // Go back to sign-up
    await page.goto('/auth/signup')

    // Try to register with same email
    await page.fill('input[name="fullName"]', 'Another User')
    await page.fill('input[type="email"]', existingEmail)
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')
    await page.check('input[type="checkbox"]')
    await page.click('button[type="submit"]')

    // Should show duplicate account error
    await expect(
      page.locator('text=/account with this email already exists/i')
    ).toBeVisible({ timeout: 10000 })
  })

  test('should handle network timeout gracefully', async ({ page }) => {
    // Simulate network timeout by aborting API requests
    await page.route('**/api/auth/**', (route) => {
      setTimeout(() => route.abort('timedout'), 100)
    })

    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')
    await page.check('input[type="checkbox"]')

    await page.click('button[type="submit"]')

    // Should show network error message
    await expect(
      page.locator('text=/network error|connection failed|timed out/i')
    ).toBeVisible({ timeout: 5000 })

    // Submit button should be re-enabled after error
    await expect(page.locator('button[type="submit"]')).toBeEnabled()
  })

  test('should handle API server errors gracefully', async ({ page }) => {
    // Simulate 500 Internal Server Error
    await page.route('**/api/auth/**', (route) => {
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal Server Error' }),
      })
    })

    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')
    await page.check('input[type="checkbox"]')

    await page.click('button[type="submit"]')

    // Should show generic error message
    await expect(
      page.locator('text=/something went wrong|try again later/i')
    ).toBeVisible({ timeout: 5000 })
  })

  test('should handle password mismatch validation', async ({ page }) => {
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'DifferentPass456')
    await page.check('input[type="checkbox"]')

    await page.click('button[type="submit"]')

    // Should show password mismatch error
    await expect(page.locator('text=/passwords don\'t match/i')).toBeVisible()
  })

  test('should handle disposable email domains', async ({ page }) => {
    const disposableEmails = [
      'user@tempmail.com',
      'test@10minutemail.com',
      'spam@guerrillamail.com',
      'fake@mailinator.com',
    ]

    for (const email of disposableEmails) {
      await page.fill('input[name="fullName"]', 'Test User')
      await page.fill('input[type="email"]', email)
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.fill('input[name="confirmPassword"]', 'ValidPass123')
      await page.check('input[type="checkbox"]')

      await page.click('button[type="submit"]')

      // Should show disposable email error
      await expect(
        page.locator('text=/disposable email|temporary email|invalid email provider/i')
      ).toBeVisible()

      // Clear form for next iteration
      await page.fill('input[type="email"]', '')
    }
  })

  test('should handle extremely long input values', async ({ page }) => {
    const longString = 'a'.repeat(500)

    await page.fill('input[name="fullName"]', longString)
    await page.fill('input[type="email"]', `${longString}@example.com`)
    await page.fill('input[name="password"]', longString)
    await page.fill('input[name="confirmPassword"]', longString)
    await page.check('input[type="checkbox"]')

    await page.click('button[type="submit"]')

    // Should show appropriate validation errors or truncation
    await expect(
      page.locator('text=/too long|maximum length|invalid/i')
    ).toBeVisible()
  })

  test('should handle special characters in full name', async ({ page }) => {
    const specialNames = [
      "O'Brien",
      'José García',
      'Müller-Schmidt',
      '李明',
      'Владимир',
    ]

    for (const name of specialNames) {
      await page.fill('input[name="fullName"]', name)
      await page.fill('input[type="email"]', `${Date.now()}@example.com`)
      await page.fill('input[name="password"]', 'ValidPass123')
      await page.fill('input[name="confirmPassword"]', 'ValidPass123')
      await page.check('input[type="checkbox"]')

      await page.click('button[type="submit"]')

      // Should accept special characters in names
      // Either success or no name-specific error
      const hasNameError = await page.locator('text=/invalid name|characters not allowed/i').isVisible()
      expect(hasNameError).toBe(false)

      // Go back to sign-up for next iteration
      if (await page.url().includes('/signin')) {
        await page.goto('/auth/signup')
      }
    }
  })

  test('should prevent multiple rapid form submissions', async ({ page }) => {
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', `test${Date.now()}@example.com`)
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')
    await page.check('input[type="checkbox"]')

    const submitButton = page.locator('button[type="submit"]')

    // Click submit button rapidly
    await Promise.all([
      submitButton.click(),
      submitButton.click(),
      submitButton.click(),
    ])

    // Button should be disabled during submission
    await expect(submitButton).toBeDisabled()

    // Only one request should be made (check network tab or result)
    // The form should not submit multiple times
  })

  test('should handle browser autofill edge cases', async ({ page }) => {
    // Simulate browser autofill by filling all fields instantly
    await page.evaluate(() => {
      const fullNameInput = document.querySelector('input[name="fullName"]') as HTMLInputElement
      const emailInput = document.querySelector('input[type="email"]') as HTMLInputElement
      const passwordInput = document.querySelector('input[name="password"]') as HTMLInputElement
      const confirmInput = document.querySelector('input[name="confirmPassword"]') as HTMLInputElement

      if (fullNameInput) fullNameInput.value = 'Autofilled User'
      if (emailInput) emailInput.value = 'autofill@example.com'
      if (passwordInput) passwordInput.value = 'AutoFillPass123'
      if (confirmInput) confirmInput.value = 'AutoFillPass123'

      // Trigger change events
      ;[fullNameInput, emailInput, passwordInput, confirmInput].forEach(input => {
        if (input) {
          input.dispatchEvent(new Event('input', { bubbles: true }))
          input.dispatchEvent(new Event('change', { bubbles: true }))
        }
      })
    })

    await page.check('input[type="checkbox"]')
    await page.click('button[type="submit"]')

    // Form should handle autofilled values correctly
    // Either success or proper validation
    const hasError = await page.locator('text=/error|invalid/i').isVisible()
    if (!hasError) {
      // Should redirect on success
      await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 15000 })
    }
  })

  test('should handle missing terms acceptance', async ({ page }) => {
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')

    // Don't check the terms checkbox
    await page.click('button[type="submit"]')

    // Should show terms acceptance error
    await expect(page.locator('text=/must accept the terms/i')).toBeVisible()
  })

  test('should handle interrupted OAuth flow', async ({ page }) => {
    // Simulate Google OAuth failure
    await page.route('**/auth/google/**', (route) => {
      route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'OAuth authentication failed' }),
      })
    })

    const googleButton = page.locator('button:has-text("Sign up with Google")')
    await googleButton.click()

    // Should show OAuth error message
    await expect(
      page.locator('text=/google sign.up failed|authentication failed/i')
    ).toBeVisible({ timeout: 5000 })

    // Should remain on sign-up page
    await expect(page).toHaveURL(/\/auth\/signup/)
  })

  test('should handle API rate limiting', async ({ page }) => {
    // Simulate rate limit response
    await page.route('**/api/auth/**', (route) => {
      route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Too many requests' }),
      })
    })

    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')
    await page.check('input[type="checkbox"]')

    await page.click('button[type="submit"]')

    // Should show rate limit error
    await expect(
      page.locator('text=/too many attempts|rate limit|try again later/i')
    ).toBeVisible({ timeout: 5000 })
  })
})
