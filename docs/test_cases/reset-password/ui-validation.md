# Reset Password Page - UI Validation Test Cases

**Test Suite:** Reset Password UI Validation
**Page:** `/auth/reset-password`
**Purpose:** Validate responsive design, form UI, accessibility (WCAG 2.2 AA)

## Responsive Design Tests

### Test 1: Mobile Layout (320px - 639px)

```typescript
test('Reset password form responsive on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })

  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Form should be full-width on mobile
  const form = page.locator('[data-testid="reset-password-form"]')
  const formWidth = await form.evaluate(el => el.getBoundingClientRect().width)
  
  expect(formWidth).toBeGreaterThan(300) // Near full-width

  // Input fields should be stacked vertically
  const passwordInput = page.locator('[data-testid="new-password-input"]')
  const confirmInput = page.locator('[data-testid="confirm-password-input"]')

  const passwordBox = await passwordInput.boundingBox()
  const confirmBox = await confirmInput.boundingBox()

  expect(confirmBox.y).toBeGreaterThan(passwordBox.y + passwordBox.height)

  // Touch targets should be at least 44x44px
  const submitButton = page.locator('[data-testid="submit-button"]')
  const buttonBox = await submitButton.boundingBox()

  expect(buttonBox.height).toBeGreaterThanOrEqual(44)
})
```

### Test 2: Tablet Layout (640px - 1023px)

```typescript
test('Reset password form responsive on tablet', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })

  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Form container should be centered
  const form = page.locator('[data-testid="reset-password-form"]')
  const formBox = await form.boundingBox()
  const viewportWidth = 768

  const leftMargin = formBox.x
  const rightMargin = viewportWidth - (formBox.x + formBox.width)

  expect(Math.abs(leftMargin - rightMargin)).toBeLessThan(50) // Centered within 50px
})
```

### Test 3: Desktop Layout (1024px+)

```typescript
test('Reset password form responsive on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })

  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Form container should have max-width (not full-width)
  const form = page.locator('[data-testid="reset-password-form"]')
  const formBox = await form.boundingBox()

  expect(formBox.width).toBeLessThan(600) // Constrained width on large screens
})
```

---

## Form Field Validation UI

### Test 4: Password Requirements Displayed

```typescript
test('Password requirements visible to user', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const requirements = page.locator('[data-testid="password-requirements"]')
  await expect(requirements).toBeVisible()

  // All requirements listed
  await expect(requirements).toContainText('8 characters')
  await expect(requirements).toContainText('uppercase')
  await expect(requirements).toContainText('lowercase')
  await expect(requirements).toContainText('number')
  await expect(requirements).toContainText('special character')
})
```

### Test 5: Password Requirements Update as User Types

```typescript
test('Password requirements checked in real-time', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const passwordInput = page.locator('[data-testid="new-password-input"]')
  await passwordInput.focus()

  // Type weak password
  await passwordInput.fill('pass')

  // Some requirements should be unchecked
  const lengthReq = page.locator('[data-testid="requirement-length"]')
  const uppercaseReq = page.locator('[data-testid="requirement-uppercase"]')

  await expect(lengthReq).toHaveClass(/text-red/) // Not met
  await expect(uppercaseReq).toHaveClass(/text-red/) // Not met

  // Type strong password
  await passwordInput.fill('Password123!')

  // All requirements should be checked
  await expect(lengthReq).toHaveClass(/text-green/) // Met
  await expect(uppercaseReq).toHaveClass(/text-green/) // Met
})
```

### Test 6: Password Strength Indicator Styling

```typescript
test('Password strength indicator colors correct', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const passwordInput = page.locator('[data-testid="new-password-input"]')
  const strengthIndicator = page.locator('[data-testid="password-strength"]')

  // Weak - Red
  await passwordInput.fill('Pass1!')
  await expect(strengthIndicator).toContainText('Weak')
  await expect(strengthIndicator).toHaveCSS('color', 'rgb(220, 38, 38)') // red-600

  // Fair - Orange
  await passwordInput.fill('Password1!')
  await expect(strengthIndicator).toContainText('Fair')
  await expect(strengthIndicator).toHaveCSS('color', 'rgb(249, 115, 22)') // orange-600

  // Good - Yellow
  await passwordInput.fill('GoodPassword1!')
  await expect(strengthIndicator).toContainText('Good')
  await expect(strengthIndicator).toHaveCSS('color', 'rgb(234, 179, 8)') // yellow-600

  // Strong - Green
  await passwordInput.fill('VeryStrongPassword123!')
  await expect(strengthIndicator).toContainText('Strong')
  await expect(strengthIndicator).toHaveCSS('color', 'rgb(22, 163, 74)') // green-600
})
```

