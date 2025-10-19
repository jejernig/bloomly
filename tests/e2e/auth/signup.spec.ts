/**
 * T042: Sign-up green path E2E test
 * Tags: @smoke @critical
 * Covers: FR-001 (sign-up), FR-003 (email verification)
 */

import { test, expect } from '@playwright/test'

test.describe('Sign-up Green Path @smoke @critical', () => {
  test.beforeEach(async ({ page }) => {
    // Start from landing page
    await page.goto('/')
  })

  test('should complete sign-up flow from landing page to sign-in redirect', async ({ page }) => {
    // Step 1: Navigate to sign-up page from landing
    await page.click('text=Sign Up')
    await expect(page).toHaveURL(/\/auth\/signup/)
    await expect(page.locator('h1, h2')).toContainText(/sign up|create account/i)

    // Step 2: Fill out sign-up form with valid data
    const uniqueEmail = `test${Date.now()}@example.com`

    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', uniqueEmail)
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')

    // Step 3: Accept terms and conditions
    await page.check('input[type="checkbox"]')

    // Step 4: Submit form
    await page.click('button[type="submit"]:has-text("Create Account")')

    // Step 5: Verify success message
    await expect(page.locator('text=/account created successfully/i')).toBeVisible({
      timeout: 10000,
    })

    // Step 6: Verify redirect to sign-in page
    await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 15000 })

    // Step 7: Verify email verification message is shown
    await expect(page.locator('text=/verify your email|check your email/i')).toBeVisible({
      timeout: 5000,
    })
  })

  test('should show password strength indicator during typing', async ({ page }) => {
    await page.click('text=Sign Up')
    await expect(page).toHaveURL(/\/auth\/signup/)

    const passwordInput = page.locator('input[name="password"]')

    // Type weak password
    await passwordInput.fill('weak')
    await expect(page.locator('text=/password strength/i')).toBeVisible()
    await expect(page.locator('text=/weak|very weak/i')).toBeVisible()

    // Type strong password
    await passwordInput.fill('StrongPass123!')
    await expect(page.locator('text=/strong/i')).toBeVisible()
  })

  test('should toggle password visibility', async ({ page }) => {
    await page.click('text=Sign Up')
    await expect(page).toHaveURL(/\/auth\/signup/)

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

  test('should allow navigation to sign-in page if user already has account', async ({ page }) => {
    await page.click('text=Sign Up')
    await expect(page).toHaveURL(/\/auth\/signup/)

    // Click "Already have an account? Sign in" link
    await page.click('text=/already have an account|sign in/i')
    await expect(page).toHaveURL(/\/auth\/signin/)
  })

  test('should show all required form fields', async ({ page }) => {
    await page.click('text=Sign Up')
    await expect(page).toHaveURL(/\/auth\/signup/)

    // Verify all required fields are present
    await expect(page.locator('input[name="fullName"]')).toBeVisible()
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('input[name="password"]')).toBeVisible()
    await expect(page.locator('input[name="confirmPassword"]')).toBeVisible()
    await expect(page.locator('input[type="checkbox"]')).toBeVisible()
    await expect(page.locator('button[type="submit"]')).toBeVisible()
  })

  test('should show terms and privacy policy links', async ({ page }) => {
    await page.click('text=Sign Up')
    await expect(page).toHaveURL(/\/auth\/signup/)

    // Verify links to legal pages
    await expect(page.locator('a[href="/terms"]')).toBeVisible()
    await expect(page.locator('a[href="/privacy"]')).toBeVisible()
  })

  test('should show Google sign-up option', async ({ page }) => {
    await page.click('text=Sign Up')
    await expect(page).toHaveURL(/\/auth\/signup/)

    // Verify Google OAuth button
    await expect(page.locator('button:has-text("Sign up with Google")')).toBeVisible()
  })

  test('should disable submit button while form is submitting', async ({ page }) => {
    await page.click('text=Sign Up')
    await expect(page).toHaveURL(/\/auth\/signup/)

    const uniqueEmail = `test${Date.now()}@example.com`

    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', uniqueEmail)
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')
    await page.check('input[type="checkbox"]')

    const submitButton = page.locator('button[type="submit"]')

    // Click submit
    await submitButton.click()

    // Button should be disabled during submission
    await expect(submitButton).toBeDisabled()
  })

  test('should preserve form values on validation error', async ({ page }) => {
    await page.click('text=Sign Up')
    await expect(page).toHaveURL(/\/auth\/signup/)

    // Fill form with invalid email
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', 'invalid-email')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')

    // Submit form
    await page.click('button[type="submit"]')

    // Wait for validation error
    await expect(page.locator('text=/valid email/i')).toBeVisible()

    // Form values should be preserved
    await expect(page.locator('input[name="fullName"]')).toHaveValue('Test User')
    await expect(page.locator('input[type="email"]')).toHaveValue('invalid-email')
    await expect(page.locator('input[name="password"]')).toHaveValue('ValidPass123')
  })

  test('should have proper page title and meta tags', async ({ page }) => {
    await page.goto('/auth/signup')

    // Check page title
    await expect(page).toHaveTitle(/sign up|create account/i)

    // Verify basic SEO elements
    const metaDescription = await page.locator('meta[name="description"]').getAttribute('content')
    expect(metaDescription).toBeTruthy()
  })
})

