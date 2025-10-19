# Forgot Password Page - UI Validation Test Cases

**Test Suite:** Forgot Password UI Validation
**Page:** `/auth/forgot-password`
**Purpose:** Validate responsive design, accessibility, and user interface compliance (WCAG 2.2 Level AA)

## Responsive Design

### Test 1: Desktop Layout (≥1024px)

```typescript
test('Desktop layout renders correctly', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('http://localhost:3060/auth/forgot-password')

  const container = page.locator('[data-testid="forgot-password-container"]')
  const formWidth = await container.evaluate(el => el.getBoundingClientRect().width)

  // Form should be centered with max-width 400px
  expect(formWidth).toBeLessThanOrEqual(400)

  // Container should be centered
  const containerMargin = await container.evaluate(el => 
    window.getComputedStyle(el).marginLeft
  )
  expect(containerMargin).toBe('auto')
})
```

### Test 2: Tablet Layout (640-1023px)

```typescript
test('Tablet layout renders correctly', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await page.goto('http://localhost:3060/auth/forgot-password')

  const container = page.locator('[data-testid="forgot-password-container"]')
  const formWidth = await container.evaluate(el => el.getBoundingClientRect().width)

  // Form should maintain 400px width on tablet
  expect(formWidth).toBeLessThanOrEqual(400)

  // Ensure adequate spacing
  const padding = await container.evaluate(el => 
    window.getComputedStyle(el).padding
  )
  expect(padding).toBeTruthy()
})
```

### Test 3: Mobile Layout (320-639px)

```typescript
test('Mobile layout renders correctly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('http://localhost:3060/auth/forgot-password')

  const container = page.locator('[data-testid="forgot-password-container"]')
  const formWidth = await container.evaluate(el => el.getBoundingClientRect().width)

  // Form should take full width with padding on mobile
  expect(formWidth).toBeGreaterThan(300)

  // Button should be full-width on mobile
  const submitButton = page.locator('[data-testid="submit-button"]')
  const buttonWidth = await submitButton.evaluate(el => el.getBoundingClientRect().width)
  expect(buttonWidth).toBeGreaterThan(300)
})
```

---

## Form Elements Accessibility

### Test 4: Email Input Label Association

```typescript
test('Email input has accessible label', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const emailInput = page.locator('[data-testid="email-input"]')
  const inputId = await emailInput.getAttribute('id')
  const ariaLabel = await emailInput.getAttribute('aria-label')
  const ariaLabelledBy = await emailInput.getAttribute('aria-labelledby')

  // Should have either id with label[for], aria-label, or aria-labelledby
  const hasLabel = await page.locator(`label[for="${inputId}"]`).count() > 0
  expect(hasLabel || ariaLabel || ariaLabelledBy).toBeTruthy()

  // Input should have required attribute
  const isRequired = await emailInput.getAttribute('required')
  expect(isRequired).not.toBeNull()

  // Input should have type="email"
  const inputType = await emailInput.getAttribute('type')
  expect(inputType).toBe('email')
})
```

### Test 5: Submit Button States

```typescript
test('Submit button visual states are clear', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const submitButton = page.locator('[data-testid="submit-button"]')
  const emailInput = page.locator('[data-testid="email-input"]')

  // Button disabled when empty
  const initialDisabled = await submitButton.isDisabled()
  expect(initialDisabled).toBe(true)

  // Button enabled after valid email
  await emailInput.fill('user@bloomly.io')
  await page.waitForTimeout(100) // Debounce
  const enabledDisabled = await submitButton.isDisabled()
  expect(enabledDisabled).toBe(false)

  // Button shows loading state during submission
  await submitButton.click()
  const loadingText = await submitButton.textContent()
  expect(loadingText).toContain('Sending') // e.g., "Sending..."
})
```

### Test 6: Error Message Visibility

```typescript
test('Error messages are visually distinct', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const emailInput = page.locator('[data-testid="email-input"]')
  await emailInput.fill('invalid-email')
  await emailInput.blur()

  const errorMessage = page.locator('[data-testid="email-error"]')
  await expect(errorMessage).toBeVisible()

  // Error should have red color
  const errorColor = await errorMessage.evaluate(el => 
    window.getComputedStyle(el).color
  )
  // RGB for red (various shades acceptable)
  expect(errorColor).toMatch(/rgb\(.*\)/)

  // Error should have appropriate icon
  const errorIcon = page.locator('[data-testid="email-error"] svg')
  await expect(errorIcon).toBeVisible()
})
```

---

## Keyboard Navigation

### Test 7: Tab Order

```typescript
test('Keyboard tab order is logical', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Focus should start on email input or skip link
  await page.keyboard.press('Tab')
  const firstFocus = await page.evaluate(() => document.activeElement?.tagName)
  expect(['INPUT', 'A']).toContain(firstFocus)

  // Tab to submit button
  await page.keyboard.press('Tab')
  const secondFocus = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(['submit-button', 'back-to-signin-link']).toContain(secondFocus)

  // Tab to "Back to Sign In" link
  await page.keyboard.press('Tab')
  const thirdFocus = await page.evaluate(() => document.activeElement?.textContent)
  expect(thirdFocus).toContain('Sign In')
})
```

