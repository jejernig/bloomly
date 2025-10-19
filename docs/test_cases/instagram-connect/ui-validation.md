# Instagram Connect Page - UI Validation Test Cases

**Test Suite:** Instagram Connect UI/Accessibility
**Page:** `/instagram/connect`
**Purpose:** Validate responsive design, accessibility, and WCAG 2.2 AA compliance

## Responsive Design

### Test 1: Mobile Layout (320-639px)

```typescript
test('Mobile layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 }) // iPhone X

  await signInAs(page, 'professional-user-2-accounts@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true, follower_count: 5420 },
    { username: 'boutique_outlet', is_active: false, follower_count: 3200 }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Single column layout
  const accountCards = page.locator('[data-testid="account-card"]')
  const firstCard = accountCards.first()
  const secondCard = accountCards.last()

  const firstBox = await firstCard.boundingBox()
  const secondBox = await secondCard.boundingBox()

  // Cards stacked vertically
  expect(secondBox.y).toBeGreaterThan(firstBox.y + firstBox.height)

  // Full width cards
  expect(firstBox.width).toBeGreaterThan(300) // Nearly full mobile width

  // Connect button full width
  const connectButton = page.locator('[data-testid="connect-instagram-button"]')
  const buttonBox = await connectButton.boundingBox()
  expect(buttonBox.width).toBeGreaterThan(300)
})
```

### Test 2: Tablet Layout (640-1023px)

```typescript
test('Tablet layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 }) // iPad

  await signInAs(page, 'professional-user-2-accounts@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true, follower_count: 5420 },
    { username: 'boutique_outlet', is_active: false, follower_count: 3200 }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Two column grid
  const accountCards = page.locator('[data-testid="account-card"]')
  const firstCard = accountCards.first()
  const secondCard = accountCards.last()

  const firstBox = await firstCard.boundingBox()
  const secondBox = await secondCard.boundingBox()

  // Cards side by side (same row approximately)
  expect(Math.abs(secondBox.y - firstBox.y)).toBeLessThan(50)

  // Cards not full width
  expect(firstBox.width).toBeLessThan(400)
})
```

### Test 3: Desktop Layout (1024px+)

```typescript
test('Desktop layout displays correctly', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }) // Desktop

  await signInAs(page, 'enterprise-user-4-accounts@bloomly.io')

  await mockConnectedAccounts(page, Array.from({ length: 4 }, (_, i) => ({
    username: `account_${i + 1}`,
    is_active: i === 0,
    follower_count: 5000 + i * 1000
  })))

  await page.goto('http://localhost:3060/instagram/connect')

  // Three column grid
  const accountCards = page.locator('[data-testid="account-card"]')
  const boxes = await Promise.all([
    accountCards.nth(0).boundingBox(),
    accountCards.nth(1).boundingBox(),
    accountCards.nth(2).boundingBox()
  ])

  // First three cards in same row
  expect(Math.abs(boxes[1].y - boxes[0].y)).toBeLessThan(50)
  expect(Math.abs(boxes[2].y - boxes[0].y)).toBeLessThan(50)

  // Cards have reasonable width
  expect(boxes[0].width).toBeGreaterThan(200)
  expect(boxes[0].width).toBeLessThan(400)
})
```

---

## Account Card Display

### Test 4: Account Card Elements

```typescript
test('Account card displays all required elements', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  await mockConnectedAccounts(page, [
    {
      username: 'fashion_boutique',
      is_active: true,
      follower_count: 5420,
      profile_picture_url: 'https://example.com/profile.jpg',
      connected_at: '2024-01-15T10:30:00Z'
    }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  const accountCard = page.locator('[data-testid="account-card"]').first()

  // Profile picture
  await expect(accountCard.locator('[data-testid="profile-picture"]')).toBeVisible()

  // Username with @ symbol
  await expect(accountCard.locator('[data-testid="username"]')).toBeVisible()
  await expect(accountCard.locator('[data-testid="username"]')).toContainText('@fashion_boutique')

  // Follower count formatted
  await expect(accountCard.locator('[data-testid="follower-count"]')).toBeVisible()
  await expect(accountCard.locator('[data-testid="follower-count"]')).toContainText('5.4K')

  // Connected date (relative time)
  await expect(accountCard.locator('[data-testid="connected-date"]')).toBeVisible()
  await expect(accountCard.locator('[data-testid="connected-date"]')).toContainText('ago')

  // Active badge (if active)
  await expect(accountCard.locator('[data-testid="active-badge"]')).toBeVisible()
  await expect(accountCard.locator('[data-testid="active-badge"]')).toContainText('Active')

  // Disconnect button
  await expect(accountCard.locator('[data-testid="disconnect-button"]')).toBeVisible()
})
```

### Test 5: Active Account Badge Styling

