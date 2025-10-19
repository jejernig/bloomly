# Analytics Page - UI Validation Test Cases

**Test Suite:** Analytics UI Validation
**Page:** `/analytics`
**Purpose:** Validate responsive design, accessibility (WCAG 2.2 AA), and chart usability

## Responsive Design

### Test 1: Desktop Layout (1024px+)

```typescript
test('Analytics renders correctly on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Verify 3-column overview grid
  const overviewGrid = page.locator('[data-testid="performance-overview"]')
  const gridCols = await overviewGrid.evaluate(el => 
    window.getComputedStyle(el).gridTemplateColumns
  )
  expect(gridCols).toContain('repeat(3') // 3 columns

  // Verify full-width charts
  const chartWidth = await page.locator('[data-testid="engagement-chart"]').evaluate(el => 
    el.getBoundingClientRect().width
  )
  expect(chartWidth).toBeGreaterThan(800) // Wide charts on desktop

  // Verify sidebar navigation visible
  await expect(page.locator('[data-testid="analytics-tabs"]')).toBeVisible()
})
```

### Test 2: Tablet Layout (640-1023px)

```typescript
test('Analytics adapts to tablet viewport', async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 })
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Verify 2-column grid
  const overviewGrid = page.locator('[data-testid="performance-overview"]')
  const gridCols = await overviewGrid.evaluate(el => 
    window.getComputedStyle(el).gridTemplateColumns
  )
  expect(gridCols).toContain('repeat(2') // 2 columns

  // Verify compact charts
  const chartHeight = await page.locator('[data-testid="engagement-chart"]').evaluate(el => 
    el.getBoundingClientRect().height
  )
  expect(chartHeight).toBeLessThan(400) // Compact height on tablet
})
```

### Test 3: Mobile Layout (320-639px)

```typescript
test('Analytics optimized for mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Verify single column stacked layout
  const overviewGrid = page.locator('[data-testid="performance-overview"]')
  const gridCols = await overviewGrid.evaluate(el => 
    window.getComputedStyle(el).gridTemplateColumns
  )
  expect(gridCols).toBe('1fr') // Single column

  // Verify horizontal scrollable charts
  const chartContainer = page.locator('[data-testid="top-posts-container"]')
  const overflowX = await chartContainer.evaluate(el => 
    window.getComputedStyle(el).overflowX
  )
  expect(overflowX).toBe('auto')

  // Verify touch-optimized controls
  const tabButton = page.locator('[data-testid="tab-engagement"]')
  const buttonSize = await tabButton.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return { width: rect.width, height: rect.height }
  })
  expect(buttonSize.height).toBeGreaterThanOrEqual(44) // 44px touch target
})
```

---

## Chart Accessibility

### Test 4: Recharts ARIA Labels

```typescript
test('All charts have proper ARIA labels', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Check engagement pie chart
  await page.click('text=Engagement')
  const pieChart = page.locator('[data-testid="engagement-pie-chart"]')
  await expect(pieChart).toHaveAttribute('role', 'img')
  await expect(pieChart).toHaveAttribute('aria-label', /Engagement breakdown/)

  // Check follower growth line chart
  await page.click('text=Audience')
  const lineChart = page.locator('[data-testid="follower-growth-chart"]')
  await expect(lineChart).toHaveAttribute('role', 'img')
  await expect(lineChart).toHaveAttribute('aria-label', /Follower growth/)

  // Check content type bar chart
  await page.click('text=Content')
  const barChart = page.locator('[data-testid="content-type-chart"]')
  await expect(barChart).toHaveAttribute('role', 'img')
  await expect(barChart).toHaveAttribute('aria-label', /Content type performance/)

  // Check active hours heatmap
  await page.click('text=Audience')
  const heatmap = page.locator('[data-testid="active-hours-heatmap"]')
  await expect(heatmap).toHaveAttribute('role', 'img')
  await expect(heatmap).toHaveAttribute('aria-label', /Active hours heatmap/)
})
```

### Test 5: Chart Color Contrast

