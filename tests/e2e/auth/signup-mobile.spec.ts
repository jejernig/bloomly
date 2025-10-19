/**
 * T045: Sign-up mobile E2E test
 * Tags: @mobile
 * Covers: FR-071 (mobile-first design, 320px-2560px)
 */

import { test as base, expect, devices } from '@playwright/test'

type UseOptions = Parameters<typeof base.use>[0]

const createDeviceTest = (useOptions: UseOptions) => {
  const scoped = base.extend({})
  scoped.use(useOptions)
  return scoped
}

const pixelTest = createDeviceTest({ ...devices['Pixel 5'] })
const iphoneTest = createDeviceTest({ ...devices['iPhone 12'] })
const tabletTest = createDeviceTest({ ...devices['iPad Pro'] })
const smallScreenTest = createDeviceTest({ viewport: { width: 320, height: 568 } })

pixelTest.describe('Sign-up Mobile @mobile', () => {
  pixelTest('should render properly on Pixel 5 viewport (393x851)', async ({ page }) => {
    await page.goto('/auth/signup')

    // Page should be visible without horizontal scrolling
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    const viewportWidth = page.viewportSize()?.width || 0
    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth)

    // All form elements should be visible
    await expect(page.locator('input[name="fullName"]')).toBeVisible()
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('input[name="password"]')).toBeVisible()
    await expect(page.locator('input[name="confirmPassword"]')).toBeVisible()
    await expect(page.locator('button[type="submit"]')).toBeVisible()
  })

  pixelTest('should have touch targets at least 44x44px', async ({ page }) => {
    await page.goto('/auth/signup')

    // Check all interactive elements for minimum touch target size
    const interactiveSelectors = [
      'button[type="submit"]',
      'button:has-text("Sign up with Google")',
      'input[type="checkbox"]',
      'a[href="/terms"]',
      'a[href="/privacy"]',
      'button[type="button"]', // Password visibility toggle
    ]

    for (const selector of interactiveSelectors) {
      const elements = page.locator(selector)
      const count = await elements.count()

      for (let i = 0; i < count; i++) {
        const element = elements.nth(i)
        if (await element.isVisible()) {
          const box = await element.boundingBox()
          if (box) {
            // Touch targets should be at least 44x44px (WCAG guideline)
            expect(box.width).toBeGreaterThanOrEqual(44)
            expect(box.height).toBeGreaterThanOrEqual(44)
          }
        }
      }
    }
  })

  pixelTest('should support touch gestures for form interaction', async ({ page }) => {
    await page.goto('/auth/signup')

    // Tap on full name input
    await page.locator('input[name="fullName"]').tap()
    await page.keyboard.type('Test User')

    // Tap on email input
    await page.locator('input[type="email"]').tap()
    await page.keyboard.type(`test${Date.now()}@example.com`)

    // Tap on password input
    await page.locator('input[name="password"]').tap()
    await page.keyboard.type('ValidPass123')

    // Tap on confirm password input
    await page.locator('input[name="confirmPassword"]').tap()
    await page.keyboard.type('ValidPass123')

    // Tap on terms checkbox
    await page.locator('input[type="checkbox"]').tap()

    // Verify checkbox is checked
    await expect(page.locator('input[type="checkbox"]')).toBeChecked()

    // Tap submit button
    await page.locator('button[type="submit"]').tap()

    // Should redirect on success
    await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 15000 })
  })

  pixelTest('should have proper mobile keyboard types', async ({ page }) => {
    await page.goto('/auth/signup')

    // Email input should trigger email keyboard
    const emailInput = page.locator('input[type="email"]')
    await expect(emailInput).toHaveAttribute('type', 'email')
    await expect(emailInput).toHaveAttribute('autocomplete', /email/)

    // Full name should have proper autocomplete
    const fullNameInput = page.locator('input[name="fullName"]')
    const autocomplete = await fullNameInput.getAttribute('autocomplete')
    expect(autocomplete).toMatch(/name/)

    // Password inputs should have secure text entry
    const passwordInput = page.locator('input[name="password"]')
    await expect(passwordInput).toHaveAttribute('type', 'password')
  })

  pixelTest('should handle mobile viewport rotation', async ({ page }) => {
    await page.goto('/auth/signup')

    // Portrait mode (default)
    await page.setViewportSize({ width: 393, height: 851 })
    await expect(page.locator('form')).toBeVisible()

    // Landscape mode
    await page.setViewportSize({ width: 851, height: 393 })
    await expect(page.locator('form')).toBeVisible()

    // All fields should still be accessible
    await expect(page.locator('input[name="fullName"]')).toBeVisible()
    await expect(page.locator('button[type="submit"]')).toBeVisible()
  })
})

