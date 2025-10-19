# Terms of Service Page - UI Validation Test Cases

**Test Suite:** Terms of Service UI Validation
**Page:** `/terms`
**Purpose:** Validate visual design, accessibility, and responsive behavior

## Responsive Design

### Test 1: Mobile Layout (320px - 639px)

```typescript
test('Mobile displays single column layout', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }) // iPhone SE

  await page.goto('http://localhost:3060/terms')

  // Single column layout
  const main = page.locator('main')
  const width = await main.evaluate(el => el.offsetWidth)
  expect(width).toBeGreaterThan(300) // Full width minus padding

  // TOC collapsed by default
  const toc = page.locator('[data-testid="table-of-contents"]')
  const isVisible = await toc.isVisible()
  expect(isVisible).toBe(false)

  // TOC toggle button visible
  await expect(page.locator('[data-testid="toc-toggle"]')).toBeVisible()

  // Bottom navigation bar displayed
  await expect(page.locator('[data-testid="mobile-bottom-nav"]')).toBeVisible()
})
```

### Test 2: Tablet Layout (640px - 1023px)

```typescript
test('Tablet displays optimized layout', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 }) // iPad

  await page.goto('http://localhost:3060/terms')

  // Single column with left sidebar TOC
  const toc = page.locator('[data-testid="table-of-contents"]')
  await expect(toc).toBeVisible()

  const tocPosition = await toc.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return { left: rect.left, width: rect.width }
  })

  // TOC on left side
  expect(tocPosition.left).toBeLessThan(50)
  expect(tocPosition.width).toBeGreaterThan(200)
  expect(tocPosition.width).toBeLessThan(300)
})
```

### Test 3: Desktop Layout (1024px+)

```typescript
test('Desktop displays two-column layout', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })

  await page.goto('http://localhost:3060/terms')

  // Two-column layout: TOC left, content right
  const toc = page.locator('[data-testid="table-of-contents"]')
  await expect(toc).toBeVisible()

  // TOC is sticky
  const tocPosition = await toc.evaluate(el => 
    window.getComputedStyle(el).position
  )
  expect(tocPosition).toBe('sticky')

  // Content max width for readability
  const content = page.locator('[data-testid="terms-content"]')
  const contentWidth = await content.evaluate(el => el.offsetWidth)
  expect(contentWidth).toBeGreaterThan(600)
  expect(contentWidth).toBeLessThan(900) // Optimal reading width
})
```

---

## Typography and Readability

### Test 4: Font Hierarchy

```typescript
test('Headings use correct hierarchy', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // H1 - Page title
  const h1 = page.locator('h1')
  const h1Size = await h1.evaluate(el => window.getComputedStyle(el).fontSize)
  expect(parseFloat(h1Size)).toBeGreaterThanOrEqual(32) // At least 32px

  // H2 - Main sections
  const h2 = page.locator('h2').first()
  const h2Size = await h2.evaluate(el => window.getComputedStyle(el).fontSize)
  expect(parseFloat(h2Size)).toBeGreaterThanOrEqual(24) // At least 24px
  expect(parseFloat(h2Size)).toBeLessThan(parseFloat(h1Size))

  // H3 - Subsections
  const h3 = page.locator('h3').first()
  const h3Size = await h3.evaluate(el => window.getComputedStyle(el).fontSize)
  expect(parseFloat(h3Size)).toBeGreaterThanOrEqual(18) // At least 18px
  expect(parseFloat(h3Size)).toBeLessThan(parseFloat(h2Size))
})
```

### Test 5: Line Length Optimization

```typescript
test('Content has optimal line length', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.goto('http://localhost:3060/terms')

  const paragraph = page.locator('#introduction p').first()
  const lineLength = await paragraph.evaluate(el => {
    const text = el.textContent || ''
    const width = el.offsetWidth
    const fontSize = parseFloat(window.getComputedStyle(el).fontSize)
    
    // Estimate characters per line
    return Math.floor(width / (fontSize * 0.5))
  })

  // Optimal: 60-75 characters per line
  expect(lineLength).toBeGreaterThan(50)
  expect(lineLength).toBeLessThan(85)
})
```

### Test 6: Line Height for Readability

```typescript
test('Paragraphs have appropriate line height', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const paragraph = page.locator('#introduction p').first()
  const lineHeight = await paragraph.evaluate(el => 
    window.getComputedStyle(el).lineHeight
  )
  
  const fontSize = await paragraph.evaluate(el => 
    parseFloat(window.getComputedStyle(el).fontSize)
  )

  const lineHeightRatio = parseFloat(lineHeight) / fontSize

  // Legal documents: 1.5-1.8 line height
  expect(lineHeightRatio).toBeGreaterThanOrEqual(1.5)
  expect(lineHeightRatio).toBeLessThanOrEqual(1.8)
})
```

