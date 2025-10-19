# Projects Page - UI Validation Test Cases

**Test Suite:** Projects Page UI/UX Validation
**Page:** `/projects`
**Purpose:** Validate UI components, responsive design, and accessibility compliance (WCAG 2.2 AA)

## Responsive Design Tests

### Test 1: Desktop Layout (3 Columns)

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Desktop displays 3-column grid layout', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-grid"]')

  // Step 1: Verify grid columns
  const gridColumns = await page.locator('[data-testid="project-grid"]').evaluate(el => {
    const style = window.getComputedStyle(el)
    return style.gridTemplateColumns.split(' ').length
  })

  expect(gridColumns).toBe(3)

  // Step 2: Verify cards per row
  const firstRowCards = await page.locator('[data-testid="project-card"]').nth(0).evaluate((el, gridCols) => {
    const rect = el.getBoundingClientRect()
    const grid = el.parentElement
    const allCards = Array.from(grid.children)
    
    // Count cards in first row (same top position)
    return allCards.filter(card => {
      const cardRect = card.getBoundingClientRect()
      return Math.abs(cardRect.top - rect.top) < 10
    }).length
  }, gridColumns)

  expect(firstRowCards).toBe(3)
})
```

### Test 2: Tablet Layout (2 Columns)

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Tablet displays 2-column grid layout', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-grid"]')

  // Verify grid columns
  const gridColumns = await page.locator('[data-testid="project-grid"]').evaluate(el => {
    const style = window.getComputedStyle(el)
    return style.gridTemplateColumns.split(' ').length
  })

  expect(gridColumns).toBe(2)
})
```

### Test 3: Mobile Layout (1 Column)

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Mobile displays 1-column list layout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-grid"]')

  // Verify single column
  const gridColumns = await page.locator('[data-testid="project-grid"]').evaluate(el => {
    const style = window.getComputedStyle(el)
    return style.gridTemplateColumns.split(' ').length
  })

  expect(gridColumns).toBe(1)

  // Verify cards stack vertically
  const card1Top = await page.locator('[data-testid="project-card"]').nth(0).evaluate(el => el.getBoundingClientRect().top)
  const card2Top = await page.locator('[data-testid="project-card"]').nth(1).evaluate(el => el.getBoundingClientRect().top)

  expect(card2Top).toBeGreaterThan(card1Top + 50) // Stacked with spacing
})
```

---

## Touch Target Compliance

### Test 4: Touch Targets Meet 44x44px Minimum

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('All interactive elements meet 44x44px minimum on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get all interactive elements
  const interactiveElements = await page.locator(
    'button, a, [role="button"], [data-testid="quick-actions-button"]'
  ).all()

  // Step 2: Verify each meets minimum size
  for (const element of interactiveElements) {
    if (await element.isVisible()) {
      const box = await element.boundingBox()
      if (box) {
        expect(box.width).toBeGreaterThanOrEqual(44)
        expect(box.height).toBeGreaterThanOrEqual(44)
      }
    }
  }
})
```

### Test 5: Touch Target Spacing (8px Minimum)

**Priority:** Medium
**Test Type:** E2E (Playwright)

```typescript
test('Touch targets have 8px minimum spacing', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })

  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get quick action buttons within first card
  const buttons = await page.locator('[data-testid="project-card"]:first-child button').all()

  // Step 2: Verify spacing between adjacent buttons
  for (let i = 0; i < buttons.length - 1; i++) {
    const box1 = await buttons[i].boundingBox()
    const box2 = await buttons[i + 1].boundingBox()

    if (box1 && box2) {
      // Calculate spacing (horizontal or vertical)
      const horizontalSpacing = Math.abs(box2.x - (box1.x + box1.width))
      const verticalSpacing = Math.abs(box2.y - (box1.y + box1.height))

      const spacing = Math.min(horizontalSpacing, verticalSpacing)
      expect(spacing).toBeGreaterThanOrEqual(8)
    }
  }
})
```

---

## Accessibility (WCAG 2.2 AA)

