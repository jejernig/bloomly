/**
 * T044: Sign-up accessibility E2E test
 * Tags: @a11y
 * Covers: FR-069 (semantic HTML), FR-070 (keyboard nav), FR-072 (WCAG 2.2 AA)
 */

import { test, expect } from '@playwright/test'
import { injectAxe, checkA11y } from 'axe-playwright'

test.describe('Sign-up Accessibility @a11y', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/auth/signup')
    await injectAxe(page)
  })

  test('should have no WCAG 2.2 Level AA violations', async ({ page }) => {
    // Run comprehensive accessibility check
    await checkA11y(page, undefined, {
      detailedReport: true,
      detailedReportOptions: {
        html: true,
      },
    })
  })

  test('should have proper semantic HTML structure', async ({ page }) => {
    // Check for main landmark
    const main = page.locator('main')
    await expect(main).toBeVisible()

    // Check for form element
    const form = page.locator('form')
    await expect(form).toBeVisible()

    // Check for proper heading hierarchy
    const heading = page.locator('h1, h2').first()
    await expect(heading).toBeVisible()

    const headingText = await heading.textContent()
    expect(headingText?.toLowerCase()).toMatch(/sign.?up|create.?account/i)
  })

  test('should have proper ARIA labels for all form inputs', async ({ page }) => {
    // Full name input
    const fullNameInput = page.locator('input[name="fullName"]')
    const fullNameLabel = await fullNameInput.getAttribute('aria-label')
    const fullNameId = await fullNameInput.getAttribute('id')
    const hasFullNameLabel = fullNameLabel || await page.locator(`label[for="${fullNameId}"]`).isVisible()
    expect(hasFullNameLabel).toBeTruthy()

    // Email input
    const emailInput = page.locator('input[type="email"]')
    const emailLabel = await emailInput.getAttribute('aria-label')
    const emailId = await emailInput.getAttribute('id')
    const hasEmailLabel = emailLabel || await page.locator(`label[for="${emailId}"]`).isVisible()
    expect(hasEmailLabel).toBeTruthy()

    // Password input
    const passwordInput = page.locator('input[name="password"]')
    const passwordLabel = await passwordInput.getAttribute('aria-label')
    const passwordId = await passwordInput.getAttribute('id')
    const hasPasswordLabel = passwordLabel || await page.locator(`label[for="${passwordId}"]`).isVisible()
    expect(hasPasswordLabel).toBeTruthy()

    // Confirm password input
    const confirmInput = page.locator('input[name="confirmPassword"]')
    const confirmLabel = await confirmInput.getAttribute('aria-label')
    const confirmId = await confirmInput.getAttribute('id')
    const hasConfirmLabel = confirmLabel || await page.locator(`label[for="${confirmId}"]`).isVisible()
    expect(hasConfirmLabel).toBeTruthy()

    // Terms checkbox
    const termsCheckbox = page.locator('input[type="checkbox"]')
    const termsLabel = await termsCheckbox.getAttribute('aria-label')
    const termsId = await termsCheckbox.getAttribute('id')
    const hasTermsLabel = termsLabel || await page.locator(`label[for="${termsId}"]`).isVisible()
    expect(hasTermsLabel).toBeTruthy()
  })

  test('should support complete keyboard-only navigation', async ({ page }) => {
    // Start at the top of the page
    await page.keyboard.press('Tab')

    // Should focus on first interactive element (Skip to main content or first input)
    const firstFocused = await page.evaluate(() => document.activeElement?.tagName)
    expect(['INPUT', 'A', 'BUTTON']).toContain(firstFocused)

    // Tab through all form fields in order
    await page.keyboard.press('Tab') // Full name or email
    await page.keyboard.press('Tab') // Email or password
    await page.keyboard.press('Tab') // Password or confirm
    await page.keyboard.press('Tab') // Confirm or terms
    await page.keyboard.press('Tab') // Terms or submit

    // Should be able to focus on submit button
    const submitButtonFocused = await page.evaluate(() => {
      const activeEl = document.activeElement
      return activeEl?.getAttribute('type') === 'submit' || activeEl?.textContent?.includes('Create Account')
    })
    expect(submitButtonFocused).toBeTruthy()
  })

  test('should allow form submission via Enter key', async ({ page }) => {
    // Fill form using keyboard only
    await page.keyboard.press('Tab')
    await page.keyboard.type('Test User')

    await page.keyboard.press('Tab')
    await page.keyboard.type(`test${Date.now()}@example.com`)

    await page.keyboard.press('Tab')
    await page.keyboard.type('ValidPass123')

    await page.keyboard.press('Tab')
    await page.keyboard.type('ValidPass123')

    await page.keyboard.press('Tab')
    await page.keyboard.press('Space') // Check terms

    // Submit with Enter key
    await page.keyboard.press('Enter')

    // Should submit and redirect
    await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 15000 })
  })

  test('should announce validation errors to screen readers', async ({ page }) => {
    // Submit empty form
    await page.click('button[type="submit"]')

    // Check for ARIA live regions or role="alert"
    const alerts = page.locator('[role="alert"], [aria-live="polite"], [aria-live="assertive"]')
    await expect(alerts.first()).toBeVisible()

    // Errors should be programmatically associated with inputs
    const emailError = page.locator('text=/valid email/i')
    if (await emailError.isVisible()) {
      // Check if error has proper ARIA attributes
      const errorId = await emailError.getAttribute('id')
      if (errorId) {
        const emailInput = page.locator('input[type="email"]')
        const describedBy = await emailInput.getAttribute('aria-describedby')
        expect(describedBy).toContain(errorId)
      }
    }
  })

  test('should have visible focus indicators on all interactive elements', async ({ page }) => {
    const interactiveElements = [
      'input[name="fullName"]',
      'input[type="email"]',
      'input[name="password"]',
      'input[name="confirmPassword"]',
      'input[type="checkbox"]',
      'button[type="submit"]',
      'a[href="/terms"]',
      'a[href="/privacy"]',
      'button:has-text("Sign up with Google")',
    ]

    for (const selector of interactiveElements) {
      const element = page.locator(selector).first()
      if (await element.isVisible()) {
        await element.focus()

        // Check for visible outline or custom focus styles
        const hasFocusStyle = await element.evaluate((el) => {
          const styles = window.getComputedStyle(el)
          const outline = styles.outline
          const boxShadow = styles.boxShadow

          return outline !== 'none' || boxShadow !== 'none'
        })

        expect(hasFocusStyle).toBe(true)
      }
    }
  })

  test('should have sufficient color contrast for text', async ({ page }) => {
    // Run axe check specifically for color contrast
    await checkA11y(page, undefined, {
      rules: {
        'color-contrast': { enabled: true },
      },
    })
  })

  test('should have proper button states announced', async ({ page }) => {
    const submitButton = page.locator('button[type="submit"]')

    // Initial state
    const initialAriaDisabled = await submitButton.getAttribute('aria-disabled')
    expect(initialAriaDisabled).toBeFalsy()

    // Fill form
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', `test${Date.now()}@example.com`)
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')
    await page.check('input[type="checkbox"]')

    // Submit
    await submitButton.click()

    // Button should be disabled during submission
    const isDisabled = await submitButton.isDisabled()
    const ariaDisabled = await submitButton.getAttribute('aria-disabled')

    expect(isDisabled || ariaDisabled === 'true').toBe(true)
  })

  test('should support password visibility toggle via keyboard', async ({ page }) => {
    const passwordInput = page.locator('input[name="password"]')
    await passwordInput.fill('TestPassword123')

    // Find toggle button
    const toggleButton = page.locator('button[type="button"]').filter({
      has: page.locator('svg, [class*="eye"]')
    }).first()

    // Focus on toggle button
    await toggleButton.focus()

    // Activate with Space or Enter
    await page.keyboard.press('Space')

    // Password should be visible
    await expect(passwordInput).toHaveAttribute('type', 'text')

    // Toggle back
    await page.keyboard.press('Space')
    await expect(passwordInput).toHaveAttribute('type', 'password')
  })

  test('should have descriptive link text', async ({ page }) => {
    // Check Terms of Service link
    const termsLink = page.locator('a[href="/terms"]')
    const termsText = await termsLink.textContent()
    expect(termsText?.trim().length).toBeGreaterThan(0)
    expect(termsText?.toLowerCase()).toMatch(/terms/i)

    // Check Privacy Policy link
    const privacyLink = page.locator('a[href="/privacy"]')
    const privacyText = await privacyLink.textContent()
    expect(privacyText?.trim().length).toBeGreaterThan(0)
    expect(privacyText?.toLowerCase()).toMatch(/privacy/i)

    // Check sign-in link
    const signinLink = page.locator('text=/already have an account|sign in/i')
    const signinText = await signinLink.textContent()
    expect(signinText?.trim().length).toBeGreaterThan(0)
  })

  test('should not have any automatically moving or flashing content', async ({ page }) => {
    // Check for animations or transitions that could cause issues
    const hasAutoPlayingAnimations = await page.evaluate(() => {
      const allElements = document.querySelectorAll('*')
      for (const el of allElements) {
        const styles = window.getComputedStyle(el)
        const animation = styles.animation

        // Check for infinite animations
        if (animation.includes('infinite')) {
          return true
        }
      }
      return false
    })

    // No infinite animations should be present on sign-up page
    expect(hasAutoPlayingAnimations).toBe(false)
  })

  test('should have proper form validation summary', async ({ page }) => {
    // Submit form with multiple errors
    await page.click('button[type="submit"]')

    // Should have a way to announce multiple errors
    // Either via aria-live region or error summary
    const errorRegions = page.locator('[role="alert"], [aria-live]')
    const errorCount = await errorRegions.count()
    expect(errorCount).toBeGreaterThan(0)
  })

  test('should support screen reader landmarks', async ({ page }) => {
    // Check for proper landmark regions
    const landmarks = await page.evaluate(() => {
      const roles = ['main', 'navigation', 'form', 'banner', 'contentinfo']
      const found: string[] = []

      roles.forEach(role => {
        const elements = document.querySelectorAll(`[role="${role}"], ${role}`)
        if (elements.length > 0) {
          found.push(role)
        }
      })

      return found
    })

    // At minimum, should have main or form
    expect(landmarks.length).toBeGreaterThan(0)
  })

  test('should have proper input types for mobile keyboards', async ({ page }) => {
    // Email input should have type="email"
    const emailInput = page.locator('input[type="email"]')
    await expect(emailInput).toBeVisible()

    // Password inputs should have type="password"
    const passwordInputs = page.locator('input[type="password"]')
    const passwordCount = await passwordInputs.count()
    expect(passwordCount).toBeGreaterThanOrEqual(1)
  })

  test('should announce password strength to screen readers', async ({ page }) => {
    const passwordInput = page.locator('input[name="password"]')

    await passwordInput.fill('weak')

    // Password strength indicator should be announced
    const strengthIndicator = page.locator('text=/password strength/i')
    await expect(strengthIndicator).toBeVisible()

    // Should have aria-live or role="status"
    const hasAnnouncement = await page.locator('[aria-live], [role="status"]').count()
    expect(hasAnnouncement).toBeGreaterThan(0)
  })
})