```typescript
test('Active account has visual indicator', async ({ page }) => {
  await signInAs(page, 'professional-user-2-accounts@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true },
    { username: 'boutique_outlet', is_active: false }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  const activeCard = page.locator('[data-testid="account-card"]').first()
  const inactiveCard = page.locator('[data-testid="account-card"]').last()

  // Active badge present on active account
  await expect(activeCard.locator('[data-testid="active-badge"]')).toBeVisible()

  // Active badge color (green)
  const badgeColor = await activeCard.locator('[data-testid="active-badge"]').evaluate(el =>
    window.getComputedStyle(el).backgroundColor
  )
  expect(badgeColor).toBe('rgb(22, 163, 74)') // green-600

  // No badge on inactive account
  await expect(inactiveCard.locator('[data-testid="active-badge"]')).not.toBeVisible()

  // Active card border (visual distinction)
  const activeBorder = await activeCard.evaluate(el =>
    window.getComputedStyle(el).borderColor
  )
  const inactiveBorder = await inactiveCard.evaluate(el =>
    window.getComputedStyle(el).borderColor
  )

  expect(activeBorder).toBe('rgb(22, 163, 74)') // green-600
  expect(inactiveBorder).not.toBe('rgb(22, 163, 74)')
})
```

### Test 6: Follower Count Formatting

```typescript
test('Follower count formatted with K/M suffix', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'small_account', follower_count: 247 },
    { username: 'medium_account', follower_count: 5420 },
    { username: 'large_account', follower_count: 1200000 }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  const cards = page.locator('[data-testid="account-card"]')

  // Small account: no suffix
  await expect(cards.nth(0).locator('[data-testid="follower-count"]')).toContainText('247')

  // Medium account: K suffix
  await expect(cards.nth(1).locator('[data-testid="follower-count"]')).toContainText('5.4K')

  // Large account: M suffix
  await expect(cards.nth(2).locator('[data-testid="follower-count"]')).toContainText('1.2M')
})
```

---

## Connect Button States

### Test 7: Connect Button Enabled State

```typescript
test('Connect button enabled when under tier limit', async ({ page }) => {
  await signInAs(page, 'professional-user-1-account@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  const connectButton = page.locator('[data-testid="connect-instagram-button"]')

  // Button enabled
  await expect(connectButton).toBeEnabled()

  // Button styling (primary color)
  const buttonColor = await connectButton.evaluate(el =>
    window.getComputedStyle(el).backgroundColor
  )
  expect(buttonColor).toBe('rgb(59, 130, 246)') // blue-500

  // Button has hover state
  await connectButton.hover()
  const hoverColor = await connectButton.evaluate(el =>
    window.getComputedStyle(el).backgroundColor
  )
  expect(hoverColor).toBe('rgb(37, 99, 235)') // blue-600
})
```

### Test 8: Connect Button Disabled State

```typescript
test('Connect button disabled when tier limit reached', async ({ page }) => {
  await signInAs(page, 'free-user-1-account@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  const connectButton = page.locator('[data-testid="connect-instagram-button"]')

  // Button disabled
  await expect(connectButton).toBeDisabled()

  // Button styling (muted)
  const buttonColor = await connectButton.evaluate(el =>
    window.getComputedStyle(el).backgroundColor
  )
  expect(buttonColor).toBe('rgb(229, 231, 235)') // gray-200

  // Cursor not-allowed
  const cursor = await connectButton.evaluate(el =>
    window.getComputedStyle(el).cursor
  )
  expect(cursor).toBe('not-allowed')
})
```

### Test 9: Connect Button Loading State

```typescript
test('Connect button shows loading state during OAuth', async ({ page }) => {
  await signInAs(page, 'free-user@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  const connectButton = page.locator('[data-testid="connect-instagram-button"]')

  // Click connect
  await connectButton.click()

  // Loading spinner visible
  await expect(page.locator('[data-testid="oauth-loading-spinner"]')).toBeVisible()

  // Button disabled during loading
  await expect(connectButton).toBeDisabled()

  // Loading text displayed
  await expect(connectButton).toContainText('Connecting')
})
```

---

## Disconnect Confirmation Modal

### Test 10: Disconnect Modal Display