### Test 7: Password Confirmation Validation UI

```typescript
test('Password confirmation mismatch shown clearly', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'Password123!')
  await page.fill('[data-testid="confirm-password-input"]', 'Password456!')

  // Blur to trigger validation
  await page.locator('[data-testid="confirm-password-input"]').blur()

  // Error message should be visible
  await expect(page.locator('[data-testid="confirm-error"]')).toBeVisible()
  await expect(page.locator('[data-testid="confirm-error"]')).toContainText('Passwords do not match')

  // Input should have error styling
  const confirmInput = page.locator('[data-testid="confirm-password-input"]')
  await expect(confirmInput).toHaveClass(/border-red/)
})
```

---

## Password Visibility Toggle

### Test 8: Password Visibility Toggle Button

```typescript
test('Password visibility toggle works', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const passwordInput = page.locator('[data-testid="new-password-input"]')
  const toggleButton = page.locator('[data-testid="toggle-password-visibility"]')

  await passwordInput.fill('Password123!')

  // Initially type="password"
  expect(await passwordInput.getAttribute('type')).toBe('password')

  // Click toggle
  await toggleButton.click()

  // Should change to type="text"
  expect(await passwordInput.getAttribute('type')).toBe('text')

  // Click again
  await toggleButton.click()

  // Should change back to type="password"
  expect(await passwordInput.getAttribute('type')).toBe('password')
})
```

### Test 9: Toggle Icon Changes

```typescript
test('Password visibility toggle icon changes', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const toggleButton = page.locator('[data-testid="toggle-password-visibility"]')

  // Initially shows "eye" icon (password hidden)
  await expect(toggleButton.locator('[data-icon="eye"]')).toBeVisible()

  // Click to show password
  await toggleButton.click()

  // Should show "eye-slash" icon (password visible)
  await expect(toggleButton.locator('[data-icon="eye-slash"]')).toBeVisible()
})
```

---

## Keyboard Navigation

### Test 10: Tab Navigation

```typescript
test('Tab key navigates through form fields', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  // Tab through form
  await page.keyboard.press('Tab') // Focus new password input
  await expect(page.locator('[data-testid="new-password-input"]')).toBeFocused()

  await page.keyboard.press('Tab') // Focus toggle button
  await expect(page.locator('[data-testid="toggle-password-visibility"]')).toBeFocused()

  await page.keyboard.press('Tab') // Focus confirm password input
  await expect(page.locator('[data-testid="confirm-password-input"]')).toBeFocused()

  await page.keyboard.press('Tab') // Focus confirm toggle button
  
  await page.keyboard.press('Tab') // Focus submit button
  await expect(page.locator('[data-testid="submit-button"]')).toBeFocused()
})
```

### Test 11: Enter Key Submits Form

```typescript
test('Enter key submits form', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'Password123!')
  await page.fill('[data-testid="confirm-password-input"]', 'Password123!')

  // Press Enter
  await page.keyboard.press('Enter')

  // Should submit form
  await page.waitForURL('http://localhost:3060/dashboard')
})
```

### Test 12: Escape Key Clears Focused Field

```typescript
test('Escape key clears focused field', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const passwordInput = page.locator('[data-testid="new-password-input"]')
  
  await passwordInput.fill('Password123!')
  await passwordInput.focus()

  // Press Escape
  await page.keyboard.press('Escape')

  // Field should be cleared
  expect(await passwordInput.inputValue()).toBe('')
})
```

---

## Screen Reader Support

### Test 13: Form Fields Have ARIA Labels

```typescript
test('Form fields have proper ARIA labels', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const passwordInput = page.locator('[data-testid="new-password-input"]')
  const confirmInput = page.locator('[data-testid="confirm-password-input"]')

  expect(await passwordInput.getAttribute('aria-label')).toContain('New password')
  expect(await confirmInput.getAttribute('aria-label')).toContain('Confirm password')

  // Password requirements should have aria-describedby
  expect(await passwordInput.getAttribute('aria-describedby')).toContain('password-requirements')
})
```

### Test 14: Error Messages Announced

```typescript
test('Error messages have role="alert"', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'weak')
  await page.fill('[data-testid="confirm-password-input"]', 'weak')
  await page.click('[data-testid="submit-button"]')

  // Error message should have role="alert" for screen readers
  const errorAlert = page.locator('[role="alert"]')
  await expect(errorAlert).toBeVisible()
  expect(await errorAlert.getAttribute('aria-live')).toBe('assertive')
})
```

### Test 15: Submit Button ARIA States