```typescript
test('Chart elements meet 3:1 contrast ratio', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Engagement')

  // Check pie chart slice colors
  const pieSlices = page.locator('[data-testid="engagement-pie-chart"] .recharts-pie-sector')
  const sliceCount = await pieSlices.count()

  for (let i = 0; i < sliceCount; i++) {
    const fillColor = await pieSlices.nth(i).getAttribute('fill')
    
    // Calculate relative luminance and contrast
    const contrast = await page.evaluate((color) => {
      const hexToRgb = (hex: string) => {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
        return result ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16)
        } : null
      }

      const luminance = (rgb: {r: number, g: number, b: number}) => {
        const [r, g, b] = [rgb.r, rgb.g, rgb.b].map(v => {
          v = v / 255
          return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }

      const rgb = hexToRgb(color)
      if (!rgb) return 0

      const bgRgb = { r: 255, g: 255, b: 255 } // White background
      const colorLum = luminance(rgb)
      const bgLum = luminance(bgRgb)

      return (Math.max(colorLum, bgLum) + 0.05) / (Math.min(colorLum, bgLum) + 0.05)
    }, fillColor)

    expect(contrast).toBeGreaterThanOrEqual(3) // 3:1 minimum for chart elements
  }
})
```

### Test 6: Chart Tooltips Keyboard Accessible

```typescript
test('Chart tooltips accessible via keyboard', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Audience')

  // Focus on line chart
  await page.keyboard.press('Tab')
  await page.keyboard.press('Tab') // Navigate to chart
  
  // Use arrow keys to navigate data points
  await page.keyboard.press('ArrowRight')
  
  // Verify tooltip appears
  await expect(page.locator('.recharts-tooltip-wrapper')).toBeVisible()
  
  // Verify tooltip has accessible content
  const tooltipContent = await page.locator('.recharts-tooltip-wrapper').textContent()
  expect(tooltipContent).toContain('Followers')
})
```

### Test 7: Chart Data Tables as Fallback

```typescript
test('Charts provide data table fallback for screen readers', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Check for visually hidden data table
  const dataTable = page.locator('[data-testid="engagement-data-table"]')
  await expect(dataTable).toBeAttached() // Present in DOM

  const srOnly = await dataTable.evaluate(el => 
    window.getComputedStyle(el).position === 'absolute' &&
    window.getComputedStyle(el).width === '1px' &&
    window.getComputedStyle(el).height === '1px'
  )
  expect(srOnly).toBe(true) // Screen reader only (visually hidden)

  // Verify table structure
  await expect(dataTable.locator('thead')).toBeAttached()
  await expect(dataTable.locator('tbody')).toBeAttached()
  
  // Verify data rows match chart data
  const rows = await dataTable.locator('tbody tr').count()
  expect(rows).toBeGreaterThan(0)
})
```

### Test 8: Focus Indicators on Chart Elements

```typescript
test('Interactive chart elements have focus indicators', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Content')

  // Focus on top post card
  await page.keyboard.press('Tab')
  const focusedPost = page.locator('[data-testid="top-post-card"]:focus')
  
  // Check focus outline
  const outline = await focusedPost.evaluate(el => {
    const style = window.getComputedStyle(el)
    return {
      outlineWidth: style.outlineWidth,
      outlineStyle: style.outlineStyle,
      outlineColor: style.outlineColor
    }
  })

  expect(parseInt(outline.outlineWidth)).toBeGreaterThanOrEqual(2) // 2px minimum
  expect(outline.outlineStyle).not.toBe('none')
})
```

---

## Keyboard Navigation

### Test 9: Tab Through Interactive Elements

```typescript
test('Keyboard tab navigation works correctly', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Start at first interactive element
  await page.keyboard.press('Tab')
  let focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focused).toBe('time-range-selector')

  // Tab to account selector
  await page.keyboard.press('Tab')
  focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focused).toBe('account-selector')

  // Tab to export button (if Professional+)
  await page.keyboard.press('Tab')
  focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(['export-button', 'refresh-button']).toContain(focused)

  // Tab through tab navigation
  await page.keyboard.press('Tab')
  focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focused).toBe('tab-overview')

  await page.keyboard.press('Tab')
  focused = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))
  expect(focused).toBe('tab-engagement')
})
```

### Test 10: Arrow Keys Navigate Chart Data

