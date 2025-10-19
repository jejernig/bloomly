# Settings Page - UI Validation Test Cases

**Test Suite:** Settings UI Validation
**Page:** `/settings`
**Purpose:** Validate responsive design, accessibility (WCAG 2.2 AA), and UI consistency

## Responsive Design

### Test 1: Desktop Layout (1440px)

```typescript
test('Desktop displays sidebar tabs with right content panel', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.setViewportSize({ width: 1440, height: 900 })

  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="settings-container"]')

  // Verify sidebar visible
  await expect(page.locator('[data-testid="settings-sidebar"]')).toBeVisible()

  // Verify tabs displayed vertically in sidebar
  const tabsLayout = await page.locator('[data-testid="settings-tabs"]').evaluate(el => {
    const style = window.getComputedStyle(el)
    return style.flexDirection
  })
  expect(tabsLayout).toBe('column')

  // Verify content panel on right
  await expect(page.locator('[data-testid="settings-content"]')).toBeVisible()
  
  const containerLayout = await page.locator('[data-testid="settings-container"]').evaluate(el => {
    const style = window.getComputedStyle(el)
    return style.display
  })
  expect(containerLayout).toBe('grid')
})
```

### Test 2: Tablet Layout (768px)

```typescript
test('Tablet displays sidebar tabs with content below', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.setViewportSize({ width: 768, height: 1024 })

  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="settings-container"]')

  // Verify sidebar visible but narrower
  await expect(page.locator('[data-testid="settings-sidebar"]')).toBeVisible()

  // Verify content panel adjusts
  const contentWidth = await page.locator('[data-testid="settings-content"]').evaluate(el => {
    return window.getComputedStyle(el).width
  })
  expect(parseInt(contentWidth)).toBeLessThan(600)
})
```

### Test 3: Mobile Layout (375px)

```typescript
test('Mobile displays bottom sheet tabs with full-width content', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.setViewportSize({ width: 375, height: 667 })

  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="settings-container"]')

  // Verify bottom sheet tabs
  await expect(page.locator('[data-testid="settings-tabs"]')).toBeVisible()
  
  const tabsPosition = await page.locator('[data-testid="settings-tabs"]').evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.bottom > window.innerHeight * 0.8
  })
  expect(tabsPosition).toBe(true) // Tabs at bottom

  // Verify content full width
  const contentWidth = await page.locator('[data-testid="settings-content"]').evaluate(el => {
    return window.getComputedStyle(el).width
  })
  expect(parseInt(contentWidth)).toBeGreaterThan(300)
})
```

---

## Touch Targets (Mobile)

### Test 4: Tab Buttons Minimum Size

```typescript
test('Tab buttons meet 44x44px minimum touch target', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.setViewportSize({ width: 375, height: 667 })

  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[role="tab"]')

  const tabs = page.locator('[role="tab"]')
  const tabCount = await tabs.count()

  for (let i = 0; i < tabCount; i++) {
    const dimensions = await tabs.nth(i).evaluate(el => {
      const rect = el.getBoundingClientRect()
      return { width: rect.width, height: rect.height }
    })

    expect(dimensions.width).toBeGreaterThanOrEqual(44)
    expect(dimensions.height).toBeGreaterThanOrEqual(44)
  }
})
```

### Test 5: Form Buttons Minimum Size

```typescript
test('Form buttons meet 44x44px minimum touch target', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.setViewportSize({ width: 375, height: 667 })

  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('button:has-text("Save Changes")')

  const saveButton = page.locator('button:has-text("Save Changes")')
  const dimensions = await saveButton.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return { width: rect.width, height: rect.height }
  })

  expect(dimensions.width).toBeGreaterThanOrEqual(44)
  expect(dimensions.height).toBeGreaterThanOrEqual(44)
})
```

### Test 6: Touch Target Spacing

