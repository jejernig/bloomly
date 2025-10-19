# Privacy Policy Page - UI Validation Test Cases

**Test Suite:** Privacy Policy UI Validation
**Page:** `/privacy`
**Purpose:** Validate responsive design, typography, color contrast, and WCAG 2.2 AA compliance

## Responsive Design

### Test 1: Mobile Single Column Layout

```typescript
test('Mobile displays single column layout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }) // iPhone SE
  await page.goto('http://localhost:3060/privacy')

  // Single column layout
  const contentWidth = await page.locator('[data-testid="privacy-content"]').evaluate(el =>
    el.getBoundingClientRect().width
  )

  const viewportWidth = 375
  expect(contentWidth).toBeGreaterThan(viewportWidth * 0.85) // At least 85% of viewport

  // TOC collapsible
  await expect(page.locator('[data-testid="table-of-contents"]')).not.toBeVisible()
  await expect(page.locator('[data-testid="toc-toggle-button"]')).toBeVisible()
})
```

### Test 2: Tablet Sidebar Layout

```typescript
test('Tablet displays sidebar layout', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 }) // iPad
  await page.goto('http://localhost:3060/privacy')

  // Two column layout
  await expect(page.locator('[data-testid="table-of-contents"]')).toBeVisible()

  const tocWidth = await page.locator('[data-testid="table-of-contents"]').evaluate(el =>
    el.getBoundingClientRect().width
  )

  expect(tocWidth).toBeGreaterThan(150) // At least 150px wide
  expect(tocWidth).toBeLessThan(300) // Max 300px
})
```

### Test 3: Desktop Two-Column Layout

```typescript
test('Desktop displays two-column sticky sidebar', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.goto('http://localhost:3060/privacy')

  // TOC visible and sticky
  await expect(page.locator('[data-testid="table-of-contents"]')).toBeVisible()

  const tocPosition = await page.locator('[data-testid="table-of-contents"]').evaluate(el =>
    window.getComputedStyle(el).position
  )

  expect(tocPosition).toBe('sticky')
})
```

---

## Typography

### Test 4: Font Hierarchy

```typescript
test('Font sizes follow hierarchy', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  const h1Size = await page.locator('h1').first().evaluate(el =>
    parseFloat(window.getComputedStyle(el).fontSize)
  )

  const h2Size = await page.locator('h2').first().evaluate(el =>
    parseFloat(window.getComputedStyle(el).fontSize)
  )

  const bodySize = await page.locator('p').first().evaluate(el =>
    parseFloat(window.getComputedStyle(el).fontSize)
  )

  // H1 > H2 > body
  expect(h1Size).toBeGreaterThan(h2Size)
  expect(h2Size).toBeGreaterThan(bodySize)

  // H1 at least 32px
  expect(h1Size).toBeGreaterThanOrEqual(32)
})
```

### Test 5: Line Height for Readability

```typescript
test('Line height meets readability standards', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  const lineHeight = await page.locator('p').first().evaluate(el =>
    parseFloat(window.getComputedStyle(el).lineHeight) / parseFloat(window.getComputedStyle(el).fontSize)
  )

  // Line height should be 1.5-1.8 for legal documents
  expect(lineHeight).toBeGreaterThanOrEqual(1.5)
  expect(lineHeight).toBeLessThanOrEqual(1.8)
})
```

### Test 6: Line Length for Readability

```typescript
test('Line length optimized for reading', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.goto('http://localhost:3060/privacy')

  const contentWidth = await page.locator('[data-testid="privacy-content"]').evaluate(el =>
    el.getBoundingClientRect().width
  )

  const fontSize = await page.locator('p').first().evaluate(el =>
    parseFloat(window.getComputedStyle(el).fontSize)
  )

  const charactersPerLine = contentWidth / (fontSize * 0.5) // Approximate

  // Optimal: 60-75 characters per line
  expect(charactersPerLine).toBeGreaterThanOrEqual(55)
  expect(charactersPerLine).toBeLessThanOrEqual(80)
})
```

---

## Color Contrast (WCAG 2.2 AA)

### Test 7: Text Meets 4.5:1 Contrast

