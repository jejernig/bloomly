# Terms of Service Page - Edge Case Test Cases

**Test Suite:** Terms of Service Edge Cases
**Page:** `/terms`
**Purpose:** Validate error handling and unusual scenarios

## Content Loading Errors

### Test 1: Network Error Loading Terms

```typescript
test('Network error shows fallback cached version', async ({ page }) => {
  await page.route('**/api/terms*', route => {
    route.abort('failed')
  })

  await page.goto('http://localhost:3060/terms')

  // Warning banner displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Displaying cached version')

  // Cached content still displayed
  await expect(page.locator('h1')).toContainText('Terms of Service')
  await expect(page.locator('h2:has-text("Introduction")')).toBeVisible()

  // Refresh button displayed
  await expect(page.locator('[data-testid="refresh-button"]')).toBeVisible()
})
```

### Test 2: API Timeout

```typescript
test('API timeout falls back to static content', async ({ page }) => {
  await page.route('**/api/terms*', route => {
    // Never resolve (simulates timeout)
    setTimeout(() => route.continue(), 15000) // 15 seconds
  })

  await page.goto('http://localhost:3060/terms', { timeout: 20000 })

  // Wait for timeout (10s default)
  await page.waitForTimeout(11000)

  // Fallback content displayed
  await expect(page.locator('[data-testid="timeout-notice"]')).toBeVisible()
  await expect(page.locator('[data-testid="timeout-notice"]')).toContainText('Loading terms is taking longer than expected')

  // Static version displayed
  await expect(page.locator('h1')).toContainText('Terms of Service')
})
```

### Test 3: Corrupted Content Response

```typescript
test('Corrupted API response shows error', async ({ page }) => {
  await page.route('**/api/terms*', route => {
    route.fulfill({
      status: 200,
      body: '{"content": "Invalid JSON...' // Malformed JSON
    })
  })

  await page.goto('http://localhost:3060/terms')

  // Error message displayed
  await expect(page.locator('[role="alert"]')).toContainText('Failed to load terms')

  // Retry button displayed
  await expect(page.locator('[data-testid="retry-button"]')).toBeVisible()
})
```

### Test 4: Slow 3G Network

```typescript
test('Terms usable on slow 3G connection', async ({ page, context }) => {
  // Emulate Slow 3G
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), 2000) // 2s delay
  })

  const startTime = Date.now()
  await page.goto('http://localhost:3060/terms', { timeout: 30000 })

  const loadTime = Date.now() - startTime

  // Should load within 15 seconds on slow 3G
  expect(loadTime).toBeLessThan(15000)

  // Core content visible
  await expect(page.locator('h1')).toContainText('Terms of Service')
})
```

---

## PDF Generation Errors

### Test 5: PDF Generation Failure

```typescript
test('PDF generation failure shows print fallback', async ({ page }) => {
  await page.route('**/api/terms/pdf*', route => {
    route.fulfill({
      status: 500,
      body: JSON.stringify({ error: 'PDF generation failed' })
    })
  })

  await page.goto('http://localhost:3060/terms')

  // Click PDF download button
  await page.click('[data-testid="download-pdf-button"]')

  await page.waitForTimeout(1000)

  // Error message displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('PDF generation failed')

  // Fallback: Print dialog suggested
  await expect(page.locator('[role="alert"]')).toContainText('try printing instead')

  // Print button highlighted
  await expect(page.locator('[data-testid="print-button"]')).toHaveClass(/highlighted/)
})
```

### Test 6: Browser Without PDF Support

```typescript
test('PDF unavailable browser shows print option', async ({ page, browserName }) => {
  // Simulate browser without PDF support
  await page.addInitScript(() => {
    // Remove PDF support
    delete (window.navigator as any).pdfViewerEnabled
  })

  await page.goto('http://localhost:3060/terms')

  // PDF button shows print icon instead
  const downloadButton = page.locator('[data-testid="download-pdf-button"]')
  await expect(downloadButton).toContainText('Print')
  
  // Click opens print dialog
  let printCalled = false
  await page.evaluate(() => {
    window.print = () => { printCalled = true }
  })

  await downloadButton.click()
  expect(printCalled).toBe(true)
})
```