test.describe('Sign-up Form Validation @critical', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signup')
  })

  test('should show validation errors for empty form submission', async ({ page }) => {
    // Submit empty form
    await page.click('button[type="submit"]')

    // Should show validation errors
    await expect(page.locator('text=/full name must be at least 2 characters/i')).toBeVisible()
    await expect(page.locator('text=/please enter a valid email/i')).toBeVisible()
    await expect(page.locator('text=/password must be at least 8 characters/i')).toBeVisible()
    await expect(page.locator('text=/you must accept the terms/i')).toBeVisible()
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

  test('should validate password requirements', async ({ page }) => {
    const passwordInput = page.locator('input[name="password"]')
    const submitButton = page.locator('button[type="submit"]')

    // Test short password
    await passwordInput.fill('Short1')
    await submitButton.click()
    await expect(page.locator('text=/at least 8 characters/i')).toBeVisible()

    // Test password without uppercase
    await passwordInput.fill('lowercase123')
    await submitButton.click()
    await expect(page.locator('text=/uppercase letter/i')).toBeVisible()

    // Test password without lowercase
    await passwordInput.fill('UPPERCASE123')
    await submitButton.click()
    await expect(page.locator('text=/lowercase letter/i')).toBeVisible()

    // Test password without number
    await passwordInput.fill('NoNumbers')
    await submitButton.click()
    await expect(page.locator('text=/number/i')).toBeVisible()
  })

  test('should validate password confirmation match', async ({ page }) => {
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'DifferentPass456')

    await page.click('button[type="submit"]')

    await expect(page.locator('text=/passwords don\'t match/i')).toBeVisible()
  })

  test('should require terms acceptance', async ({ page }) => {
    // Fill all fields except terms checkbox
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')

    // Don't check the terms checkbox
    await page.click('button[type="submit"]')

    await expect(page.locator('text=/must accept the terms/i')).toBeVisible()
  })

  test('should validate full name minimum length', async ({ page }) => {
    const fullNameInput = page.locator('input[name="fullName"]')

    // Type single character
    await fullNameInput.fill('A')
    await page.click('button[type="submit"]')

    await expect(page.locator('text=/at least 2 characters/i')).toBeVisible()

    // Type valid name
    await fullNameInput.fill('John Doe')
    await page.click('button[type="submit"]')

    // Should not show length error for name
    await expect(page.locator('text=/at least 2 characters/i')).not.toBeVisible()
  })
})