iphoneTest.describe('Sign-up Mobile - iPhone 12 @mobile', () => {
  iphoneTest('should render properly on iPhone 12 viewport (390x844)', async ({ page }) => {
    await page.goto('/auth/signup')

    // Page should be visible without horizontal scrolling
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth)
    const viewportWidth = page.viewportSize()?.width || 0
    expect(bodyWidth).toBeLessThanOrEqual(viewportWidth)

    // Form should be usable
    await expect(page.locator('form')).toBeVisible()
  })

  iphoneTest('should support iOS-specific touch behaviors', async ({ page }) => {
    await page.goto('/auth/signup')

    // Test tap and hold
    const fullNameInput = page.locator('input[name="fullName"]')
    await fullNameInput.tap()
    await page.keyboard.type('Test User')

    // Verify input received text
    await expect(fullNameInput).toHaveValue('Test User')

    // Test double tap to select
    await fullNameInput.dblclick()

    // Should be able to continue typing after double tap
    await page.keyboard.type(' Updated')
  })

  iphoneTest('should handle Safari-specific form behaviors', async ({ page }) => {
    await page.goto('/auth/signup')

    // iOS Safari zooms on inputs <16px, verify no zoom occurs
    const emailInput = page.locator('input[type="email"]')
    await emailInput.tap()

    // Get font size
    const fontSize = await emailInput.evaluate((el) => {
      return window.getComputedStyle(el).fontSize
    })

    const fontSizeNum = parseInt(fontSize)
    expect(fontSizeNum).toBeGreaterThanOrEqual(16)
  })

  iphoneTest('should handle iOS safe area insets', async ({ page }) => {
    await page.goto('/auth/signup')

    // Check if content respects safe areas (notch, home indicator)
    const hasSafeAreaPadding = await page.evaluate(() => {
      const body = document.body
      const styles = window.getComputedStyle(body)
      const paddingTop = styles.paddingTop
      const paddingBottom = styles.paddingBottom

      // Should have some padding to avoid notch/home indicator
      return parseInt(paddingTop) > 0 || parseInt(paddingBottom) > 0
    })

    expect(hasSafeAreaPadding).toBe(true)
  })
})

smallScreenTest.describe('Sign-up Mobile - Small Screen @mobile', () => {
  smallScreenTest('should be usable on smallest supported viewport (320px)', async ({ page }) => {
    await page.goto('/auth/signup')

    // All essential elements should be visible
    await expect(page.locator('input[name="fullName"]')).toBeVisible()
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('input[name="password"]')).toBeVisible()
    await expect(page.locator('button[type="submit"]')).toBeVisible()

    // Should be able to complete form
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', `test${Date.now()}@example.com`)
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')
    await page.check('input[type="checkbox"]')
    await page.click('button[type="submit"]')

    await expect(page).toHaveURL(/\/auth\/signin/, { timeout: 15000 })
  })

  smallScreenTest('should handle text overflow on small screens', async ({ page }) => {
    await page.goto('/auth/signup')

    // Check that long text doesn't cause horizontal overflow
    const elements = page.locator('label, p, span, a')
    const count = await elements.count()

    for (let i = 0; i < count; i++) {
      const element = elements.nth(i)
      if (await element.isVisible()) {
        const box = await element.boundingBox()
        const viewportWidth = page.viewportSize()?.width || 0

        if (box) {
          expect(box.x + box.width).toBeLessThanOrEqual(viewportWidth + 5) // 5px tolerance
        }
      }
    }
  })
})

