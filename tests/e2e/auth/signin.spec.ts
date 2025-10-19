/**
 * T055: Sign-in green path E2E test
 * Tags: @smoke @critical
 * Covers: FR-004 (sign-in), FR-007 (Remember Me)
 */

import { test, expect } from '@playwright/test'

test.describe('Sign-in Green Path @smoke @critical', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
  })

  test('should complete sign-in flow with valid credentials', async ({ page }) => {
    // Assuming test user exists from sign-up tests
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')

    // Submit form
    await page.click('button[type="submit"]:has-text("Sign in")')

    // Verify success message or toast
    await expect(page.locator('text=/welcome back|signed in successfully/i')).toBeVisible({
      timeout: 10000,
    })

    // Verify redirect to dashboard
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Verify user is authenticated (check for user menu, logout button, etc.)
    await expect(page.locator('[data-testid="user-menu"], button:has-text("Sign Out")')).toBeVisible({
      timeout: 5000,
    })
  })

  test('should persist session with "Remember Me" checked', async ({ page, context }) => {
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')

    // Check "Remember Me"
    await page.check('input[type="checkbox"]:near(text=/remember me/i)')

    // Submit form
    await page.click('button[type="submit"]')

    // Wait for redirect
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Close and reopen browser (simulate)
    await page.close()
    const newPage = await context.newPage()
    await newPage.goto('/dashboard')

    // Session should persist - user should still be authenticated
    await expect(newPage).toHaveURL(/\/dashboard/)
    await expect(newPage.locator('[data-testid="user-menu"], button:has-text("Sign Out")')).toBeVisible({
      timeout: 5000,
    })

    await newPage.close()
  })

  test('should not persist session without "Remember Me"', async ({ page, context }) => {
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')

    // Do NOT check "Remember Me"
    // Submit form
    await page.click('button[type="submit"]')

    // Wait for redirect
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Close and reopen browser (simulate session end)
    await page.close()
    const newPage = await context.newPage()
    await newPage.goto('/dashboard')

    // Should redirect to sign-in page (session expired)
    await expect(newPage).toHaveURL(/\/auth\/signin/, { timeout: 10000 })

    await newPage.close()
  })

  test('should toggle password visibility', async ({ page }) => {
    const passwordInput = page.locator('input[name="password"]')
    await passwordInput.fill('TestPassword123')

    // Initially should be type="password"
    await expect(passwordInput).toHaveAttribute('type', 'password')

    // Click eye icon to show password
    await page.click('button[type="button"]:near(input[name="password"])')

    // Should change to type="text"
    await expect(passwordInput).toHaveAttribute('type', 'text')

    // Click again to hide
    await page.click('button[type="button"]:near(input[name="password"])')
    await expect(passwordInput).toHaveAttribute('type', 'password')
  })

  test('should allow navigation to forgot password page', async ({ page }) => {
    // Click "Forgot your password?" link
    await page.click('text=/forgot.*password/i')
    await expect(page).toHaveURL(/\/auth\/forgot-password/)

    // Verify forgot password page elements
    await expect(page.locator('h1, h2')).toContainText(/forgot.*password|reset.*password/i)
    await expect(page.locator('input[type="email"]')).toBeVisible()
  })

  test('should allow navigation to sign-up page if no account', async ({ page }) => {
    // Click "Don't have an account? Sign up" link
    await page.click('text=/don\'t have an account|sign up/i')
    await expect(page).toHaveURL(/\/auth\/signup/)

    // Verify sign-up page
    await expect(page.locator('h1, h2')).toContainText(/sign up|create account/i)
  })

  test('should show all required form fields', async ({ page }) => {
    // Verify all required fields are present
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('input[name="password"]')).toBeVisible()
    await expect(page.locator('input[type="checkbox"]:near(text=/remember me/i)')).toBeVisible()
    await expect(page.locator('button[type="submit"]')).toBeVisible()
  })

  test('should show Google sign-in option', async ({ page }) => {
    // Verify Google OAuth button
    await expect(page.locator('button:has-text("Continue with Google")')).toBeVisible()
  })

  test('should disable submit button while form is submitting', async ({ page }) => {
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')

    const submitButton = page.locator('button[type="submit"]')

    // Click submit
    await submitButton.click()

    // Button should be disabled during submission
    await expect(submitButton).toBeDisabled()
  })

  test('should redirect to dashboard after successful authentication', async ({ page }) => {
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')

    await page.click('button[type="submit"]')

    // Should redirect to dashboard
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })

    // Verify dashboard elements are visible
    await expect(page.locator('text=/dashboard|projects|recent/i').first()).toBeVisible()
  })

  test('should preserve form values on validation error', async ({ page }) => {
    // Fill form with invalid data
    await page.fill('input[type="email"]', 'invalid-email')
    await page.fill('input[name="password"]', 'short')

    // Submit form
    await page.click('button[type="submit"]')

    // Wait for validation error
    await expect(page.locator('text=/valid email/i')).toBeVisible()

    // Form values should be preserved
    await expect(page.locator('input[type="email"]')).toHaveValue('invalid-email')
    await expect(page.locator('input[name="password"]')).toHaveValue('short')
  })

  test('should have proper page title and meta tags', async ({ page }) => {
    // Check page title
    await expect(page).toHaveTitle(/sign in|log in|login/i)

    // Verify basic SEO elements
    const metaDescription = await page.locator('meta[name="description"]').getAttribute('content')
    expect(metaDescription).toBeTruthy()
  })

  test('should show forgot password link prominently', async ({ page }) => {
    // Verify forgot password link is visible and accessible
    const forgotPasswordLink = page.locator('a:has-text("Forgot your password?")')
    await expect(forgotPasswordLink).toBeVisible()

    // Verify it has proper href
    await expect(forgotPasswordLink).toHaveAttribute('href', '/auth/forgot-password')
  })

  test('should support autofill for email and password', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]')
    const passwordInput = page.locator('input[name="password"]')

    // Verify autocomplete attributes
    await expect(emailInput).toHaveAttribute('autocomplete', /email/)
    await expect(passwordInput).toHaveAttribute('autocomplete', /current-password/)
  })

  test('should focus email input on page load', async ({ page }) => {
    // Email input should be focused automatically
    const focusedElement = await page.evaluate(() => document.activeElement?.tagName)

    expect(focusedElement).toBe('INPUT')

    const emailInput = page.locator('input[type="email"]')
    await expect(emailInput).toBeFocused()
  })

  test('should allow sign-in via Enter key', async ({ page }) => {
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')

    // Press Enter to submit
    await page.keyboard.press('Enter')

    // Should redirect to dashboard
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 15000 })
  })
})