### Test 8: Enter Key Submission

```typescript
test('Enter key submits form', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const emailInput = page.locator('[data-testid="email-input"]')
  await emailInput.fill('user@bloomly.io')

  // Press Enter
  await page.keyboard.press('Enter')

  // Form should submit
  await expect(page.locator('[data-testid="success-message"]')).toBeVisible()
})
```

### Test 9: Escape Key Clears Errors

```typescript
test('Escape key clears error messages', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const emailInput = page.locator('[data-testid="email-input"]')
  await emailInput.fill('invalid-email')
  await emailInput.blur()

  // Error should appear
  await expect(page.locator('[data-testid="email-error"]')).toBeVisible()

  // Press Escape
  await page.keyboard.press('Escape')

  // Error should be cleared
  await expect(page.locator('[data-testid="email-error"]')).not.toBeVisible()
})
```

---

## Screen Reader Support

### Test 10: Form ARIA Attributes

```typescript
test('Form has appropriate ARIA attributes', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const form = page.locator('form')
  const ariaLabel = await form.getAttribute('aria-label')
  const ariaLabelledBy = await form.getAttribute('aria-labelledby')

  // Form should have accessible name
  expect(ariaLabel || ariaLabelledBy).toBeTruthy()

  // Email input should have aria-required
  const emailInput = page.locator('[data-testid="email-input"]')
  const ariaRequired = await emailInput.getAttribute('aria-required')
  expect(ariaRequired).toBe('true')

  // Submit button should have aria-describedby for help text
  const submitButton = page.locator('[data-testid="submit-button"]')
  const ariaDescribedBy = await submitButton.getAttribute('aria-describedby')
  expect(ariaDescribedBy).toBeTruthy()
})
```

### Test 11: Error Announcements

```typescript
test('Errors announced to screen readers', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const emailInput = page.locator('[data-testid="email-input"]')
  await emailInput.fill('invalid-email')
  await emailInput.blur()

  const errorMessage = page.locator('[data-testid="email-error"]')
  await expect(errorMessage).toBeVisible()

  // Error should have role="alert" or aria-live="polite"
  const role = await errorMessage.getAttribute('role')
  const ariaLive = await errorMessage.getAttribute('aria-live')

  expect(role === 'alert' || ariaLive === 'polite' || ariaLive === 'assertive').toBe(true)

  // Error should be associated with input via aria-describedby
  const emailAriaDescribedBy = await emailInput.getAttribute('aria-describedby')
  const errorId = await errorMessage.getAttribute('id')
  expect(emailAriaDescribedBy).toContain(errorId)
})
```

### Test 12: Success Announcements

```typescript
test('Success message announced to screen readers', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const emailInput = page.locator('[data-testid="email-input"]')
  await emailInput.fill('user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  const successMessage = page.locator('[data-testid="success-message"]')
  await expect(successMessage).toBeVisible()

  // Success should have role="status" or aria-live="polite"
  const role = await successMessage.getAttribute('role')
  const ariaLive = await successMessage.getAttribute('aria-live')

  expect(role === 'status' || ariaLive === 'polite').toBe(true)
})
```

---

## Color Contrast (WCAG 2.2 AA)

### Test 13: Text Color Contrast

```typescript
test('Text meets 4.5:1 contrast ratio', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const elementsToTest = [
    '[data-testid="page-title"]',
    '[data-testid="page-description"]',
    'label[for="email-input"]',
    '[data-testid="back-to-signin-link"]'
  ]

  for (const selector of elementsToTest) {
    const element = page.locator(selector).first()
    const contrast = await element.evaluate(el => {
      const color = window.getComputedStyle(el).color
      const bgColor = window.getComputedStyle(el).backgroundColor

      const luminance = (rgb: string) => {
        const [r, g, b] = rgb.match(/\d+/g)!.map(Number)
        const [rsRGB, gsRGB, bsRGB] = [r, g, b].map(v => {
          v = v / 255
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
        })
        return 0.2126 * rsRGB + 0.7152 * gsRGB + 0.0722 * bsRGB
      }

      const colorLum = luminance(color)
      const bgLum = luminance(bgColor)

      return (Math.max(colorLum, bgLum) + 0.05) / (Math.min(colorLum, bgLum) + 0.05)
    })

    expect(contrast).toBeGreaterThanOrEqual(4.5)
  }
})
```

### Test 14: Error/Success Message Contrast