```typescript
test('Submit button has proper ARIA states', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const submitButton = page.locator('[data-testid="submit-button"]')

  // Initially enabled
  expect(await submitButton.getAttribute('aria-disabled')).toBe('false')

  // Fill form and submit
  await page.fill('[data-testid="new-password-input"]', 'Password123!')
  await page.fill('[data-testid="confirm-password-input"]', 'Password123!')
  await submitButton.click()

  // During submission, should be disabled with aria-busy
  expect(await submitButton.getAttribute('aria-disabled')).toBe('true')
  expect(await submitButton.getAttribute('aria-busy')).toBe('true')
})
```

---

## Color Contrast

### Test 16: Text Meets 4.5:1 Contrast Ratio

```typescript
test('Text meets WCAG 2.2 AA contrast requirements', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const elementsToTest = [
    '[data-testid="page-title"]',
    '[data-testid="page-description"]',
    'label[for="new-password-input"]',
    'label[for="confirm-password-input"]',
    '[data-testid="password-requirements"]'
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

### Test 17: Error Messages Meet 3:1 Contrast Ratio

```typescript
test('Error messages meet 3:1 contrast ratio', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  await page.fill('[data-testid="new-password-input"]', 'weak')
  await page.fill('[data-testid="confirm-password-input"]', 'different')
  await page.click('[data-testid="submit-button"]')

  const errorMessage = page.locator('[data-testid="password-error"]')
  await expect(errorMessage).toBeVisible()

  const contrast = await errorMessage.evaluate(el => {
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

  expect(contrast).toBeGreaterThanOrEqual(3) // WCAG AA Large Text
})
```

---

## Touch Targets

### Test 18: Touch Targets Meet 44x44px Minimum

```typescript
test('Interactive elements at least 44x44px', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const interactiveElements = [
    '[data-testid="toggle-password-visibility"]',
    '[data-testid="submit-button"]',
    'a:has-text("Back to Sign In")'
  ]

  for (const selector of interactiveElements) {
    const element = page.locator(selector)
    const box = await element.boundingBox()

    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
  }
})
```

---

## Focus States

### Test 19: Focus Visible on All Interactive Elements

```typescript
test('Focus visible on all interactive elements', async ({ page }) => {
  const token = await generateValidResetToken('user@bloomly.io')
  await page.goto(`http://localhost:3060/auth/reset-password?token=${token}&type=recovery`)

  const interactiveElements = [
    '[data-testid="new-password-input"]',
    '[data-testid="toggle-password-visibility"]',
    '[data-testid="confirm-password-input"]',
    '[data-testid="submit-button"]'
  ]

  for (const selector of interactiveElements) {
    const element = page.locator(selector)
    await element.focus()

    // Check for focus ring
    const outline = await element.evaluate(el => {
      const styles = window.getComputedStyle(el)
      return {
        outline: styles.outline,
        outlineWidth: styles.outlineWidth,
        outlineColor: styles.outlineColor,
        boxShadow: styles.boxShadow
      }
    })

    // Should have visible focus indicator (outline or box-shadow)
    const hasFocusIndicator = 
      outline.outlineWidth !== '0px' || 
      outline.boxShadow !== 'none'

    expect(hasFocusIndicator).toBe(true)
  }
})
```

---

## Summary

**Total UI Validation Tests:** 19

**Test Categories:**
- ✅ Responsive Design: 3 tests (mobile, tablet, desktop)
- ✅ Form Validation UI: 4 tests (requirements, strength indicator, confirmation)
- ✅ Password Visibility: 2 tests (toggle functionality, icon changes)
- ✅ Keyboard Navigation: 3 tests (Tab, Enter, Escape)
- ✅ Screen Reader Support: 3 tests (ARIA labels, error announcements, button states)
- ✅ Color Contrast: 2 tests (text 4.5:1, errors 3:1)
- ✅ Touch Targets: 1 test (44x44px minimum)
- ✅ Focus States: 1 test (visible focus indicators)

**WCAG 2.2 AA Compliance:**
- ✅ Color Contrast: Text 4.5:1, UI Components 3:1
- ✅ Touch Targets: Minimum 44x44px
- ✅ Keyboard Navigation: All interactive elements accessible
- ✅ Screen Reader Support: ARIA labels, roles, live regions
- ✅ Focus Visible: All interactive elements have focus indicators
- ✅ Error Identification: Clear error messages with role="alert"

**Responsive Breakpoints:**
- Mobile: 320px - 639px (full-width form)
- Tablet: 640px - 1023px (centered form)
- Desktop: 1024px+ (max-width constrained)

**Password Strength Colors:**
- Weak: Red (rgb(220, 38, 38))
- Fair: Orange (rgb(249, 115, 22))
- Good: Yellow (rgb(234, 179, 8))
- Strong: Green (rgb(22, 163, 74))