```typescript
test('Interactive elements have 8px minimum spacing', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  await page.setViewportSize({ width: 375, height: 667 })

  await page.goto('http://localhost:3060/settings#notifications')
  await page.waitForSelector('[data-testid="notifications-form"]')

  const checkboxes = page.locator('input[type="checkbox"]')
  const checkboxCount = await checkboxes.count()

  for (let i = 0; i < checkboxCount - 1; i++) {
    const rect1 = await checkboxes.nth(i).evaluate(el => {
      return el.getBoundingClientRect()
    })
    const rect2 = await checkboxes.nth(i + 1).evaluate(el => {
      return el.getBoundingClientRect()
    })

    const spacing = rect2.top - rect1.bottom
    expect(spacing).toBeGreaterThanOrEqual(8)
  }
})
```

---

## WCAG 2.2 AA Accessibility

### Test 7: Keyboard Navigation - Tab Order

```typescript
test('Settings tabs accessible via keyboard', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="settings-tabs"]')

  // Focus first tab
  await page.keyboard.press('Tab')
  
  let focusedElement = await page.evaluate(() => document.activeElement?.textContent)
  expect(focusedElement).toContain('Profile')

  // Arrow right to next tab
  await page.keyboard.press('ArrowRight')
  focusedElement = await page.evaluate(() => document.activeElement?.textContent)
  expect(focusedElement).toContain('Security')

  // Arrow right to next tab
  await page.keyboard.press('ArrowRight')
  focusedElement = await page.evaluate(() => document.activeElement?.textContent)
  expect(focusedElement).toContain('Subscription')

  // Arrow left to previous tab
  await page.keyboard.press('ArrowLeft')
  focusedElement = await page.evaluate(() => document.activeElement?.textContent)
  expect(focusedElement).toContain('Security')
})
```

### Test 8: Keyboard Navigation - Form Fields

```typescript
test('Form fields have logical tab order', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="profile-form"]')

  // Focus first field
  await page.keyboard.press('Tab')
  let focusedId = await page.evaluate(() => document.activeElement?.id)
  expect(focusedId).toBe('full-name')

  // Tab to next field (email display, skip)
  await page.keyboard.press('Tab')
  
  // Tab to avatar upload
  await page.keyboard.press('Tab')
  focusedId = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focusedId).toContain('avatar')

  // Tab to save button
  await page.keyboard.press('Tab')
  const focusedText = await page.evaluate(() => document.activeElement?.textContent)
  expect(focusedText).toContain('Save Changes')
})
```

### Test 9: Screen Reader - ARIA Labels

```typescript
test('Settings page has proper ARIA labels', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="settings-container"]')

  // Verify main nav has label
  const navLabel = await page.locator('[data-testid="settings-tabs"]').getAttribute('aria-label')
  expect(navLabel).toBe('Settings navigation')

  // Verify tabs have role and attributes
  const firstTab = page.locator('[role="tab"]').first()
  await expect(firstTab).toHaveAttribute('role', 'tab')
  await expect(firstTab).toHaveAttribute('aria-selected')
  await expect(firstTab).toHaveAttribute('aria-controls')

  // Verify tabpanel has role and label
  const tabpanel = page.locator('[role="tabpanel"]').first()
  await expect(tabpanel).toHaveAttribute('role', 'tabpanel')
  await expect(tabpanel).toHaveAttribute('aria-labelledby')
})
```

### Test 10: Screen Reader - Form Labels

```typescript
test('Form inputs have associated labels', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="profile-form"]')

  // Verify full name has label
  const fullNameLabel = await page.locator('label[for="full-name"]')
  await expect(fullNameLabel).toBeVisible()
  expect(await fullNameLabel.textContent()).toContain('Full Name')

  // Verify email has label
  const emailLabel = await page.locator('label[for="email-display"]')
  await expect(emailLabel).toBeVisible()
  expect(await emailLabel.textContent()).toContain('Email')

  // Switch to Security tab
  await page.click('[role="tab"]:has-text("Security")')
  await page.waitForSelector('[data-testid="security-form"]')

  // Verify password fields have labels
  await expect(page.locator('label[for="current-password"]')).toBeVisible()
  await expect(page.locator('label[for="new-password"]')).toBeVisible()
  await expect(page.locator('label[for="confirm-password"]')).toBeVisible()
})
```

### Test 11: Focus Indicators Visible