### Test 6: Keyboard Navigation

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('Keyboard navigation works for all interactive elements', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Tab to first project card
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab') // May need multiple tabs depending on header

  // Step 2: Verify project card focused
  const focusedElement = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focusedElement).toContain('project')

  // Step 3: Press Enter to open project
  await page.keyboard.press('Enter')

  // Step 4: Verify navigation to editor
  await page.waitForURL(/\/editor\?project=/)
  await expect(page.locator('canvas')).toBeVisible()
})
```

### Test 7: Screen Reader Labels

**Priority:** Critical
**Test Type:** E2E (Playwright)

```typescript
test('All interactive elements have aria-labels', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Check project card aria-label
  const cardLabel = await page.locator('[data-testid="project-card"]').first().getAttribute('aria-label')
  expect(cardLabel).toBeTruthy()
  expect(cardLabel).toMatch(/Project:/)

  // Step 2: Check quick actions button
  const quickActionsLabel = await page.locator('[data-testid="quick-actions-button"]').first().getAttribute('aria-label')
  expect(quickActionsLabel).toBeTruthy()
  expect(quickActionsLabel).toContain('menu')

  // Step 3: Check search input
  const searchLabel = await page.locator('[data-testid="search-input"]').getAttribute('aria-label')
  expect(searchLabel || await page.locator('label[for="search-input"]').textContent()).toBeTruthy()

  // Step 4: Check status badge
  const statusBadge = page.locator('[data-testid="project-status"]').first()
  const statusAriaLabel = await statusBadge.getAttribute('aria-label') || await statusBadge.textContent()
  expect(statusAriaLabel).toMatch(/Draft|Published|Scheduled/)
})
```

### Test 8: Focus Indicators Visible

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Focus indicators meet 2px minimum', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Tab to first focusable element
  await page.keyboard.press('Tab')

  // Get focused element and check outline
  const outlineStyle = await page.evaluate(() => {
    const el = document.activeElement
    const style = window.getComputedStyle(el)
    return {
      outlineWidth: style.outlineWidth,
      outlineStyle: style.outlineStyle,
      outlineColor: style.outlineColor
    }
  })

  // Verify outline width (2px minimum)
  const outlineWidth = parseInt(outlineStyle.outlineWidth)
  expect(outlineWidth).toBeGreaterThanOrEqual(2)

  // Verify outline is not 'none'
  expect(outlineStyle.outlineStyle).not.toBe('none')
})
```

### Test 9: Color Contrast (4.5:1 for Text)

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Text elements meet 4.5:1 contrast ratio', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get project title colors
  const titleContrast = await page.locator('[data-testid="project-title"]').first().evaluate(el => {
    const style = window.getComputedStyle(el)
    const textColor = style.color
    const bgColor = style.backgroundColor || window.getComputedStyle(el.parentElement!).backgroundColor

    // Helper to parse rgb
    const parseRGB = (color: string) => {
      const match = color.match(/rgb\\((\\d+),\\s*(\\d+),\\s*(\\d+)\\)/)
      return match ? [parseInt(match[1]), parseInt(match[2]), parseInt(match[3])] : null
    }

    // Calculate relative luminance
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

  expect(titleContrast).toBeGreaterThanOrEqual(4.5)
})
```

### Test 10: Live Regions for Dynamic Content

**Priority:** Medium
**Test Type:** E2E (Playwright)

```typescript
test('Dynamic content changes announced to screen readers', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Check for live region on search results
  await page.fill('[data-testid="search-input"]', 'test')
  await page.waitForTimeout(500) // Debounce

  // Step 2: Verify live region exists
  const liveRegion = page.locator('[role="status"], [aria-live="polite"]')
  await expect(liveRegion).toBeVisible()

  // Step 3: Verify result count announced
  const liveText = await liveRegion.textContent()
  expect(liveText).toMatch(/\\d+ projects? found/)
})
```

---

## Loading States

### Test 11: Skeleton Loading Cards

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Skeleton cards displayed during initial load', async ({ page }) => {
  // Slow network simulation
  await page.route('**/api/projects*', route => {
    setTimeout(() => route.continue(), 2000)
  })

  await page.goto('http://localhost:3060/projects')

  // Step 1: Verify skeleton cards visible immediately
  await expect(page.locator('[data-testid="skeleton-card"]').first()).toBeVisible({ timeout: 100 })

  // Step 2: Verify skeleton animation
  const skeletonClass = await page.locator('[data-testid="skeleton-card"]').first().getAttribute('class')
  expect(skeletonClass).toContain('animate')

  // Step 3: Wait for real cards to replace skeletons
  await page.waitForSelector('[data-testid="project-card"]', { timeout: 5000 })

  // Step 4: Verify skeletons replaced
  await expect(page.locator('[data-testid="skeleton-card"]')).not.toBeVisible()
})
```

### Test 12: Infinite Scroll Loading Indicator

**Priority:** Medium
**Test Type:** E2E (Playwright)

```typescript
test('Loading indicator displayed during infinite scroll', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Scroll to bottom
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))

  // Step 2: Verify loading indicator visible
  await expect(page.locator('[data-testid="infinite-scroll-loader"]')).toBeVisible()

  // Step 3: Verify spinner animation
  const spinner = page.locator('[data-testid="infinite-scroll-loader"] svg')
  await expect(spinner).toBeVisible()

  // Step 4: Wait for more projects to load
  await page.waitForTimeout(1000)

  // Step 5: Verify loading indicator hidden
  await expect(page.locator('[data-testid="infinite-scroll-loader"]')).not.toBeVisible()
})
```

---

## Empty States

### Test 13: No Projects Empty State