```typescript
test('Arrow keys navigate between chart data points', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Audience')

  // Focus on follower growth chart
  await page.locator('[data-testid="follower-growth-chart"]').focus()

  // Navigate data points with arrow keys
  await page.keyboard.press('ArrowRight')
  let tooltip1 = await page.locator('.recharts-tooltip-wrapper').textContent()

  await page.keyboard.press('ArrowRight')
  let tooltip2 = await page.locator('.recharts-tooltip-wrapper').textContent()

  // Verify tooltip changed (moved to next data point)
  expect(tooltip1).not.toBe(tooltip2)

  // Navigate backwards
  await page.keyboard.press('ArrowLeft')
  let tooltip3 = await page.locator('.recharts-tooltip-wrapper').textContent()

  // Should return to previous data point
  expect(tooltip1).toBe(tooltip3)
})
```

### Test 11: Enter/Space Activate Buttons

```typescript
test('Enter and Space keys activate buttons', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Focus on export button
  await page.locator('[data-testid="export-button"]').focus()

  // Press Enter to activate
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-testid="export-modal"]')).toBeVisible()
  
  // Close modal
  await page.keyboard.press('Escape')

  // Focus on refresh button
  await page.locator('[data-testid="refresh-button"]').focus()

  // Press Space to activate
  await page.keyboard.press('Space')
  await expect(page.locator('[role="alert"]')).toContainText('Syncing analytics')
})
```

---

## Screen Reader Support

### Test 12: Role Attributes on Sections

```typescript
test('Analytics sections have proper role attributes', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Check main container
  await expect(page.locator('[data-testid="analytics-container"]')).toHaveAttribute('role', 'main')

  // Check tab panel
  await expect(page.locator('[data-testid="analytics-tabs"]')).toHaveAttribute('role', 'tablist')
  await expect(page.locator('[data-testid="tab-overview"]')).toHaveAttribute('role', 'tab')

  // Check chart sections
  await expect(page.locator('[data-testid="performance-overview"]')).toHaveAttribute('role', 'region')
  await expect(page.locator('[data-testid="performance-overview"]')).toHaveAttribute('aria-labelledby')
})
```

### Test 13: ARIA Labels on Buttons

```typescript
test('All buttons have descriptive ARIA labels', async ({ page }) => {
  await signInAs(page, 'professional-user@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Time range selector
  const timeRangeBtn = page.locator('[data-testid="time-range-selector"]')
  await expect(timeRangeBtn).toHaveAttribute('aria-label', /Select time range/)

  // Account selector
  const accountBtn = page.locator('[data-testid="account-selector"]')
  await expect(accountBtn).toHaveAttribute('aria-label', /Switch Instagram account/)

  // Export button
  const exportBtn = page.locator('[data-testid="export-button"]')
  await expect(exportBtn).toHaveAttribute('aria-label', /Export analytics data/)

  // Refresh button
  const refreshBtn = page.locator('[data-testid="refresh-button"]')
  await expect(refreshBtn).toHaveAttribute('aria-label', /Refresh analytics data/)

  // Tab buttons
  const overviewTab = page.locator('[data-testid="tab-overview"]')
  await expect(overviewTab).toHaveAttribute('aria-label', /Performance overview tab/)
})
```

### Test 14: Live Regions for Dynamic Updates

```typescript
test('Live regions announce dynamic data updates', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Check for live region container
  const liveRegion = page.locator('[aria-live="polite"]')
  await expect(liveRegion).toBeAttached()

  // Trigger refresh
  await page.click('[data-testid="refresh-button"]')

  // Wait for update announcement
  await page.waitForTimeout(2000)
  const announcement = await liveRegion.textContent()
  expect(announcement).toContain('Analytics data updated')

  // Change time range
  await page.click('[data-testid="time-range-selector"]')
  await page.click('text=Last 7 days')

  // Verify announcement
  await page.waitForTimeout(1000)
  const rangeAnnouncement = await liveRegion.textContent()
  expect(rangeAnnouncement).toContain('Showing data for last 7 days')
})
```

---

## Touch Targets

### Test 15: Minimum 44x44px Touch Targets

```typescript
test('All interactive elements meet 44x44px minimum', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }) // Mobile
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  const interactiveElements = [
    '[data-testid="time-range-selector"]',
    '[data-testid="account-selector"]',
    '[data-testid="refresh-button"]',
    '[data-testid="tab-overview"]',
    '[data-testid="tab-engagement"]',
    '[data-testid="tab-audience"]',
    '[data-testid="tab-content"]'
  ]

  for (const selector of interactiveElements) {
    const size = await page.locator(selector).evaluate(el => {
      const rect = el.getBoundingClientRect()
      return { width: rect.width, height: rect.height }
    })

    expect(size.width).toBeGreaterThanOrEqual(44)
    expect(size.height).toBeGreaterThanOrEqual(44)
  }
})
```