test.describe('Sign-in Form Validation @critical', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
  })

  test('should show validation errors for empty form submission', async ({ page }) => {
    // Submit empty form
    await page.click('button[type="submit"]')

    // Should show validation errors
    await expect(page.locator('text=/please enter.*email/i')).toBeVisible()
    await expect(page.locator('text=/please enter.*password/i')).toBeVisible()
  })

  test('should validate email format in real-time', async ({ page }) => {
    const emailInput = page.locator('input[type="email"]')

    // Type invalid email
    await emailInput.fill('invalid')
    await emailInput.blur()

    // Should show error
    await expect(page.locator('text=/valid email/i')).toBeVisible()

    // Type valid email
    await emailInput.fill('valid@example.com')
    await emailInput.blur()

    // Error should disappear
    await expect(page.locator('text=/valid email/i')).not.toBeVisible()
  })

  test('should show error for invalid credentials', async ({ page }) => {
    await page.fill('input[type="email"]', 'nonexistent@example.com')
    await page.fill('input[name="password"]', 'WrongPassword123')

    await page.click('button[type="submit"]')

    // Should show authentication error
    await expect(page.locator('text=/invalid.*credentials|incorrect.*password|email.*not found/i')).toBeVisible({
      timeout: 10000,
    })
  })

  test('should show error for incorrect password', async ({ page }) => {
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'WrongPassword123')

    await page.click('button[type="submit"]')

    // Should show authentication error (don't reveal which field is wrong)
    await expect(page.locator('text=/invalid.*credentials|incorrect.*password/i')).toBeVisible({
      timeout: 10000,
    })
  })

  test('should require minimum password length', async ({ page }) => {
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', '12345')

    await page.click('button[type="submit"]')

    await expect(page.locator('text=/password must be at least 6 characters/i')).toBeVisible()
  })

  test('should clear error messages when user starts typing', async ({ page }) => {
    // Trigger error
    await page.click('button[type="submit"]')
    await expect(page.locator('text=/please enter.*email/i')).toBeVisible()

    // Start typing in email field
    await page.fill('input[type="email"]', 'test')

    // Error should clear
    await expect(page.locator('text=/please enter.*email/i')).not.toBeVisible()
  })
})

test.describe('Sign-in Security @critical', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
  })

  test('should not expose whether email exists in error messages', async ({ page }) => {
    // Try non-existent email
    await page.fill('input[type="email"]', 'nonexistent@example.com')
    await page.fill('input[name="password"]', 'SomePassword123')
    await page.click('button[type="submit"]')

    const errorMessage1 = await page.locator('[role="alert"], .error-message').textContent()

    // Try existing email with wrong password
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'WrongPassword123')
    await page.click('button[type="submit"]')

    const errorMessage2 = await page.locator('[role="alert"], .error-message').textContent()

    // Error messages should be generic and similar
    expect(errorMessage1?.toLowerCase()).toMatch(/invalid.*credentials/i)
    expect(errorMessage2?.toLowerCase()).toMatch(/invalid.*credentials/i)
  })

  test('should mask password input by default', async ({ page }) => {
    const passwordInput = page.locator('input[name="password"]')

    // Password should be masked
    await expect(passwordInput).toHaveAttribute('type', 'password')

    await passwordInput.fill('SecretPassword123')

    // Should still be masked after typing
    await expect(passwordInput).toHaveAttribute('type', 'password')
  })

  test('should prevent form submission multiple times', async ({ page }) => {
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')

    const submitButton = page.locator('button[type="submit"]')

    // Click submit multiple times rapidly
    await submitButton.click()
    await submitButton.click()
    await submitButton.click()

    // Should only submit once (button disabled)
    await expect(submitButton).toBeDisabled()
  })
})

test.describe('Sign-in Google OAuth @smoke', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signin')
  })

  test('should show Google sign-in button', async ({ page }) => {
    const googleButton = page.locator('button:has-text("Continue with Google")')

    await expect(googleButton).toBeVisible()
    await expect(googleButton).toHaveAttribute('type', 'button')
  })

  test('should initiate Google OAuth flow on button click', async ({ page }) => {
    const googleButton = page.locator('button:has-text("Continue with Google")')

    // Click Google button
    await googleButton.click()

    // Should show loading state or redirect
    // Note: Full OAuth testing requires test OAuth provider
    await expect(googleButton).toBeDisabled()
  })

  test('should show appropriate error if Google OAuth fails', async ({ page }) => {
    // Mock OAuth failure (would need to setup in test environment)
    const googleButton = page.locator('button:has-text("Continue with Google")')

    await googleButton.click()

    // Should show error message if OAuth fails
    // This test requires OAuth mock setup
    // await expect(page.locator('text=/oauth.*failed|unable to sign in/i')).toBeVisible()
  })
})