```typescript
test('Disconnect confirmation modal displays correctly', async ({ page }) => {
  await signInAs(page, 'professional-user-2-accounts@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true },
    { username: 'boutique_outlet', is_active: false }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Click disconnect button
  await page.click('[data-testid="disconnect-button"]')

  // Modal visible
  await expect(page.locator('[data-testid="disconnect-modal"]')).toBeVisible()

  // Modal has backdrop (overlay)
  await expect(page.locator('[data-testid="modal-backdrop"]')).toBeVisible()
  const backdropOpacity = await page.locator('[data-testid="modal-backdrop"]').evaluate(el =>
    window.getComputedStyle(el).opacity
  )
  expect(parseFloat(backdropOpacity)).toBeGreaterThan(0)

  // Modal title
  await expect(page.locator('[data-testid="modal-title"]')).toBeVisible()
  await expect(page.locator('[data-testid="modal-title"]')).toContainText('Disconnect Instagram Account')

  // Warning message
  await expect(page.locator('[data-testid="modal-description"]')).toBeVisible()
  await expect(page.locator('[data-testid="modal-description"]')).toContainText('@fashion_boutique')
  await expect(page.locator('[data-testid="modal-description"]')).toContainText('lose access')

  // Action buttons
  await expect(page.locator('[data-testid="cancel-disconnect"]')).toBeVisible()
  await expect(page.locator('[data-testid="confirm-disconnect"]')).toBeVisible()

  // Confirm button is danger color (red)
  const confirmColor = await page.locator('[data-testid="confirm-disconnect"]').evaluate(el =>
    window.getComputedStyle(el).backgroundColor
  )
  expect(confirmColor).toBe('rgb(220, 38, 38)') // red-600
})
```

### Test 11: Modal Close Behavior

```typescript
test('Disconnect modal can be closed without disconnecting', async ({ page }) => {
  await signInAs(page, 'professional-user-1-account@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Open modal
  await page.click('[data-testid="disconnect-button"]')
  await expect(page.locator('[data-testid="disconnect-modal"]')).toBeVisible()

  // Click cancel
  await page.click('[data-testid="cancel-disconnect"]')

  // Modal closed
  await expect(page.locator('[data-testid="disconnect-modal"]')).not.toBeVisible()

  // Account still connected
  await expect(page.locator('[data-testid="account-card"]')).toBeVisible()

  // Test close via backdrop click
  await page.click('[data-testid="disconnect-button"]')
  await expect(page.locator('[data-testid="disconnect-modal"]')).toBeVisible()

  await page.click('[data-testid="modal-backdrop"]')
  await expect(page.locator('[data-testid="disconnect-modal"]')).not.toBeVisible()

  // Test close via ESC key
  await page.click('[data-testid="disconnect-button"]')
  await expect(page.locator('[data-testid="disconnect-modal"]')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(page.locator('[data-testid="disconnect-modal"]')).not.toBeVisible()
})
```

---

## Empty State

### Test 12: No Accounts Empty State

```typescript
test('Empty state displays when no accounts connected', async ({ page }) => {
  await signInAs(page, 'free-user-no-instagram@bloomly.io')
  await page.goto('http://localhost:3060/instagram/connect')

  // Empty state illustration
  await expect(page.locator('[data-testid="empty-state-illustration"]')).toBeVisible()

  // Empty state message
  await expect(page.locator('[data-testid="no-accounts-message"]')).toBeVisible()
  await expect(page.locator('[data-testid="no-accounts-message"]')).toContainText('No Instagram accounts connected')

  // Helpful description
  await expect(page.locator('[data-testid="empty-state-description"]')).toBeVisible()
  await expect(page.locator('[data-testid="empty-state-description"]')).toContainText('Connect your Instagram Business account')
  await expect(page.locator('[data-testid="empty-state-description"]')).toContainText('publish posts')
  await expect(page.locator('[data-testid="empty-state-description"]')).toContainText('view analytics')

  // Connect button prominent
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeVisible()
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeEnabled()
})
```

---

## Loading States

### Test 13: Page Loading Skeleton

```typescript
test('Loading skeleton displays during initial load', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  // Delay API response to show loading state
  await page.route('**/api/instagram/accounts', route => {
    setTimeout(() => route.continue(), 2000)
  })

  await page.goto('http://localhost:3060/instagram/connect')

  // Skeleton cards visible
  await expect(page.locator('[data-testid="account-card-skeleton"]')).toBeVisible()

  // Multiple skeleton cards (3)
  await expect(page.locator('[data-testid="account-card-skeleton"]')).toHaveCount(3)

  // Skeleton has pulse animation
  const skeleton = page.locator('[data-testid="account-card-skeleton"]').first()
  const animationName = await skeleton.evaluate(el =>
    window.getComputedStyle(el).animationName
  )
  expect(animationName).toBe('pulse')

  // Wait for real content
  await page.waitForSelector('[data-testid="account-card"]', { timeout: 5000 })

  // Skeleton no longer visible
  await expect(page.locator('[data-testid="account-card-skeleton"]')).not.toBeVisible()
})
```

---

## Accessibility (WCAG 2.2 AA)

### Test 14: Keyboard Navigation