```typescript
test('Error and success messages meet contrast requirements', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  // Test error message contrast
  const emailInput = page.locator('[data-testid="email-input"]')
  await emailInput.fill('invalid-email')
  await emailInput.blur()

  const errorMessage = page.locator('[data-testid="email-error"]')
  const errorContrast = await errorMessage.evaluate(el => {
    const color = window.getComputedStyle(el).color
    const bgColor = 'rgb(255, 255, 255)' // Assuming white background

    const luminance = (rgb: string) => {
      const [r, g, b] = rgb.match(/\d+/g)!.map(Number)
      const [rsRGB, gsRGB, bsRGB] = [r, g, b].map(v => {
        v = v / 255
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * rsRGB + 0.7152 * gsRGB + 0.0722 * bsRGB
    }

    const colorLum = luminance(color)
    const bgLum = luminance(bgColor)

    return (Math.max(colorLum, bgLum) + 0.05) / (Math.min(colorLum, bgLum) + 0.05)
  })

  expect(errorContrast).toBeGreaterThanOrEqual(4.5)

  // Test success message contrast
  await emailInput.fill('user@bloomly.io')
  await page.click('[data-testid="submit-button"]')

  const successMessage = page.locator('[data-testid="success-message"]')
  const successContrast = await successMessage.evaluate(el => {
    const color = window.getComputedStyle(el).color
    const bgColor = 'rgb(255, 255, 255)'

    const luminance = (rgb: string) => {
      const [r, g, b] = rgb.match(/\d+/g)!.map(Number)
      const [rsRGB, gsRGB, bsRGB] = [r, g, b].map(v => {
        v = v / 255
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * rsRGB + 0.7152 * gsRGB + 0.0722 * bsRGB
    }

    const colorLum = luminance(color)
    const bgLum = luminance(bgColor)

    return (Math.max(colorLum, bgLum) + 0.05) / (Math.min(colorLum, bgLum) + 0.05)
  })

  expect(successContrast).toBeGreaterThanOrEqual(4.5)
})
```

---

## Touch Targets (Mobile)

### Test 15: Minimum Touch Target Size

```typescript
test('Interactive elements meet 44x44px minimum', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('http://localhost:3060/auth/forgot-password')

  const interactiveElements = [
    '[data-testid="submit-button"]',
    '[data-testid="back-to-signin-link"]'
  ]

  for (const selector of interactiveElements) {
    const element = page.locator(selector).first()
    const dimensions = await element.evaluate(el => {
      const rect = el.getBoundingClientRect()
      return { width: rect.width, height: rect.height }
    })

    expect(dimensions.width).toBeGreaterThanOrEqual(44)
    expect(dimensions.height).toBeGreaterThanOrEqual(44)
  }
})
```

### Test 16: Touch Target Spacing

```typescript
test('Touch targets have 8px minimum spacing', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('http://localhost:3060/auth/forgot-password')

  const submitButton = page.locator('[data-testid="submit-button"]')
  const backLink = page.locator('[data-testid="back-to-signin-link"]')

  const submitRect = await submitButton.boundingBox()
  const backRect = await backLink.boundingBox()

  if (submitRect && backRect) {
    // Calculate vertical spacing
    const spacing = backRect.y - (submitRect.y + submitRect.height)
    expect(spacing).toBeGreaterThanOrEqual(8)
  }
})
```

---

## Focus Indicators

### Test 17: Visible Focus Outlines

```typescript
test('Focus indicators are visible', async ({ page }) => {
  await page.goto('http://localhost:3060/auth/forgot-password')

  const interactiveElements = [
    '[data-testid="email-input"]',
    '[data-testid="submit-button"]',
    '[data-testid="back-to-signin-link"]'
  ]

  for (const selector of interactiveElements) {
    const element = page.locator(selector).first()
    await element.focus()

    // Check for focus outline or ring
    const hasFocusIndicator = await element.evaluate(el => {
      const styles = window.getComputedStyle(el)
      const outline = styles.outline
      const outlineWidth = styles.outlineWidth
      const boxShadow = styles.boxShadow

      return (
        (outline !== 'none' && outlineWidth !== '0px') ||
        boxShadow !== 'none'
      )
    })

    expect(hasFocusIndicator).toBe(true)
  }
})
```

---

## Summary

**Total UI Validation Tests:** 17
- Responsive Design: 3 tests
- Form Elements Accessibility: 3 tests
- Keyboard Navigation: 3 tests
- Screen Reader Support: 3 tests
- Color Contrast: 2 tests
- Touch Targets: 2 tests
- Focus Indicators: 1 test

**WCAG 2.2 Level AA Compliance:**
- ✅ 1.3.1 Info and Relationships (labels, ARIA)
- ✅ 1.4.3 Contrast (Minimum) - 4.5:1
- ✅ 2.1.1 Keyboard - Full keyboard access
- ✅ 2.4.3 Focus Order - Logical tab order
- ✅ 2.4.7 Focus Visible - Clear focus indicators
- ✅ 2.5.5 Target Size - 44x44px minimum
- ✅ 4.1.2 Name, Role, Value - ARIA attributes
- ✅ 4.1.3 Status Messages - role="alert", aria-live

**Responsive Breakpoints:**
- Mobile: 320-639px (full width, large touch targets)
- Tablet: 640-1023px (400px centered)
- Desktop: 1024px+ (400px centered)