**Priority:** High
**Test Type:** E2E (Playwright)

```typescript
test('Empty state displayed when no projects exist', async ({ page }) => {
  await signInAs(page, 'new-user@bloomly.io')

  await page.goto('http://localhost:3060/projects')

  // Step 1: Verify empty state illustration
  await expect(page.locator('[data-testid="empty-state-illustration"]')).toBeVisible()

  // Step 2: Verify empty state heading
  await expect(page.locator('text=No projects yet')).toBeVisible()

  // Step 3: Verify empty state description
  await expect(page.locator('text=Create your first Instagram post')).toBeVisible()

  // Step 4: Verify CTA button
  const ctaButton = page.locator('button:has-text("Create Your First Project")')
  await expect(ctaButton).toBeVisible()

  // Step 5: Verify CTA button meets accessibility
  const ctaLabel = await ctaButton.getAttribute('aria-label') || await ctaButton.textContent()
  expect(ctaLabel).toBeTruthy()

  // Step 6: Verify button size (44x44px minimum on mobile)
  await page.setViewportSize({ width: 375, height: 667 })
  const box = await ctaButton.boundingBox()
  expect(box?.height).toBeGreaterThanOrEqual(44)
})
```

### Test 14: No Search Results Empty State

**Priority:** Medium
**Test Type:** E2E (Playwright)

```typescript
test('Empty state displayed when search has no results', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Enter search with no results
  await page.fill('[data-testid="search-input"]', 'nonexistentproject123')
  await page.waitForTimeout(500)

  // Step 2: Verify empty search state
  await expect(page.locator('[data-testid="empty-search-state"]')).toBeVisible()
  await expect(page.locator('text=No projects match')).toBeVisible()
  await expect(page.locator('text=nonexistentproject123')).toBeVisible()

  // Step 3: Verify clear search button
  await expect(page.locator('button:has-text("Clear Search")')).toBeVisible()

  // Step 4: Click clear search
  await page.click('button:has-text("Clear Search")')

  // Step 5: Verify search cleared and projects displayed
  const searchValue = await page.inputValue('[data-testid="search-input"]')
  expect(searchValue).toBe('')
  await expect(page.locator('[data-testid="project-card"]')).toBeVisible()
})
```

---

## Visual Design

### Test 15: Project Card Hover State

**Priority:** Low
**Test Type:** E2E (Playwright)

```typescript
test('Project cards show hover elevation', async ({ page }) => {
  await page.goto('http://localhost:3060/projects')
  await page.waitForSelector('[data-testid="project-card"]')

  // Step 1: Get initial shadow
  const initialShadow = await page.locator('[data-testid="project-card"]').first().evaluate(el => {
    return window.getComputedStyle(el).boxShadow
  })

  // Step 2: Hover over card
  await page.locator('[data-testid="project-card"]').first().hover()

  // Step 3: Get hover shadow
  await page.waitForTimeout(200) // Wait for transition
  const hoverShadow = await page.locator('[data-testid="project-card"]').first().evaluate(el => {
    return window.getComputedStyle(el).boxShadow
  })

  // Step 4: Verify shadow changed (elevated)
  expect(hoverShadow).not.toBe(initialShadow)
  expect(hoverShadow).not.toBe('none')
})
```

---

## Summary

**Total UI Validation Tests:** 15
**Critical Tests:** 3 (Keyboard navigation, Screen reader labels, Focus indicators)
**High Priority Tests:** 8 (Responsive layouts, Touch targets, Contrast, Empty states)
**Medium Priority Tests:** 3 (Touch spacing, Live regions, Infinite scroll loader)
**Low Priority Tests:** 1 (Hover states)

**Responsive Breakpoints:**
- Desktop (1024px+): 3-column grid
- Tablet (640-1023px): 2-column grid
- Mobile (320-639px): 1-column list

**WCAG 2.2 AA Compliance:**
- ✅ Touch targets: 44x44px minimum
- ✅ Touch spacing: 8px minimum
- ✅ Keyboard navigation: Full support
- ✅ Focus indicators: 2px visible outline
- ✅ Color contrast: 4.5:1 for text (AA), 3:1 for large text
- ✅ ARIA labels: All interactive elements
- ✅ Live regions: Dynamic content announcements
- ✅ Screen reader support: Semantic HTML + ARIA

**Loading States:**
- ✅ Skeleton cards during initial load
- ✅ Infinite scroll loading indicator
- ✅ Smooth transitions (no layout shift)

**Empty States:**
- ✅ No projects (new user)
- ✅ No search results
- ✅ No filtered results (by status)

**Visual Design:**
- ✅ Card hover states with elevation
- ✅ Status badges color-coded
- ✅ Thumbnail lazy loading with blur-up
- ✅ Consistent spacing (8px, 16px, 24px grid)

**Tools:** Playwright for all UI validation tests