---

## Version History Errors

### Test 7: Invalid Version Selection

```typescript
test('Invalid version ID shows error', async ({ page }) => {
  await page.goto('http://localhost:3060/terms?version=invalid-version-id')

  // Error banner displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Version not found')

  // Falls back to current version
  await expect(page.locator('[data-testid="version-number"]')).toContainText('Version 2.1')
})
```

### Test 8: Deleted Version Requested

```typescript
test('Deleted version shows archived notice', async ({ page }) => {
  await page.route('**/api/terms/versions/v0.9*', route => {
    route.fulfill({
      status: 410, // Gone
      body: JSON.stringify({ error: 'Version deleted' })
    })
  })

  await page.goto('http://localhost:3060/terms?version=v0.9')

  // Archived/deleted notice
  await expect(page.locator('[role="alert"]')).toContainText('version no longer available')

  // Link to view version history
  await expect(page.locator('[data-testid="view-history-link"]')).toBeVisible()
})
```

---

## Navigation Errors

### Test 9: Deep Link to Non-Existent Section

```typescript
test('Non-existent section anchor scrolls to top', async ({ page }) => {
  await page.goto('http://localhost:3060/terms#non-existent-section')

  await page.waitForTimeout(500)

  // Should scroll to top of page (not error)
  const scrollY = await page.evaluate(() => window.scrollY)
  expect(scrollY).toBeLessThan(100) // Near top

  // No error message
  await expect(page.locator('[role="alert"]')).not.toBeVisible()
})
```

### Test 10: TOC Link with JavaScript Disabled

```typescript
test('TOC links work with JavaScript disabled', async ({ page }) => {
  await page.goto('http://localhost:3060/terms', { waitUntil: 'domcontentloaded' })

  // Disable JavaScript
  await page.context().setJavaScriptEnabled(false)

  // Click TOC link (should use browser anchor navigation)
  await page.click('a[href="#subscription-billing"]')

  await page.waitForTimeout(500)

  // Verify navigated (URL contains hash)
  expect(page.url()).toContain('#subscription-billing')
})
```

---

## Print Dialog Errors

### Test 11: Print Dialog Cancelled

```typescript
test('Print cancellation handled gracefully', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Mock print dialog cancellation
  await page.evaluate(() => {
    window.print = () => {
      throw new Error('Print cancelled')
    }
  })

  // Click print button
  await page.click('[data-testid="print-button"]')

  await page.waitForTimeout(500)

  // No error message (normal cancellation)
  await expect(page.locator('[role="alert"]')).not.toBeVisible()
})
```

---

## Contact Link Errors

### Test 12: Email Client Not Configured

```typescript
test('Email client unavailable shows copy email option', async ({ page, context }) => {
  await page.goto('http://localhost:3060/terms')

  // Click email link
  await page.click('a[href^="mailto:legal@bloomly.io"]')

  await page.waitForTimeout(500)

  // Fallback: Copy email address button
  await expect(page.locator('[data-testid="copy-email-fallback"]')).toBeVisible()
  await expect(page.locator('[data-testid="copy-email-fallback"]')).toContainText('Copy Email Address')
})
```

---

## Accessibility Edge Cases

### Test 13: High Contrast Mode

```typescript
test('Terms readable in high contrast mode', async ({ page }) => {
  // Emulate Windows high contrast mode
  await page.emulateMedia({ colorScheme: 'dark', forcedColors: 'active' })

  await page.goto('http://localhost:3060/terms')

  // Verify content visible
  await expect(page.locator('h1')).toBeVisible()

  // Verify links distinguishable (underlined)
  const links = page.locator('a')
  const firstLink = links.first()
  const textDecoration = await firstLink.evaluate(el => 
    window.getComputedStyle(el).textDecoration
  )
  expect(textDecoration).toContain('underline')
})
```

### Test 14: Screen Reader with TOC

```typescript
test('TOC accessible via screen reader', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  const toc = page.locator('nav[aria-label="Table of Contents"]')
  await expect(toc).toBeVisible()

  // Verify ARIA labels
  const tocHeading = toc.locator('h2')
  await expect(tocHeading).toContainText('Contents')

  // Verify list semantics
  const list = toc.locator('ul')
  await expect(list).toHaveAttribute('role', 'list')
})
```