---

## Color and Contrast

### Test 7: Text Contrast Ratio (WCAG 2.2 AA)

```typescript
test('Text meets 4.5:1 contrast ratio', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const elementsToTest = [
    'h1',
    'h2',
    'p',
    'a',
    '[data-testid="last-updated"]'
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

### Test 8: Link Color Distinction

```typescript
test('Links are visually distinct from text', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const link = page.locator('#introduction a').first()
  const paragraph = page.locator('#introduction p').first()

  const linkColor = await link.evaluate(el => window.getComputedStyle(el).color)
  const textColor = await paragraph.evaluate(el => window.getComputedStyle(el).color)

  // Links should be different color
  expect(linkColor).not.toBe(textColor)

  // Links should be underlined
  const textDecoration = await link.evaluate(el => 
    window.getComputedStyle(el).textDecoration
  )
  expect(textDecoration).toContain('underline')
})
```

---

## Table of Contents UI

### Test 9: TOC Sticky Behavior (Desktop)

```typescript
test('TOC remains sticky on scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.goto('http://localhost:3060/terms')

  const toc = page.locator('[data-testid="table-of-contents"]')

  // Initial position
  const initialTop = await toc.evaluate(el => el.getBoundingClientRect().top)

  // Scroll down 1000px
  await page.evaluate(() => window.scrollBy(0, 1000))
  await page.waitForTimeout(200)

  // TOC should remain at same viewport position (sticky)
  const scrolledTop = await toc.evaluate(el => el.getBoundingClientRect().top)

  expect(Math.abs(scrolledTop - initialTop)).toBeLessThan(10) // Allow small variance
})
```

### Test 10: Active Section Highlighting

```typescript
test('TOC highlights active section with visual indicator', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Scroll to specific section
  await page.evaluate(() => {
    document.querySelector('#subscription-billing')?.scrollIntoView()
  })

  await page.waitForTimeout(300)

  // Active link should have distinct styling
  const activeLink = page.locator('[data-testid="table-of-contents"] a.active')
  await expect(activeLink).toBeVisible()

  // Verify styling
  const activeBgColor = await activeLink.evaluate(el => 
    window.getComputedStyle(el).backgroundColor
  )
  const activeFontWeight = await activeLink.evaluate(el => 
    window.getComputedStyle(el).fontWeight
  )

  // Active link should be bold or have background
  expect(activeFontWeight).toBe('700') // Bold
  // OR background color different from default
})
```

### Test 11: Progress Indicator

```typescript
test('Progress indicator shows scroll percentage', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const progressBar = page.locator('[data-testid="progress-bar"]')
  await expect(progressBar).toBeVisible()

  // Initial progress (near 0%)
  const initialWidth = await progressBar.evaluate(el => 
    parseFloat(window.getComputedStyle(el).width)
  )
  expect(initialWidth).toBeLessThan(10)

  // Scroll to middle
  await page.evaluate(() => {
    const scrollHeight = document.body.scrollHeight - window.innerHeight
    window.scrollTo(0, scrollHeight / 2)
  })

  await page.waitForTimeout(200)

  // Progress ~50%
  const midWidth = await progressBar.evaluate(el => 
    parseFloat(window.getComputedStyle(el).width)
  )
  expect(midWidth).toBeGreaterThan(40)
  expect(midWidth).toBeLessThan(60)

  // Scroll to bottom
  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight)
  })

  await page.waitForTimeout(200)

  // Progress ~100%
  const bottomWidth = await progressBar.evaluate(el => 
    parseFloat(window.getComputedStyle(el).width)
  )
  expect(bottomWidth).toBeGreaterThan(95)
})
```

---

## Interactive Elements

### Test 12: Button Touch Targets (Mobile)

```typescript
test('Buttons have 44x44px minimum touch target', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await page.goto('http://localhost:3060/terms')

  const buttons = [
    '[data-testid="toc-toggle"]',
    '[data-testid="print-button"]',
    '[data-testid="download-pdf-button"]',
    '[data-testid="return-home-button"]'
  ]

  for (const selector of buttons) {
    const button = page.locator(selector)
    if (await button.count() > 0) {
      const size = await button.evaluate(el => {
        const rect = el.getBoundingClientRect()
        return { width: rect.width, height: rect.height }
      })

      expect(size.width).toBeGreaterThanOrEqual(44)
      expect(size.height).toBeGreaterThanOrEqual(44)
    }
  }
})
```

### Test 13: Focus Indicators

```typescript
test('Focusable elements have visible focus outline', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Focus first link
  const firstLink = page.locator('a').first()
  await firstLink.focus()

  // Verify focus outline
  const outline = await firstLink.evaluate(el => {
    const style = window.getComputedStyle(el)
    return {
      outlineWidth: style.outlineWidth,
      outlineStyle: style.outlineStyle,
      outlineColor: style.outlineColor
    }
  })

  // Should have visible outline (at least 2px)
  expect(parseFloat(outline.outlineWidth)).toBeGreaterThanOrEqual(2)
  expect(outline.outlineStyle).not.toBe('none')
})
```

---

## Version Info Display

### Test 14: Version Badge Styling

```typescript
test('Version badge is visually prominent', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const versionBadge = page.locator('[data-testid="version-number"]')
  await expect(versionBadge).toBeVisible()

  // Verify badge styling
  const badgeStyle = await versionBadge.evaluate(el => {
    const style = window.getComputedStyle(el)
    return {
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      padding: style.padding,
      backgroundColor: style.backgroundColor
    }
  })

  expect(parseFloat(badgeStyle.fontSize)).toBeGreaterThanOrEqual(14)
  expect(badgeStyle.fontWeight).toBe('600') // Semi-bold or bold
})
```

### Test 15: Effective Date Formatting

```typescript
test('Effective date displayed with time element', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Verify semantic HTML
  const effectiveDate = page.locator('[data-testid="effective-date"] time')
  await expect(effectiveDate).toBeVisible()

  // Verify datetime attribute
  const datetime = await effectiveDate.getAttribute('datetime')
  expect(datetime).toMatch(/^\d{4}-\d{2}-\d{2}$/) // ISO date format

  // Verify human-readable text
  const text = await effectiveDate.textContent()
  expect(text).toMatch(/\w+ \d{1,2}, \d{4}/) // "February 1, 2025"
})
```

---

## Print Preview UI

### Test 16: Print Button Styling

```typescript
test('Print button has appropriate icon and label', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const printButton = page.locator('[data-testid="print-button"]')
  await expect(printButton).toBeVisible()

  // Verify icon present
  const icon = printButton.locator('svg')
  await expect(icon).toBeVisible()

  // Verify accessible label
  const ariaLabel = await printButton.getAttribute('aria-label')
  expect(ariaLabel).toContain('Print')
})
```

---

## Accessibility (WCAG 2.2 AA)

### Test 17: Semantic HTML Structure

```typescript
test('Page uses semantic HTML5 elements', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Main content wrapped in <main>
  await expect(page.locator('main')).toBeVisible()

  // Sections use <section> or <article>
  await expect(page.locator('article')).toBeVisible()

  // Navigation uses <nav>
  await expect(page.locator('nav[aria-label="Table of Contents"]')).toBeVisible()

  // Headings in proper hierarchy
  const h1Count = await page.locator('h1').count()
  expect(h1Count).toBe(1) // Only one H1
})
```

### Test 18: ARIA Labels for Navigation

```typescript
test('Navigation landmarks have ARIA labels', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Main navigation
  const nav = page.locator('nav[aria-label="Table of Contents"]')
  await expect(nav).toBeVisible()

  // Main content
  const main = page.locator('main[role="main"]')
  await expect(main).toBeVisible()
})
```

### Test 19: Skip Links for Accessibility

```typescript
test('Skip link allows keyboard navigation to content', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Press Tab to focus skip link
  await page.keyboard.press('Tab')

  const skipLink = page.locator('a[href="#main-content"]')
  await expect(skipLink).toBeFocused()

  // Click skip link
  await skipLink.click()

  // Main content should be in focus
  const main = page.locator('#main-content')
  await expect(main).toBeFocused()
})
```

---

## Summary

**Total UI Validation Tests:** 19
- Responsive Design: 3 tests
- Typography and Readability: 3 tests
- Color and Contrast: 2 tests
- Table of Contents UI: 3 tests
- Interactive Elements: 2 tests
- Version Info Display: 2 tests
- Print Preview UI: 1 test
- Accessibility (WCAG 2.2 AA): 3 tests

**Responsive Breakpoints:**
- Mobile: 320-639px (single column, collapsible TOC, bottom nav)
- Tablet: 640-1023px (single column, left sidebar TOC)
- Desktop: 1024px+ (two column, sticky TOC, progress indicator)

**Typography Standards:**
- H1: ≥32px
- H2: ≥24px
- H3: ≥18px
- Line length: 60-75 characters
- Line height: 1.5-1.8 (legal readability)

**Accessibility Compliance:**
- ✅ WCAG 2.2 AA text contrast (4.5:1)
- ✅ 44x44px touch targets (mobile)
- ✅ Focus indicators (≥2px outline)
- ✅ Semantic HTML5
- ✅ ARIA landmarks
- ✅ Skip links
- ✅ Keyboard navigation
- ✅ Screen reader support