```typescript
test('Page is fully keyboard navigable', async ({ page }) => {
  await signInAs(page, 'professional-user-2-accounts@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true },
    { username: 'boutique_outlet', is_active: false }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Tab to connect button
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-testid="connect-instagram-button"]')).toBeFocused()

  // Tab to first disconnect button
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-testid="disconnect-button"]').first()).toBeFocused()

  // Tab to second disconnect button
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-testid="disconnect-button"]').last()).toBeFocused()

  // Enter key activates disconnect
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-testid="disconnect-modal"]')).toBeVisible()

  // Tab within modal
  await page.keyboard.press('Tab')
  await expect(page.locator('[data-testid="cancel-disconnect"]')).toBeFocused()

  await page.keyboard.press('Tab')
  await expect(page.locator('[data-testid="confirm-disconnect"]')).toBeFocused()

  // ESC closes modal
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-testid="disconnect-modal"]')).not.toBeVisible()
})
```

### Test 15: Screen Reader Support

```typescript
test('Screen reader labels present', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true, follower_count: 5420 }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  // Page title accessible
  await expect(page.locator('[data-testid="page-title"]')).toHaveAttribute('role', 'heading')
  await expect(page.locator('[data-testid="page-title"]')).toHaveAttribute('aria-level', '1')

  // Connect button accessible label
  const connectButton = page.locator('[data-testid="connect-instagram-button"]')
  const ariaLabel = await connectButton.getAttribute('aria-label')
  expect(ariaLabel).toContain('Connect Instagram account')

  // Account card accessible
  const accountCard = page.locator('[data-testid="account-card"]').first()
  const cardLabel = await accountCard.getAttribute('aria-label')
  expect(cardLabel).toContain('fashion_boutique')
  expect(cardLabel).toContain('5,420 followers')

  // Disconnect button accessible label
  const disconnectButton = page.locator('[data-testid="disconnect-button"]').first()
  const disconnectLabel = await disconnectButton.getAttribute('aria-label')
  expect(disconnectLabel).toContain('Disconnect')
  expect(disconnectLabel).toContain('fashion_boutique')
})
```

### Test 16: Color Contrast (WCAG 2.2 AA)

```typescript
test('Text meets WCAG 2.2 AA contrast requirements', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  const elementsToTest = [
    '[data-testid="page-title"]',
    '[data-testid="page-description"]',
    '[data-testid="username"]',
    '[data-testid="follower-count"]',
    '[data-testid="connected-date"]',
    '[data-testid="connect-instagram-button"]'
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

    // Text: 4.5:1 minimum
    expect(contrast).toBeGreaterThanOrEqual(4.5)
  }
})
```

### Test 17: Focus Indicators

```typescript
test('Focus indicators visible on all interactive elements', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  const interactiveElements = [
    '[data-testid="connect-instagram-button"]',
    '[data-testid="disconnect-button"]'
  ]

  for (const selector of interactiveElements) {
    const element = page.locator(selector).first()
    
    // Tab to element
    await element.focus()

    // Check for visible focus outline
    const outline = await element.evaluate(el => window.getComputedStyle(el).outline)
    const outlineWidth = await element.evaluate(el => window.getComputedStyle(el).outlineWidth)

    expect(outline).not.toBe('none')
    expect(parseInt(outlineWidth)).toBeGreaterThan(0)
  }
})
```

---

## Touch Targets (Mobile)

### Test 18: Minimum Touch Target Size

```typescript
test('Touch targets meet 44x44px minimum', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 }) // Mobile

  await signInAs(page, 'professional-user@bloomly.io')

  await mockConnectedAccounts(page, [
    { username: 'fashion_boutique', is_active: true }
  ])

  await page.goto('http://localhost:3060/instagram/connect')

  const touchTargets = [
    '[data-testid="connect-instagram-button"]',
    '[data-testid="disconnect-button"]'
  ]

  for (const selector of touchTargets) {
    const element = page.locator(selector).first()
    const box = await element.boundingBox()

    // Minimum 44x44px
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.height).toBeGreaterThanOrEqual(44)
  }
})
```

---

## Summary

**Total UI Validation Tests:** 18
- Responsive Design: 3 tests
- Account Card Display: 3 tests
- Connect Button States: 3 tests
- Disconnect Modal: 2 tests
- Empty State: 1 test
- Loading States: 1 test
- Accessibility (WCAG 2.2 AA): 4 tests
- Touch Targets: 1 test

**WCAG 2.2 AA Compliance:**
- ✅ Keyboard navigation (Tab, Enter, Escape)
- ✅ Screen reader support (ARIA labels, roles, headings)
- ✅ Color contrast (4.5:1 for text, 3:1 for UI components)
- ✅ Focus indicators visible on all interactive elements
- ✅ Touch targets minimum 44x44px on mobile

**Responsive Breakpoints:**
- Mobile (320-639px): Single column, full-width cards
- Tablet (640-1023px): Two column grid
- Desktop (1024px+): Three column grid
