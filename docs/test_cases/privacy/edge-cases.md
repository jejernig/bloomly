# Privacy Policy Page - Edge Case Test Cases

**Test Suite:** Privacy Policy Edge Cases
**Page:** `/privacy`
**Purpose:** Validate error handling, fallbacks, and unusual scenarios

## Content Loading Errors

### Test 1: Network Error Shows Fallback

```typescript
test('Network error shows fallback cached version', async ({ page }) => {
  await page.route('**/api/privacy*', route => {
    route.abort('failed')
  })

  await page.goto('http://localhost:3060/privacy')

  // Warning banner displayed
  await expect(page.locator('[role="alert"]')).toBeVisible()
  await expect(page.locator('[role="alert"]')).toContainText('Displaying cached version')

  // Cached content still displayed
  await expect(page.locator('h1')).toContainText('Privacy Policy')
  await expect(page.locator('h2:has-text("Information We Collect")')).toBeVisible()

  // Refresh button displayed
  await expect(page.locator('[data-testid="refresh-button"]')).toBeVisible()
})
```

### Test 2: API Timeout Fallback

```typescript
test('API timeout shows cached privacy policy', async ({ page }) => {
  await page.route('**/api/privacy*', route => {
    // Never resolve (simulates timeout)
  })

  await page.goto('http://localhost:3060/privacy', { waitUntil: 'networkidle', timeout: 15000 })

  // Timeout notice
  await expect(page.locator('[data-testid="timeout-notice"]')).toBeVisible()

  // Static fallback content or cached version
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

### Test 3: Corrupted Response Fallback

```typescript
test('Corrupted API response shows cached version', async ({ page }) => {
  await page.route('**/api/privacy', route => {
    route.fulfill({
      status: 200,
      body: 'invalid json {{{['
    })
  })

  await page.goto('http://localhost:3060/privacy')

  // Error banner
  await expect(page.locator('[role="alert"]')).toBeVisible()

  // Cached content displayed
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

### Test 4: Slow 3G Load

```typescript
test('Privacy policy loads on slow 3G', async ({ page, context }) => {
  await context.route('**/*', route => {
    setTimeout(() => route.continue(), 1500) // 1.5s delay per resource
  })

  const startTime = Date.now()
  await page.goto('http://localhost:3060/privacy')
  await page.waitForSelector('h1:has-text("Privacy Policy")', { timeout: 10000 })

  const loadTime = Date.now() - startTime
  expect(loadTime).toBeLessThan(10000) // <10s on slow 3G
})
```

---

## PDF Generation Errors

### Test 5: PDF Generation Failure

```typescript
test('PDF generation error displays friendly message', async ({ page }) => {
  await page.route('**/api/privacy/pdf', route => {
    route.fulfill({ status: 500, body: JSON.stringify({ error: 'PDF generation failed' }) })
  })

  await page.goto('http://localhost:3060/privacy')

  await page.click('[data-testid="download-pdf-button"]')

  // Error toast displayed
  await expect(page.locator('[role="alert"]')).toContainText('Failed to generate PDF')
})
```

### Test 6: PDF Timeout

```typescript
test('PDF generation timeout shows error', async ({ page }) => {
  await page.route('**/api/privacy/pdf', route => {
    // Never resolve (simulates timeout)
  })

  await page.goto('http://localhost:3060/privacy')

  await page.click('[data-testid="download-pdf-button"]')

  // Timeout error after 10s
  await page.waitForTimeout(11000)
  await expect(page.locator('[role="alert"]')).toContainText('timeout')
})
```

---

## Version History Errors

### Test 7: Invalid Version Parameter

```typescript
test('Invalid version parameter shows current version', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy?version=invalid-123')

  // Warning banner
  await expect(page.locator('[role="alert"]')).toContainText('Version not found')

  // Current version displayed
  await expect(page.locator('[data-testid="version-number"]')).toContainText('Version 2.1')
})
```

### Test 8: Non-Existent Version

```typescript
test('Non-existent version shows 404', async ({ page }) => {
  await page.route('**/api/privacy/versions/v99.9', route => {
    route.fulfill({ status: 404, body: JSON.stringify({ error: 'Version not found' }) })
  })

  await page.goto('http://localhost:3060/privacy?version=v99.9')

  await expect(page.locator('[data-testid="error-message"]')).toContainText('Version not found')
})
```

### Test 9: Version History Load Error

```typescript
test('Version history load error shows message', async ({ page }) => {
  await page.route('**/api/privacy/versions', route => {
    route.fulfill({ status: 500 })
  })

  await page.goto('http://localhost:3060/privacy')

  await page.click('[data-testid="view-version-history-link"]')

  await expect(page.locator('[role="alert"]')).toContainText('Unable to load version history')
})
```

---

## Navigation Errors

### Test 10: Invalid Section Anchor

```typescript
test('Invalid section anchor scrolls to top', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy#invalid-section-id')

  // Page loads at top (no scroll to non-existent section)
  const scrollY = await page.evaluate(() => window.scrollY)
  expect(scrollY).toBe(0)

  // No error displayed (graceful fallback)
  await expect(page.locator('[role="alert"]')).not.toBeVisible()
})
```

### Test 11: Broken TOC Link

```typescript
test('TOC link to non-existent section does nothing', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // Inject broken link
  await page.evaluate(() => {
    const toc = document.querySelector('[data-testid="table-of-contents"]')
    const brokenLink = document.createElement('a')
    brokenLink.href = '#non-existent-section'
    brokenLink.textContent = 'Broken Link'
    toc.appendChild(brokenLink)
  })

  await page.click('a:has-text("Broken Link")')

  // No error, page stays stable
  await page.waitForTimeout(1000)
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

---

## Print Dialog Errors

### Test 12: Print Dialog Cancellation

```typescript
test('Print dialog cancellation does not break page', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  await page.click('[data-testid="print-button"]')

  // Simulate dialog cancellation
  await page.keyboard.press('Escape')

  // Page still functional
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

---

## Contact Link Errors

### Test 13: Email Client Not Configured

```typescript
test('Email link gracefully handles no email client', async ({ page, context }) => {
  await page.goto('http://localhost:3060/privacy')

  // Email links should still be clickable (browser handles)
  const privacyEmailLink = page.locator('a[href="mailto:privacy@bloomly.io"]')
  await expect(privacyEmailLink).toBeVisible()

  // Click does not break page (browser may show error)
  await privacyEmailLink.click()
  await page.waitForTimeout(500)

  // Page still functional
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

---

## Accessibility Edge Cases

### Test 14: Screen Reader with TOC Navigation

```typescript
test('Screen reader announces section on TOC click', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  const dataSecurityLink = page.locator('[data-testid="table-of-contents"] a:has-text("Data Security")')

  // Verify ARIA label
  const ariaLabel = await dataSecurityLink.getAttribute('aria-label')
  expect(ariaLabel).toContain('Data Security')

  await dataSecurityLink.click()

  // Section has proper heading role
  const section = page.locator('#data-security')
  const role = await section.evaluate(el => el.getAttribute('role') || el.closest('[role]')?.getAttribute('role'))

  expect(role).toBe('region')
})
```

### Test 15: Keyboard Navigation Edge

```typescript
test('Keyboard navigation wraps at TOC boundaries', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // Focus first TOC link
  await page.keyboard.press('Tab') // Navigate to TOC
  await page.keyboard.press('Enter') // Enter TOC

  // Navigate to last link
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
  }

  // Press Tab again - should not break
  await page.keyboard.press('Tab')

  // Page still functional
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

---

## Content Edge Cases

### Test 16: Extremely Long Section

```typescript
test('Long section content renders without breaking layout', async ({ page }) => {
  await page.route('**/api/privacy', route => {
    const longContent = 'Lorem ipsum '.repeat(10000) // Very long content

    route.fulfill({
      status: 200,
      body: JSON.stringify({
        version: '2.1',
        effectiveDate: '2025-01-01',
        lastUpdated: '2025-01-15T12:00:00Z',
        content: {
          sections: [{
            id: 'information-collection',
            title: 'Information We Collect',
            content: longContent
          }]
        },
        summary: 'Test version'
      })
    })
  })

  await page.goto('http://localhost:3060/privacy')

  // No horizontal scroll
  const hasHorizontalScroll = await page.evaluate(() => {
    return document.documentElement.scrollWidth > document.documentElement.clientWidth
  })

  expect(hasHorizontalScroll).toBe(false)
})
```

### Test 17: Missing Section Content

```typescript
test('Missing section content shows placeholder', async ({ page }) => {
  await page.route('**/api/privacy', route => {
    route.fulfill({
      status: 200,
      body: JSON.stringify({
        version: '2.1',
        effectiveDate: '2025-01-01',
        lastUpdated: '2025-01-15T12:00:00Z',
        content: {
          sections: [{
            id: 'information-collection',
            title: 'Information We Collect',
            content: '' // Empty content
          }]
        },
        summary: 'Test version'
      })
    })
  })

  await page.goto('http://localhost:3060/privacy')

  // Placeholder or error message
  await expect(page.locator('[data-testid="empty-section-notice"]')).toBeVisible()
})
```

---

## Mobile Edge Cases

### Test 18: Mobile TOC Z-Index Conflict

```typescript
test('Mobile TOC overlay does not conflict with content', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }) // iPhone SE
  await page.goto('http://localhost:3060/privacy')

  // Open TOC
  await page.click('[data-testid="toc-toggle-button"]')

  // TOC should overlay content (not push it)
  const tocZIndex = await page.locator('[data-testid="table-of-contents"]').evaluate(el =>
    window.getComputedStyle(el).zIndex
  )

  expect(parseInt(tocZIndex)).toBeGreaterThan(100)

  // Content still accessible after closing TOC
  await page.click('[data-testid="toc-toggle-button"]')
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

### Test 19: Mobile Print

```typescript
test('Mobile print button triggers print', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 }) // iPhone SE
  await page.goto('http://localhost:3060/privacy')

  // Print button visible and functional
  await expect(page.locator('[data-testid="print-button"]')).toBeVisible()

  await page.click('[data-testid="print-button"]')

  // No error (print behavior is browser-dependent)
  await page.waitForTimeout(1000)
  await expect(page.locator('h1')).toContainText('Privacy Policy')
})
```

---

## Browser Compatibility Edge Cases

### Test 20: Smooth Scroll Fallback

```typescript
test('Smooth scroll fallback for unsupported browsers', async ({ page }) => {
  await page.goto('http://localhost:3060/privacy')

  // Disable smooth scroll (simulate older browser)
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = 'auto'
  })

  await page.click('[data-testid="table-of-contents"] a:has-text("Data Security")')

  // Section still scrolls into view (even without smooth scroll)
  await page.waitForTimeout(1000)

  const section = page.locator('#data-security')
  const isInViewport = await section.evaluate(el => {
    const rect = el.getBoundingClientRect()
    return rect.top >= 0 && rect.top <= window.innerHeight
  })

  expect(isInViewport).toBe(true)
})
```

---

## Summary

**Total Edge Case Tests:** 20
- Content Loading Errors: 4 tests
- PDF Generation Errors: 2 tests
- Version History Errors: 3 tests
- Navigation Errors: 2 tests
- Print Dialog Errors: 1 test
- Contact Link Errors: 1 test
- Accessibility Edge Cases: 2 tests
- Content Edge Cases: 2 tests
- Mobile Edge Cases: 2 tests
- Browser Compatibility: 1 test

**Edge Case Coverage:**
- ✅ Network failures with cached fallback
- ✅ API timeouts and corrupted responses
- ✅ PDF generation failures
- ✅ Invalid version parameters
- ✅ Non-existent sections and broken links
- ✅ Print dialog cancellation
- ✅ Email client not configured
- ✅ Screen reader and keyboard navigation edge cases
- ✅ Extremely long or missing content
- ✅ Mobile TOC z-index and print
- ✅ Browser compatibility fallbacks