tabletTest.describe('Sign-up Mobile - Tablet @mobile', () => {
  tabletTest('should render properly on iPad Pro (1024x1366)', async ({ page }) => {
    await page.goto('/auth/signup')

    // Should have tablet-optimized layout
    await expect(page.locator('form')).toBeVisible()

    // Form should be centered or properly laid out
    const form = page.locator('form')
    const box = await form.boundingBox()
    const viewportWidth = page.viewportSize()?.width || 0

    if (box) {
      // Form should not span entire width on tablet
      expect(box.width).toBeLessThan(viewportWidth)
    }
  })

  tabletTest('should support both touch and pointer interactions', async ({ page }) => {
    await page.goto('/auth/signup')

    // Test hover states (simulate pointer)
    const submitButton = page.locator('button[type="submit"]')
    await submitButton.hover()

    // Test tap (touch interaction)
    await page.locator('input[name="fullName"]').tap()
    await page.keyboard.type('Test User')

    // Both should work seamlessly
    await expect(page.locator('input[name="fullName"]')).toHaveValue('Test User')
  })
})

pixelTest.describe('Sign-up Mobile - Performance @mobile', () => {
  pixelTest('should load page in under 2 seconds on mobile', async ({ page }) => {
    const startTime = Date.now()
    await page.goto('/auth/signup')

    // Wait for form to be interactive
    await page.waitForLoadState('networkidle')
    const loadTime = Date.now() - startTime

    // Should load in under 2 seconds
    expect(loadTime).toBeLessThan(2000)
  })

  pixelTest('should have responsive touch interactions (<100ms)', async ({ page }) => {
    await page.goto('/auth/signup')

    const input = page.locator('input[name="fullName"]')

    const startTime = Date.now()
    await input.tap()
    await input.focus()
    const responseTime = Date.now() - startTime

    // Touch response should be under 100ms
    expect(responseTime).toBeLessThan(100)
  })

  pixelTest('should handle rapid touch inputs without lag', async ({ page }) => {
    await page.goto('/auth/signup')

    // Rapid taps on different inputs
    await page.locator('input[name="fullName"]').tap()
    await page.locator('input[type="email"]').tap()
    await page.locator('input[name="password"]').tap()
    await page.locator('input[name="confirmPassword"]').tap()

    // All taps should be registered
    const focusedElement = await page.evaluate(() => document.activeElement?.getAttribute('name'))
    expect(focusedElement).toBeTruthy()
  })
})

pixelTest.describe('Sign-up Mobile - Orientation Changes @mobile', () => {
  pixelTest('should maintain form state during orientation change', async ({ page }) => {
    await page.goto('/auth/signup')

    // Fill form in portrait
    await page.fill('input[name="fullName"]', 'Test User')
    await page.fill('input[type="email"]', 'test@example.com')

    // Rotate to landscape
    await page.setViewportSize({ width: 851, height: 393 })

    // Form values should persist
    await expect(page.locator('input[name="fullName"]')).toHaveValue('Test User')
    await expect(page.locator('input[type="email"]')).toHaveValue('test@example.com')

    // Continue filling form
    await page.fill('input[name="password"]', 'ValidPass123')
    await page.fill('input[name="confirmPassword"]', 'ValidPass123')

    // Rotate back to portrait
    await page.setViewportSize({ width: 393, height: 851 })

    // All values should still be present
   await expect(page.locator('input[name="fullName"]')).toHaveValue('Test User')
   await expect(page.locator('input[name="password"]')).toHaveValue('ValidPass123')
  })
})