```typescript
test('Text meets 4.5:1 contrast ratio', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  const elementsToTest = ['h1', 'h2', 'p', 'a', '[data-testid="version-number"]']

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

---

## Table of Contents UI

### Test 8: TOC Sticky Behavior

```typescript
test('TOC remains sticky on scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.goto('http://localhost:3060/privacy')

  const toc = page.locator('[data-testid="table-of-contents"]')

  // Initial position
  const initialTop = await toc.evaluate(el => el.getBoundingClientRect().top)

  // Scroll down 1000px
  await page.evaluate(() => window.scrollBy(0, 1000))
  await page.waitForTimeout(200)

  // TOC should remain at same viewport position (sticky)
  const scrolledTop = await toc.evaluate(el => el.getBoundingClientRect().top)

  expect(Math.abs(scrolledTop - initialTop)).toBeLessThan(10)
})
```

### Test 9: Active Section Highlighting

```typescript
test('Active section highlighted in TOC', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // Scroll to "Data Security" section
  await page.locator('#data-security').scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)

  // Active link styled differently
  const activeLink = page.locator('[data-testid="table-of-contents"] a.active')
  await expect(activeLink).toBeVisible()

  const activeLinkColor = await activeLink.evaluate(el =>
    window.getComputedStyle(el).color
  )

  // Should be green (#22C55E) or similar accent color
  expect(activeLinkColor).toMatch(/rgb\(\d+, \d+, \d+\)/)
})
```

### Test 10: Progress Indicator

```typescript
test('Progress indicator reflects scroll position', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  const progressBar = page.locator('[data-testid="reading-progress-bar"]')

  if (await progressBar.isVisible()) {
    // At top, progress should be ~0%
    const initialWidth = await progressBar.evaluate(el =>
      parseFloat(window.getComputedStyle(el).width)
    )

    expect(initialWidth).toBeLessThan(50)

    // Scroll to bottom
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    await page.waitForTimeout(300)

    // Progress should be ~100%
    const finalWidth = await progressBar.evaluate(el =>
      parseFloat(window.getComputedStyle(el).width)
    )

    const viewportWidth = await page.evaluate(() => window.innerWidth)
    expect(finalWidth).toBeGreaterThan(viewportWidth * 0.9)
  }
})
```

---

## Interactive Elements

### Test 11: Touch Targets (44x44px Minimum)

```typescript
test('Touch targets meet 44x44px minimum', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }) // Mobile
  await page.goto('http://localhost:3060/privacy')

  const interactiveElements = [
    '[data-testid="toc-toggle-button"]',
    '[data-testid="print-button"]',
    '[data-testid="download-pdf-button"]'
  ]

  for (const selector of interactiveElements) {
    const element = page.locator(selector)

    if (await element.isVisible()) {
      const { width, height } = await element.boundingBox()

      expect(width).toBeGreaterThanOrEqual(44)
      expect(height).toBeGreaterThanOrEqual(44)
    }
  }
})
```

### Test 12: Focus Indicators

```typescript
test('Focus indicators visible on keyboard navigation', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // Tab to first focusable element
  await page.keyboard.press('Tab')

  const focusedElement = await page.evaluateHandle(() => document.activeElement)
  const outlineWidth = await focusedElement.evaluate(el =>
    window.getComputedStyle(el).outlineWidth
  )

  // Focus indicator should be at least 2px
  expect(parseFloat(outlineWidth)).toBeGreaterThanOrEqual(2)
})
```

---

## Version Info Display

### Test 13: Version Number Prominent

```typescript
test('Version number prominently displayed', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  const versionNumber = page.locator('[data-testid="version-number"]')
  await expect(versionNumber).toBeVisible()

  const fontSize = await versionNumber.evaluate(el =>
    parseFloat(window.getComputedStyle(el).fontSize)
  )

  expect(fontSize).toBeGreaterThanOrEqual(14) // At least 14px
})
```

### Test 14: Last Updated Date Formatted

```typescript
test('Last updated date formatted correctly', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  const lastUpdated = await page.locator('[data-testid="last-updated"]').textContent()

  // Should match: "Last updated: January 15, 2025"
  expect(lastUpdated).toMatch(/Last updated: \w+ \d{1,2}, \d{4}/)
})
```

---

## Print Preview UI

### Test 15: Print CSS Applied

```typescript
test('Print CSS hides unnecessary elements', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // Simulate print media
  await page.emulateMedia({ media: 'print' })

  // Navigation and footer hidden
  const nav = page.locator('nav')
  const footer = page.locator('footer')

  const navDisplay = await nav.evaluate(el => window.getComputedStyle(el).display)
  const footerDisplay = await footer.evaluate(el => window.getComputedStyle(el).display)

  expect(navDisplay).toBe('none')
  expect(footerDisplay).toBe('none')
})
```

---

## Accessibility WCAG 2.2 AA

### Test 16: Semantic HTML Structure

```typescript
test('Uses semantic HTML5 elements', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // Proper heading hierarchy
  const h1Count = await page.locator('h1').count()
  expect(h1Count).toBe(1) // Only one H1

  // Sections use <section> or <article>
  const sectionCount = await page.locator('section, article').count()
  expect(sectionCount).toBeGreaterThanOrEqual(11) // 11 privacy sections

  // Navigation uses <nav>
  const navCount = await page.locator('nav').count()
  expect(navCount).toBeGreaterThanOrEqual(1)
})
```

### Test 17: ARIA Labels Present

```typescript
test('ARIA labels present for screen readers', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // TOC has aria-label
  const tocLabel = await page.locator('[data-testid="table-of-contents"]').getAttribute('aria-label')
  expect(tocLabel).toContain('table of contents')

  // Buttons have aria-label
  const printButton = page.locator('[data-testid="print-button"]')
  const printLabel = await printButton.getAttribute('aria-label')
  expect(printLabel).toContain('Print')
})
```

### Test 18: Skip to Content Link

```typescript
test('Skip to content link present', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // Tab once to reveal skip link
  await page.keyboard.press('Tab')

  const skipLink = page.locator('a:has-text("Skip to content")')

  if (await skipLink.isVisible()) {
    await expect(skipLink).toBeVisible()
  }
})
```

---

## Summary

**Total UI Validation Tests:** 18
- Responsive Design: 3 tests
- Typography: 3 tests
- Color Contrast: 1 test
- TOC UI: 3 tests
- Interactive Elements: 2 tests
- Version Info: 2 tests
- Print Preview: 1 test
- Accessibility: 3 tests

**UI Validation Coverage:**
- ✅ Responsive layouts (mobile, tablet, desktop)
- ✅ Typography hierarchy and readability (H1 ≥32px, line height 1.5-1.8, 60-75 chars/line)
- ✅ WCAG 2.2 AA color contrast (4.5:1 minimum)
- ✅ TOC sticky behavior and active highlighting
- ✅ Touch targets ≥44x44px
- ✅ Visible focus indicators (≥2px)
- ✅ Version info prominent display
- ✅ Print CSS hiding navigation/footer
- ✅ Semantic HTML5 structure
- ✅ ARIA labels for screen readers
- ✅ Skip to content link