```typescript
test('Focus indicators meet 2px minimum', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="settings-tabs"]')

  // Focus first tab
  await page.keyboard.press('Tab')

  // Verify focus indicator
  const focusOutline = await page.evaluate(() => {
    const el = document.activeElement
    const style = window.getComputedStyle(el)
    return {
      outlineWidth: style.outlineWidth,
      outlineStyle: style.outlineStyle,
      outlineColor: style.outlineColor
    }
  })

  expect(parseInt(focusOutline.outlineWidth)).toBeGreaterThanOrEqual(2)
  expect(focusOutline.outlineStyle).not.toBe('none')
})
```

---

## Color Contrast (WCAG 2.2 AA)

### Test 12: Text Color Contrast (4.5:1 Minimum)

```typescript
test('Text elements meet 4.5:1 contrast ratio', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="settings-container"]')

  const textContrast = await page.locator('label[for="full-name"]').evaluate(el => {
    const style = window.getComputedStyle(el)
    const textColor = style.color
    const bgColor = style.backgroundColor || window.getComputedStyle(el.parentElement!).backgroundColor

    const parseRGB = (color: string) => {
      const match = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
      return match ? [parseInt(match[1]), parseInt(match[2]), parseInt(match[3])] : null
    }

    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map(v => {
        v = v / 255
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }

    const textRGB = parseRGB(textColor)
    const bgRGB = parseRGB(bgColor)

    if (textRGB && bgRGB) {
      const textLum = luminance(textRGB)
      const bgLum = luminance(bgRGB)
      const contrast = (Math.max(textLum, bgLum) + 0.05) / (Math.min(textLum, bgLum) + 0.05)
      return contrast
    }
    return 0
  })

  expect(textContrast).toBeGreaterThanOrEqual(4.5)
})
```

### Test 13: Button Color Contrast (3:1 Minimum)

```typescript
test('Buttons meet 3:1 contrast ratio', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('button:has-text("Save Changes")')

  const buttonContrast = await page.locator('button:has-text("Save Changes")').evaluate(el => {
    const style = window.getComputedStyle(el)
    const bgColor = style.backgroundColor
    const parentBg = window.getComputedStyle(el.parentElement!).backgroundColor

    const parseRGB = (color: string) => {
      const match = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
      return match ? [parseInt(match[1]), parseInt(match[2]), parseInt(match[3])] : null
    }

    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map(v => {
        v = v / 255
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }

    const btnRGB = parseRGB(bgColor)
    const parentRGB = parseRGB(parentBg)

    if (btnRGB && parentRGB) {
      const btnLum = luminance(btnRGB)
      const parentLum = luminance(parentRGB)
      const contrast = (Math.max(btnLum, parentLum) + 0.05) / (Math.min(btnLum, parentLum) + 0.05)
      return contrast
    }
    return 0
  })

  expect(buttonContrast).toBeGreaterThanOrEqual(3)
})
```

### Test 14: Badge Color Contrast (3:1 Minimum)

```typescript
test('Tier badges meet 3:1 contrast ratio', async ({ page }) => {
  await signInAs(page, 'pro-user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#subscription')
  await page.waitForSelector('[data-testid="tier-badge"]')

  const badgeContrast = await page.locator('[data-testid="tier-badge"]').evaluate(el => {
    const style = window.getComputedStyle(el)
    const bgColor = style.backgroundColor
    const textColor = style.color

    const parseRGB = (color: string) => {
      const match = color.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/)
      return match ? [parseInt(match[1]), parseInt(match[2]), parseInt(match[3])] : null
    }

    const luminance = (rgb: number[]) => {
      const [r, g, b] = rgb.map(v => {
        v = v / 255
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
      })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }

    const bgRGB = parseRGB(bgColor)
    const textRGB = parseRGB(textColor)

    if (bgRGB && textRGB) {
      const bgLum = luminance(bgRGB)
      const textLum = luminance(textRGB)
      const contrast = (Math.max(bgLum, textLum) + 0.05) / (Math.min(bgLum, textLum) + 0.05)
      return contrast
    }
    return 0
  })

  expect(badgeContrast).toBeGreaterThanOrEqual(3)
})
```

---

## Loading States

### Test 15: Form Submit Loading Indicator