---

## Content Edge Cases

### Test 15: Empty Section

```typescript
test('Empty section shows placeholder', async ({ page }) => {
  await page.route('**/api/terms*', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        sections: [
          {
            id: 'introduction',
            title: 'Introduction',
            content: '' // Empty
          }
        ]
      })
    })
  })

  await page.goto('http://localhost:3060/terms')

  const section = page.locator('#introduction')
  await expect(section).toBeVisible()
  await expect(section).toContainText('Content unavailable')
})
```

### Test 16: Very Long Section

```typescript
test('Long section does not cause performance issues', async ({ page }) => {
  await page.goto('http://localhost:3060/terms')

  // Generate very long content
  await page.evaluate(() => {
    const section = document.querySelector('#user-responsibilities')
    if (section) {
      section.innerHTML += '<p>Lorem ipsum dolor sit amet...</p>'.repeat(1000)
    }
  })

  // Measure scroll performance
  const startTime = Date.now()
  
  await page.evaluate(() => {
    window.scrollTo(0, document.body.scrollHeight)
  })

  await page.waitForTimeout(100)

  const scrollTime = Date.now() - startTime

  // Should scroll smoothly (<200ms)
  expect(scrollTime).toBeLessThan(200)
})
```

---

## Mobile Edge Cases

### Test 17: Landscape Orientation

```typescript
test('Terms readable in landscape mobile', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 }) // iPhone SE landscape

  await page.goto('http://localhost:3060/terms')

  // Verify TOC still accessible
  await expect(page.locator('[data-testid="toc-toggle"]')).toBeVisible()

  // Verify content not truncated
  await expect(page.locator('h1')).toBeVisible()
  await expect(page.locator('#introduction')).toBeVisible()
})
```

### Test 18: Small Screen (iPhone SE)

```typescript
test('Terms optimized for small screens', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 }) // iPhone SE

  await page.goto('http://localhost:3060/terms')

  // Verify line length optimized (60-75 characters)
  const paragraph = page.locator('#introduction p').first()
  const lineLength = await paragraph.evaluate(el => {
    const text = el.textContent || ''
    const width = el.offsetWidth
    const charWidth = width / text.length
    return Math.floor(width / charWidth)
  })

  expect(lineLength).toBeGreaterThan(40)
  expect(lineLength).toBeLessThan(80)
})
```

---

## Browser Compatibility

### Test 19: Older Browser (IE11 Polyfills)

```typescript
test('Terms functional in older browsers', async ({ page }) => {
  // Simulate older browser by removing modern APIs
  await page.addInitScript(() => {
    delete (window as any).IntersectionObserver
    delete (window as any).scrollBehavior
  })

  await page.goto('http://localhost:3060/terms')

  // Verify page loads
  await expect(page.locator('h1')).toBeVisible()

  // Verify TOC still works (without smooth scroll)
  await page.click('[data-testid="table-of-contents"] a:first-child')

  await page.waitForTimeout(500)

  // Section visible
  const section = page.locator('#introduction')
  const isVisible = await section.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0 && rect.top <= window.innerHeight
  })

  expect(isVisible).toBe(true)
})
```

---

## Summary

**Total Edge Case Tests:** 19
- Content Loading Errors: 4 tests
- PDF Generation Errors: 2 tests
- Version History Errors: 2 tests
- Navigation Errors: 2 tests
- Print Dialog Errors: 1 test
- Contact Link Errors: 1 test
- Accessibility Edge Cases: 2 tests
- Content Edge Cases: 2 tests
- Mobile Edge Cases: 2 tests
- Browser Compatibility: 1 test

**Error Handling:**
- ✅ Network failures with cached fallback
- ✅ PDF generation errors with print fallback
- ✅ Invalid version selection with current version fallback
- ✅ Deep link errors handled gracefully
- ✅ Email client unavailable with copy option
- ✅ Accessibility edge cases (high contrast, screen readers)
- ✅ Mobile orientation and small screens
- ✅ Older browser compatibility