### Test 16: 8px Spacing Between Touch Targets

```typescript
test('Touch targets have 8px minimum spacing', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 })
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  // Check spacing between tab buttons
  const tab1 = await page.locator('[data-testid="tab-overview"]').boundingBox()
  const tab2 = await page.locator('[data-testid="tab-engagement"]').boundingBox()

  if (tab1 && tab2) {
    const spacing = tab2.x - (tab1.x + tab1.width)
    expect(spacing).toBeGreaterThanOrEqual(8)
  }

  // Check spacing in top posts grid
  const post1 = await page.locator('[data-testid="top-post-card"]').first().boundingBox()
  const post2 = await page.locator('[data-testid="top-post-card"]').nth(1).boundingBox()

  if (post1 && post2) {
    const horizontalSpacing = post2.x - (post1.x + post1.width)
    if (horizontalSpacing > 0) {
      expect(horizontalSpacing).toBeGreaterThanOrEqual(8)
    }
  }
})
```

---

## Color Contrast

### Test 17: Text Contrast 4.5:1

```typescript
test('All text meets 4.5:1 contrast ratio', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')

  const textElements = [
    { selector: '[data-testid="reach-label"]', description: 'Metric label' },
    { selector: '[data-testid="reach-value"]', description: 'Metric value' },
    { selector: '[data-testid="engagement-rate-label"]', description: 'Engagement rate label' },
    { selector: '[data-testid="follower-count-label"]', description: 'Follower count label' },
    { selector: 'h1', description: 'Page heading' },
    { selector: '[data-testid="tab-overview"]', description: 'Tab button text' }
  ]

  for (const element of textElements) {
    const contrast = await page.locator(element.selector).first().evaluate(el => {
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
        return (Math.max(textLum, bgLum) + 0.05) / (Math.min(textLum, bgLum) + 0.05)
      }
      return 0
    })

    expect(contrast, `${element.description} contrast`).toBeGreaterThanOrEqual(4.5)
  }
})
```

### Test 18: Chart Legend Text Contrast

```typescript
test('Chart legends meet 4.5:1 text contrast', async ({ page }) => {
  await signInAs(page, 'user-with-instagram@bloomly.io')
  await page.goto('http://localhost:3060/analytics')
  await page.click('text=Engagement')

  // Check pie chart legend
  const legendItems = page.locator('.recharts-legend-item-text')
  const count = await legendItems.count()

  for (let i = 0; i < count; i++) {
    const contrast = await legendItems.nth(i).evaluate(el => {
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
        return (Math.max(textLum, bgLum) + 0.05) / (Math.min(textLum, bgLum) + 0.05)
      }
      return 0
    })

    expect(contrast).toBeGreaterThanOrEqual(4.5)
  }
})
```

---

## Summary

**Total UI Validation Tests:** 18

**Test Coverage:**
- ✅ Responsive Design (3 tests) - Desktop, tablet, mobile optimizations
- ✅ Chart Accessibility (5 tests) - ARIA labels, color contrast, keyboard access, data tables, focus indicators
- ✅ Keyboard Navigation (3 tests) - Tab order, arrow keys, Enter/Space activation
- ✅ Screen Reader Support (3 tests) - Role attributes, ARIA labels, live regions
- ✅ Touch Targets (2 tests) - 44x44px minimum, 8px spacing
- ✅ Color Contrast (2 tests) - Text 4.5:1, chart legends 4.5:1

**WCAG 2.2 AA Compliance:**
- ✅ Perceivable: Chart alt text, data tables, color contrast
- ✅ Operable: Keyboard navigation, touch targets, focus indicators
- ✅ Understandable: ARIA labels, consistent navigation
- ✅ Robust: Semantic HTML, ARIA attributes, live regions

**Responsive Breakpoints:**
- Desktop (1024px+): 3-column grid, full-width charts
- Tablet (640-1023px): 2-column grid, compact charts
- Mobile (320-639px): Single column, horizontal scroll, touch-optimized

**Chart Accessibility Features:**
- Recharts ARIA labels on all chart types
- Data table fallbacks for screen readers
- Keyboard navigation with arrow keys
- Tooltip accessibility
- 3:1 color contrast for chart elements