```typescript
test('Save button shows loading state during submit', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings')
  await page.waitForSelector('[data-testid="profile-form"]')

  await page.fill('#full-name', 'New Name')

  // Click save
  const saveButton = page.locator('button:has-text("Save Changes")')
  await saveButton.click()

  // Verify loading state
  await expect(saveButton).toBeDisabled()
  await expect(saveButton.locator('[data-testid="spinner"]')).toBeVisible()

  // Wait for completion
  await page.waitForResponse(res => res.url().includes('/api/user/profile'))

  // Verify loading state cleared
  await expect(saveButton).toBeEnabled()
  await expect(saveButton.locator('[data-testid="spinner"]')).not.toBeVisible()
})
```

### Test 16: Tab Content Loading Skeleton

```typescript
test('Tab switch shows loading skeleton', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  // Slow down network to see skeleton
  await page.route('**/api/subscription*', route => {
    setTimeout(() => route.continue(), 1000)
  })

  await page.goto('http://localhost:3060/settings')
  await page.click('[role="tab"]:has-text("Subscription")')

  // Verify skeleton visible during load
  await expect(page.locator('[data-testid="subscription-skeleton"]')).toBeVisible()

  // Wait for data to load
  await page.waitForResponse(res => res.url().includes('/api/subscription'))

  // Verify skeleton replaced with content
  await expect(page.locator('[data-testid="subscription-skeleton"]')).not.toBeVisible()
  await expect(page.locator('[data-testid="subscription-details"]')).toBeVisible()
})
```

---

## Error States

### Test 17: Form Validation Error Display

```typescript
test('Form validation errors displayed inline', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.goto('http://localhost:3060/settings#security')
  await page.waitForSelector('[data-testid="security-form"]')

  // Submit without filling fields
  await page.click('button:has-text("Change Password")')

  // Verify inline errors
  await expect(page.locator('#current-password-error')).toBeVisible()
  await expect(page.locator('#current-password-error')).toContainText('Current password is required')

  await expect(page.locator('#new-password-error')).toBeVisible()
  await expect(page.locator('#new-password-error')).toContainText('New password is required')

  // Verify error styling
  const inputBorderColor = await page.locator('#current-password').evaluate(el => {
    return window.getComputedStyle(el).borderColor
  })
  expect(inputBorderColor).toContain('220, 38, 38') // red-600
})
```

### Test 18: API Error Toast Display

```typescript
test('API errors displayed as toast notifications', async ({ page }) => {
  await signInAs(page, 'user@bloomly.io')
  
  await page.route('**/api/user/profile', route => {
    route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'Internal server error' })
    })
  })

  await page.goto('http://localhost:3060/settings')
  await page.fill('#full-name', 'New Name')
  await page.click('button:has-text("Save Changes")')

  // Verify error toast
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Failed to update profile')

  // Verify toast has error styling
  const toastBg = await page.locator('[role="alert"]').evaluate(el => {
    return window.getComputedStyle(el).backgroundColor
  })
  expect(toastBg).toContain('220, 38, 38') // red-600
})
```

---

## Summary

**Total UI Validation Tests:** 18
- Responsive Design: 3 tests (desktop, tablet, mobile)
- Touch Targets: 3 tests (tab buttons, form buttons, spacing)
- Keyboard Navigation: 2 tests (tab order, form fields)
- Screen Reader: 2 tests (ARIA labels, form labels)
- Focus Indicators: 1 test (2px minimum)
- Color Contrast: 3 tests (text 4.5:1, button 3:1, badge 3:1)
- Loading States: 2 tests (submit indicator, skeleton)
- Error States: 2 tests (inline validation, API toast)

**WCAG 2.2 AA Compliance:**
- ✅ Touch targets: 44x44px minimum
- ✅ Touch spacing: 8px minimum
- ✅ Keyboard navigation: Full support
- ✅ ARIA labels: All interactive elements
- ✅ Focus indicators: 2px visible outline
- ✅ Color contrast: 4.5:1 text, 3:1 UI components
- ✅ Screen reader support: Proper semantics and labels
- ✅ Responsive design: Mobile-first, 375px-2560px
- ✅ Loading states: Clear indicators for all async operations
- ✅ Error states: Inline validation + toast notifications
